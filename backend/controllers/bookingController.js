
import mongoose from "mongoose";
import { randomUUID } from "crypto";
import BookingDayLock from "../models/BookingDayLock.js";
import { Booking, BOOKING_ACTIVE_STATUSES } from "../models/Booking.js";
import Service from "../models/Service.js";
import {
  ServiceAvailability,
  ServiceAvailabilityOverride,
} from "../models/Availability.js";
import {
  dayOfWeekFor,
  formatMinutes,
  fromDateKey,
  parseHHMM,
  isWithinBookingWindow,
} from "../utils/time.js";
import { buildSlots, applyBuffers, overlapsAny } from "../utils/overlap.js";
import { scheduleBookingNotification } from "../utils/dispatchBookingNotification.js";
import {
  createBookingCalendarEvent,
  updateBookingCalendarEvent,
  cancelBookingCalendarEvent,
} from "../utils/googleCalendar.js";

// ------------------------------------------------------------------
// Env + tiny helpers
// ------------------------------------------------------------------
const IS_PROD = process.env.NODE_ENV === "production";
const errMsg = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");
const isOid = (v) => mongoose.Types.ObjectId.isValid(String(v));
const getUserId = (req) => req.user?.id || req.user?.userId;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Statuses that occupy a slot — mirrors the model's partial unique index
const OCCUPYING_STATUSES = ["pending", "pending_payment", "confirmed", "completed"];

// Optional platform fee — env PLATFORM_FEE_PCT (default 0)
const PLATFORM_FEE_PCT = Math.max(
  0,
  Math.min(100, Number(process.env.PLATFORM_FEE_PCT || 0))
);

const acquireProviderDayLock = async (provider, dateKey) => {
  const now = new Date();
  const token = randomUUID();
  const existing = await BookingDayLock.findOneAndUpdate(
    { provider, dateKey, leaseUntil: { $lte: now } },
    { $set: { token, leaseUntil: new Date(now.getTime() + 120_000) } },
    { new: true }
  );
  if (existing) return token;
  try {
    await BookingDayLock.create({
      provider, dateKey, token, leaseUntil: new Date(now.getTime() + 120_000),
    });
    return token;
  } catch (error) {
    if (error?.code === 11000) return null;
    throw error;
  }
};

const computePayout = (amountMinor) => {
  const fee = Math.round((amountMinor * PLATFORM_FEE_PCT) / 100);
  return {
    amount: amountMinor,
    platformFeeAmount: fee,
    providerPayoutAmount: amountMinor - fee,
  };
};

// ------------------------------------------------------------------
// Resolve day windows
// ------------------------------------------------------------------
const resolveDayWindows = async ({ service, dateKey }) => {
  const availability = await ServiceAvailability.findOne({ service: service._id });
  // Default marketplace availability: open all day, every day, until booked
  // or explicitly closed by the provider.
  const effectiveAvailability = availability || { timezone: "Africa/Kigali", slotMinutes: 15, minNoticeMinutes: 0, maxAdvanceDays: 90 };
  const timezone = effectiveAvailability.timezone || "Africa/Kigali";
  const dow = dayOfWeekFor(dateKey, timezone);

  const override = await ServiceAvailabilityOverride.findOne({
    service: service._id,
    date: fromDateKey(dateKey),
  });

  if (override) {
    return {
      ok: true,
      availability: effectiveAvailability,
      timezone,
      isClosed: Boolean(override.isClosed),
      ranges: override.isClosed ? [] : override.ranges || [],
      breaks: override.isClosed ? [] : override.breaks || [],
    };
  }

  if (!availability) return { ok: true, availability: effectiveAvailability, timezone, isClosed: false, ranges: [{ start: 0, end: 1440 }], breaks: [] };

  const day = availability.weekly.find((d) => d.dayOfWeek === dow);
  if (!day || !day.isOpen) {
    return {
      ok: true,
      availability: effectiveAvailability,
      timezone,
      isClosed: true,
      ranges: [],
      breaks: [],
    };
  }

  return {
    ok: true,
    availability: effectiveAvailability,
    timezone,
    isClosed: false,
    ranges: day.ranges || [],
    breaks: day.breaks || [],
  };
};

const loadOccupyingBookings = async (serviceId, dateKey) =>
  Booking.find({
    service: serviceId,
    dateKey,
    status: { $in: OCCUPYING_STATUSES },
  }).select("startMinute endMinute status");

// ------------------------------------------------------------------
// Local minutes → UTC ms (timezone-correct)
// ------------------------------------------------------------------
const localMinutesToUtcMs = (dateKey, minutes, timezone) => {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  const naive = Date.parse(
    `${dateKey}T${String(h).padStart(2, "0")}:${String(m).padStart(
      2,
      "0"
    )}:00.000Z`
  );
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(naive));
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const localHour = Number(get("hour") ?? "0");
  const localMinute = Number(get("minute") ?? "0");
  const offsetMin = localHour * 60 + localMinute - minutes;
  return naive - offsetMin * 60_000;
};

// ------------------------------------------------------------------
// Provider lookup fields (used by calendar + emailer)
// ------------------------------------------------------------------
const PROVIDER_POPULATE_FIELDS =
  "email businessName name slug timezone brandAccent address " +
  "googleCalendarConnected googleRefreshToken googleCalendarId";

// ------------------------------------------------------------------
// Non-blocking calendar create — safe to fire-and-forget
// ------------------------------------------------------------------
const scheduleCalendarCreate = (bookingId) => {
  Booking.findById(bookingId)
    .populate("provider", PROVIDER_POPULATE_FIELDS)
    .then(async (populated) => {
      if (!populated?.provider) return;
      const cal = await createBookingCalendarEvent({
        business: populated.provider,
        service: { name: populated.serviceName },
        booking: populated,
      });
      const $set = {};
      if (cal.googleEventId) $set.googleEventId = cal.googleEventId;
      if (cal.customerCalendarUrl)
        $set.customerCalendarUrl = cal.customerCalendarUrl;
      if (cal.providerCalendarUrl)
        $set.providerCalendarUrl = cal.providerCalendarUrl;
      if (Object.keys($set).length > 0) {
        await Booking.updateOne({ _id: populated._id }, { $set });
      }
      if (cal.error) console.error("[calendar] create failed:", cal.error);
    })
    .catch((e) => console.error("[calendar] create unhandled:", e?.message || e));
};

// ------------------------------------------------------------------
// Non-blocking calendar update
// ------------------------------------------------------------------
const scheduleCalendarUpdate = (bookingId) => {
  Booking.findById(bookingId)
    .populate("provider", PROVIDER_POPULATE_FIELDS)
    .then(async (populated) => {
      if (!populated?.provider) return;
      const cal = await updateBookingCalendarEvent({
        business: populated.provider,
        service: { name: populated.serviceName },
        booking: populated,
      });
      const $set = {};
      if (cal.googleEventId) $set.googleEventId = cal.googleEventId;
      if (cal.customerCalendarUrl)
        $set.customerCalendarUrl = cal.customerCalendarUrl;
      if (cal.providerCalendarUrl)
        $set.providerCalendarUrl = cal.providerCalendarUrl;
      if (Object.keys($set).length > 0) {
        await Booking.updateOne({ _id: populated._id }, { $set });
      }
      if (cal.error) console.error("[calendar] update failed:", cal.error);
    })
    .catch((e) => console.error("[calendar] update unhandled:", e?.message || e));
};

// ------------------------------------------------------------------
// Non-blocking calendar cancel
// ------------------------------------------------------------------
const scheduleCalendarCancel = (bookingId) => {
  Booking.findById(bookingId)
    .populate("provider", PROVIDER_POPULATE_FIELDS)
    .then(async (populated) => {
      if (!populated?.provider) return;
      const result = await cancelBookingCalendarEvent({
        business: populated.provider,
        booking: populated,
      });
      if (result.error) console.error("[calendar] cancel failed:", result.error);
    })
    .catch((e) => console.error("[calendar] cancel unhandled:", e?.message || e));
};

// ==================================================================
// GET /api/services/:id/slots?date=YYYY-MM-DD   (public)
// ==================================================================
export const getSlots = async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!isOid(id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }
    if (!date || !fromDateKey(String(date))) {
      return res
        .status(400)
        .json({ message: "Query param 'date' must be YYYY-MM-DD" });
    }

    const service = await Service.findById(id);
    if (!service || service.status !== "active") {
      return res.status(404).json({ message: "Service not available" });
    }

    const windows = await resolveDayWindows({
      service,
      dateKey: String(date),
    });
    if (!windows.ok) {
      return res.status(windows.code).json({ message: windows.reason });
    }
    if (windows.isClosed) {
      return res.json({ date: String(date), slots: [], reason: "closed" });
    }

    // Availability is provider-wide: a booking for another service by the
    // same provider must also block overlapping time.
    const bookings = await Booking.find({
      $and: [
        { $or: [{ provider: service.owner }, { userId: service.owner }] },
        { $or: [{ dateKey: String(date) }, { date: String(date) }] },
        {
          $or: [
            { status: { $in: ["pending", "confirmed", "completed"] } },
            {
              status: "pending_payment",
              createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
            },
          ],
        },
      ],
    }).populate("service", "timing").select("startMinute endMinute startTime endTime status service");

    const bufferedBookings = bookings
      .map((b) => applyBuffers(
        { start: Number.isInteger(b.startMinute) ? b.startMinute : parseHHMM(b.startTime), end: Number.isInteger(b.endMinute) ? b.endMinute : parseHHMM(b.endTime) },
        Number(b.service?.timing?.bufferBeforeMinutes || 0),
        Number(b.service?.timing?.bufferAfterMinutes || 0)
      ))
      .filter(Boolean);

    const rawSlots = buildSlots({
      ranges: windows.ranges,
      breaks: windows.breaks,
      durationMinutes: service.timing.durationMinutes,
      slotMinutes: windows.availability.slotMinutes,
      booked: bufferedBookings,
    }).filter((slot) => {
      const candidate = applyBuffers(
        { start: slot.start, end: slot.end },
        Number(service.timing.bufferBeforeMinutes || 0),
        Number(service.timing.bufferAfterMinutes || 0)
      );
      return candidate && !overlapsAny(candidate, bufferedBookings);
    });

    const now = Date.now();
    const filtered = rawSlots.filter((s) => {
      const startMs = localMinutesToUtcMs(
        String(date),
        s.start,
        windows.timezone
      );
      return isWithinBookingWindow({
        startMs,
        nowMs: now,
        minNoticeMinutes: windows.availability.minNoticeMinutes,
        maxAdvanceDays: windows.availability.maxAdvanceDays,
      });
    });

    return res.json({
      date: String(date),
      timezone: windows.timezone,
      durationMinutes: service.timing.durationMinutes,
      slots: filtered,
    });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ==================================================================
// POST /api/services/:id/bookings   (public — guest books)
// ==================================================================
export const createBooking = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isOid(id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const {
      date,
      startTime,
      customerName,
      customerEmail,
      customerPhone = "",
      notes = "",
      customerAvatar = "A1.png",
    } = req.body || {};

    if (!date || !fromDateKey(String(date))) {
      return res.status(400).json({ message: "date must be YYYY-MM-DD" });
    }
    if (!startTime || !/^\d{1,2}:\d{2}$/.test(startTime)) {
      return res.status(400).json({ message: "startTime must be HH:MM" });
    }
    if (typeof customerName !== "string" || !customerName.trim()) {
      return res.status(400).json({ message: "customerName is required" });
    }
    if (!customerEmail || !EMAIL_RE.test(String(customerEmail))) {
      return res
        .status(400)
        .json({ message: "Valid customerEmail is required" });
    }

    const [h, m] = startTime.split(":").map(Number);
    const startMinute = h * 60 + m;
    if (!Number.isInteger(startMinute) || startMinute < 0 || startMinute >= 1440) {
      return res.status(400).json({ message: "Invalid startTime" });
    }

    const service = await Service.findById(id);
    if (!service || service.status !== "active") {
      return res.status(404).json({ message: "Service not available" });
    }

    const windows = await resolveDayWindows({ service, dateKey: String(date) });
    if (!windows.ok) {
      return res.status(windows.code).json({ message: windows.reason });
    }
    if (windows.isClosed) {
      return res
        .status(409)
        .json({ message: "The provider is closed on that day" });
    }

    const durationMinutes = service.timing.durationMinutes;
    const endMinute = startMinute + durationMinutes;
    if (endMinute > 1440) {
      return res
        .status(400)
        .json({ message: "Booking would run past midnight" });
    }

    const insideRange = windows.ranges.some(
      (r) => startMinute >= r.start && endMinute <= r.end
    );
    if (!insideRange) {
      return res
        .status(409)
        .json({ message: "Requested time is outside working hours" });
    }

    const hitsBreak = windows.breaks.some(
      (b) => startMinute < b.end && b.start < endMinute
    );
    if (hitsBreak) {
      return res
        .status(409)
        .json({ message: "Time overlaps a scheduled break" });
    }

    const startMs = localMinutesToUtcMs(
      String(date),
      startMinute,
      windows.timezone
    );
    if (
      !isWithinBookingWindow({
        startMs,
        minNoticeMinutes: windows.availability.minNoticeMinutes,
        maxAdvanceDays: windows.availability.maxAdvanceDays,
      })
    ) {
      return res.status(409).json({
        message: "Requested time is outside the bookable window",
      });
    }

    const existing = await loadOccupyingBookings(service._id, String(date));
    const maxPerSlot = Math.max(
      1,
      Number(service.timing.maxBookingsPerSlot || 1)
    );

    const candidatePadded = applyBuffers(
      { start: startMinute, end: endMinute },
      service.timing.bufferBeforeMinutes,
      service.timing.bufferAfterMinutes
    );

    const collisions = existing.filter((b) => {
      const padded = applyBuffers(
        { start: b.startMinute, end: b.endMinute },
        service.timing.bufferBeforeMinutes,
        service.timing.bufferAfterMinutes
      );
      return overlapsAny(candidatePadded, [padded].filter(Boolean));
    });

    if (collisions.length >= maxPerSlot) {
      return res
        .status(409)
        .json({ message: "Time slot is no longer available" });
    }

    const payout = computePayout(
      Math.max(0, Number(service.pricing?.amount || 0))
    );
    const isPaid = payout.amount > 0;
    const initialStatus = isPaid ? "pending_payment" : "confirmed";
    const initialPaymentStatus = isPaid ? "pending" : "not_required";

    let booking;
    try {
      booking = await Booking.create({
        service: service._id,
        serviceId: service._id,
        provider: service.owner,
        userId: service.owner,
        availability: windows.availability._id,

        date: String(date),
        dateKey: String(date),

        startTime: formatMinutes(startMinute),
        endTime: formatMinutes(endMinute),
        startMinute,
        endMinute,
        timezone: windows.timezone,

        customerName: customerName.trim(),
        customerEmail: String(customerEmail).toLowerCase().trim(),
        customerPhone: String(customerPhone || "").trim(),
        customerAvatar,

        serviceName: service.name,
        durationMinutes,

        amount: payout.amount,
        amountMinor: payout.amount,
        platformFeeAmount: payout.platformFeeAmount,
        providerPayoutAmount: payout.providerPayoutAmount,
        currency: (service.pricing?.currency || "rwf").toLowerCase(),
        payoutStatus: isPaid ? "pending" : "not_required",

        notes: String(notes || "").trim(),
        status: initialStatus,
        paymentStatus: initialPaymentStatus,
      });
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({
          message: "Time slot was just taken. Please pick another.",
        });
      }
      if (err?.name === "ValidationError") {
        const first = Object.values(err.errors)[0];
        return res
          .status(400)
          .json({ message: first?.message || "Invalid booking data" });
      }
      throw err;
    }

    // Notify the customer and this booking's provider independently.
    scheduleBookingNotification({ bookingId: booking._id, type: "booking-created" });

    // ---- Fire calendar create (non-blocking, added) ----
    scheduleCalendarCreate(booking._id);

    return res.status(201).json({ message: "Booking created", booking });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ==================================================================
// GET /api/bookings/provider   (auth)
// ==================================================================
export const listProviderBookings = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const { from, to, status } = req.query;
    const base = [{ provider: userId }, { userId }];
    const conditions = [{ $or: base }];
    if (status) conditions.push({ status: String(status) });
    if (from || to) {
      const range = {};
      if (from) range.$gte = String(from);
      if (to) range.$lte = String(to);
      conditions.push({ dateKey: range });
    }
    const filter = { $and: conditions };

    const bookings = await Booking.find(filter)
      .populate("service", "name pricing timing")
      .sort({ dateKey: 1, startMinute: 1 });

    return res.json({ bookings });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ==================================================================
// GET /api/bookings/lookup?email=&reference=   (public)
// ==================================================================
export const lookupBooking = async (req, res) => {
  try {
    const { email, reference } = req.query;
    if (!email || !reference) {
      return res
        .status(400)
        .json({ message: "email and reference are required" });
    }
    if (!isOid(reference)) {
      return res.status(400).json({ message: "Invalid reference" });
    }

    const booking = await Booking.findOne({
      _id: reference,
      customerEmail: String(email).toLowerCase().trim(),
    }).populate("provider", "businessName name slug");

    if (!booking) return res.status(404).json({ message: "Booking not found" });
    return res.json({ booking });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ==================================================================
// PATCH /api/bookings/:id/status   (auth — provider only)
// ==================================================================
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason = "" } = req.body || {};
    if (!isOid(id)) return res.status(400).json({ message: "Invalid id" });

    const allowed = [
      "pending",
      "pending_payment",
      "confirmed",
      "completed",
      "cancelled",
      "payment_failed",
      "no_show",
    ];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const booking = await Booking.findById(id).populate("service", "timing");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const userId = getUserId(req);
    const ownerId = String(booking.provider || booking.userId || "");
    if (!userId || String(userId) !== ownerId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const transitions = {
      pending: ["confirmed", "cancelled", "no_show", "pending_payment"],
      pending_payment: [],
      payment_failed: ["pending_payment", "cancelled"],
      confirmed: ["completed", "cancelled", "no_show"],
      completed: [],
      cancelled: [],
      no_show: [],
    };
    if (!transitions[booking.status]?.includes(status)) {
      return res.status(400).json({
        message: `Cannot transition ${booking.status} → ${status}`,
      });
    }

    if (status === "confirmed" && booking.status !== "confirmed") {
      const dateKey = booking.dateKey || booking.date;
      const providerId = booking.provider || booking.userId;
      const lockToken = await acquireProviderDayLock(providerId, dateKey);
      if (!lockToken) {
        return res.status(409).json({ message: "Another booking is being processed for this provider and date. Retry shortly." });
      }
      res.on("finish", () => {
        BookingDayLock.deleteOne({ provider: providerId, dateKey, token: lockToken })
          .catch((lockError) => console.error("Provider confirmation lock release failed:", lockError?.message || lockError));
      });

      const occupying = await Booking.find({
        _id: { $ne: booking._id },
        $and: [
          { $or: [{ provider: providerId }, { userId: providerId }] },
          { $or: [{ dateKey }, { date: dateKey }] },
          {
            $or: [
              { status: { $in: ["pending", "confirmed", "completed"] } },
              { status: "pending_payment", createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) } },
            ],
          },
        ],
      }).populate("service", "timing").select("startMinute endMinute startTime endTime service");

      const candidate = applyBuffers(
        {
          start: Number.isInteger(booking.startMinute) ? booking.startMinute : parseHHMM(booking.startTime),
          end: Number.isInteger(booking.endMinute) ? booking.endMinute : parseHHMM(booking.endTime),
        },
        Number(booking.service?.timing?.bufferBeforeMinutes || 0),
        Number(booking.service?.timing?.bufferAfterMinutes || 0)
      );
      const blocked = occupying.map((item) => applyBuffers(
        {
          start: Number.isInteger(item.startMinute) ? item.startMinute : parseHHMM(item.startTime),
          end: Number.isInteger(item.endMinute) ? item.endMinute : parseHHMM(item.endTime),
        },
        Number(item.service?.timing?.bufferBeforeMinutes || 0),
        Number(item.service?.timing?.bufferAfterMinutes || 0)
      )).filter(Boolean);
      if (!candidate || overlapsAny(candidate, blocked)) {
        return res.status(409).json({ message: "This appointment overlaps another provider booking." });
      }
    }

    const prev = booking.status;
    booking.status = status;
    booking.statusHistory.push({
      from: prev,
      to: status,
      by: "provider",
      reason: String(reason || "").slice(0, 500),
    });
    if (status === "cancelled") {
      booking.cancelledAt = new Date();
      booking.cancelledBy = "provider";
      booking.cancellationReason = String(reason || "").slice(0, 500);
    }
    if (status === "payment_failed") {
      booking.paymentStatus = "failed";
    }
    await booking.save();

    if (status === "confirmed" && prev !== "confirmed") {
      scheduleBookingNotification({ bookingId: booking._id, type: "booking-confirmed" });
    } else if (status === "cancelled" && prev !== "cancelled") {
      scheduleBookingNotification({ bookingId: booking._id, type: "booking-cancelled", reason });
    } else if (status === "payment_failed") {
      scheduleBookingNotification({ bookingId: booking._id, type: "payment-status" });
    }

    // ---- Calendar integration on transition ----
    if (status === "cancelled") {
      scheduleCalendarCancel(booking._id);
    } else if (status === "confirmed" || status === "completed") {
      // Event may not exist yet (pending_payment path) — update() creates on 404.
      scheduleCalendarUpdate(booking._id);
    }

    return res.json({ message: `Booking ${status}`, booking });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ==================================================================
// PATCH /api/bookings/:id/reschedule — provider reschedules an appointment.
export const rescheduleBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, startTime, reason = "" } = req.body || {};
    if (!isOid(id)) return res.status(400).json({ message: "Invalid id" });
    if (!date || !fromDateKey(String(date))) return res.status(400).json({ message: "date must be YYYY-MM-DD" });
    if (!startTime || !/^\\d{1,2}:\\d{2}$/.test(String(startTime))) return res.status(400).json({ message: "startTime must be HH:MM" });
    const [hour, minute] = String(startTime).split(":").map(Number);
    if (hour > 23 || minute > 59) return res.status(400).json({ message: "Invalid startTime" });
    const startMinute = hour * 60 + minute;

    const booking = await Booking.findById(id).populate("service", "timing");
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    const userId = getUserId(req);
    const providerId = booking.provider || booking.userId;
    if (!userId || String(userId) !== String(providerId)) return res.status(403).json({ message: "Forbidden" });
    if (!["pending", "confirmed"].includes(booking.status)) return res.status(400).json({ message: "Only pending or confirmed bookings can be rescheduled" });

    const duration = Number(booking.service?.timing?.durationMinutes || booking.durationMinutes);
    const endMinute = startMinute + duration;
    if (!Number.isInteger(duration) || duration < 1 || endMinute > 1440) return res.status(400).json({ message: "Invalid appointment duration or end time" });
    const windows = await resolveDayWindows({ service: booking.service, dateKey: String(date) });
    if (!windows.ok || windows.isClosed) return res.status(409).json({ message: "Provider is not available on that date" });
    if (!(windows.ranges || []).some((range) => startMinute >= range.start && endMinute <= range.end) ||
        (windows.breaks || []).some((item) => startMinute < item.end && item.start < endMinute)) {
      return res.status(409).json({ message: "Requested time is outside available hours" });
    }
    const startMs = localMinutesToUtcMs(String(date), startMinute, windows.timezone);
    if (!isWithinBookingWindow({ startMs, minNoticeMinutes: windows.availability.minNoticeMinutes, maxAdvanceDays: windows.availability.maxAdvanceDays })) {
      return res.status(409).json({ message: "Requested time is outside the bookable window" });
    }

    const lockToken = await acquireProviderDayLock(providerId, String(date));
    if (!lockToken) return res.status(409).json({ message: "Another booking is being processed for this provider and date. Retry shortly." });
    try {
      const occupying = await Booking.find({
        _id: { $ne: booking._id },
        $and: [
          { $or: [{ provider: providerId }, { userId: providerId }] },
          { $or: [{ dateKey: String(date) }, { date: String(date) }] },
          { status: { $in: OCCUPYING_STATUSES } },
        ],
      }).populate("service", "timing").select("startMinute endMinute startTime endTime service");
      const candidate = applyBuffers(
        { start: startMinute, end: endMinute },
        Number(booking.service?.timing?.bufferBeforeMinutes || 0),
        Number(booking.service?.timing?.bufferAfterMinutes || 0)
      );
      const blocked = occupying.map((item) => applyBuffers(
        { start: Number.isInteger(item.startMinute) ? item.startMinute : parseHHMM(item.startTime), end: Number.isInteger(item.endMinute) ? item.endMinute : parseHHMM(item.endTime) },
        Number(item.service?.timing?.bufferBeforeMinutes || 0),
        Number(item.service?.timing?.bufferAfterMinutes || 0)
      )).filter(Boolean);
      if (!candidate || overlapsAny(candidate, blocked)) return res.status(409).json({ message: "Requested appointment overlaps another provider booking" });

      const previous = `${booking.dateKey || booking.date} ${booking.startTime}`;
      booking.date = String(date);
      booking.dateKey = String(date);
      booking.startMinute = startMinute;
      booking.endMinute = endMinute;
      booking.startTime = formatMinutes(startMinute);
      booking.endTime = formatMinutes(endMinute);
      booking.timezone = windows.timezone;
      booking.isRescheduled = true;
      booking.rescheduleCount = Number(booking.rescheduleCount || 0) + 1;
      booking.statusHistory.push({ from: booking.status, to: booking.status, by: "provider", reason: String(reason || `Rescheduled from ${previous}`).slice(0, 500) });
      await booking.save();
    } finally {
      await BookingDayLock.deleteOne({ provider: providerId, dateKey: String(date), token: lockToken }).catch(() => {});
    }

    scheduleCalendarUpdate(booking._id);
    scheduleBookingNotification({ bookingId: booking._id, type: "booking-rescheduled", reason });
    return res.json({ message: "Booking rescheduled", booking });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// POST /api/bookings/:id/cancel   (public — customer by email)
// ==================================================================
export const cancelBookingAsCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, reason = "" } = req.body || {};
    if (!isOid(id)) return res.status(400).json({ message: "Invalid id" });
    if (!email || !EMAIL_RE.test(String(email))) {
      return res.status(400).json({ message: "Valid email is required" });
    }

    const booking = await Booking.findOne({
      _id: id,
      customerEmail: String(email).toLowerCase().trim(),
    });
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (["cancelled", "completed", "no_show"].includes(booking.status)) {
      return res
        .status(400)
        .json({ message: `Booking is already ${booking.status}` });
    }

    const prev = booking.status;
    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    booking.cancelledBy = "customer";
    booking.cancellationReason = String(reason || "").slice(0, 500);
    booking.statusHistory.push({
      from: prev,
      to: "cancelled",
      by: "customer",
      reason: String(reason || "").slice(0, 500),
    });
    await booking.save();

    scheduleBookingNotification({ bookingId: booking._id, type: "booking-cancelled", reason });

    // ---- Calendar integration (cancel the event) ----
    scheduleCalendarCancel(booking._id);

    return res.json({ message: "Booking cancelled", booking });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};