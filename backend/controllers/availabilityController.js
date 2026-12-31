// controllers/availabilityController.js
// Full availability management: list, save (create or update), delete override.

import mongoose from "mongoose";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";
import {
  ServiceAvailability,
  ServiceAvailabilityOverride,
  buildDefaultWeekly,
} from "../models/Availability.js";
import { fromDateKey, toDateKey } from "../utils/time.js";

const IS_PROD = process.env.NODE_ENV === "production";
const errMsg = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");
const isOid = (v) => mongoose.Types.ObjectId.isValid(String(v));
const getUserId = (req) => req.user?.id || req.user?.userId;

const MINUTES_IN_DAY = 1440;
const isMinute = (v) =>
  Number.isInteger(v) && v >= 0 && v <= MINUTES_IN_DAY;
const isValidRange = (r) =>
  r && isMinute(r.start) && isMinute(r.end) && r.end > r.start;

export const listAvailability = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const items = await ServiceAvailability.find({ owner: userId })
      .populate("service", "name status category")
      .sort({ updatedAt: -1 });

    return res.json({ availability: items });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ------------------------------------------------------------------
// GET /api/services/:id/availability   (auth, owner only)
// Fetch the weekly availability doc for one service
// ------------------------------------------------------------------
export const getServiceAvailability = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
    });
    if (!service) return res.status(404).json({ message: "Service not found" });

    const availability = await ServiceAvailability.findOne({
      service: service._id,
    });

    if (!availability) {
      // Return a suggested default weekly so the UI has something to show
      return res.json({
        availability: null,
        suggested: {
          weekly: buildDefaultWeekly(),
          slotMinutes: 15,
          minNoticeMinutes: 0,
          maxAdvanceDays: 90,
          timezone: service.owner?.timezone || "Africa/Kigali",
        },
      });
    }

    return res.json({ availability });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ------------------------------------------------------------------
// PUT /api/services/:id/availability   (auth, owner only)
// Create or replace the weekly schedule for this service.
//
// Body:
//   {
//     weekly: [ { dayOfWeek, isOpen, ranges: [{start,end}], breaks: [{start,end,label}] }, … ],
//     slotMinutes?: 15,
//     minNoticeMinutes?: 60,
//     maxAdvanceDays?: 90,
//     timezone?: "Africa/Kigali",
//   }
//
// Validation happens in TWO layers:
//   1) Fast, explicit checks here → 400 with a clear message
//   2) Mongoose pre("validate") on the model → catches anything missed
// ------------------------------------------------------------------
export const saveAvailability = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
    });
    if (!service) return res.status(404).json({ message: "Service not found" });

    const {
      weekly,
      slotMinutes,
      minNoticeMinutes,
      maxAdvanceDays,
      timezone,
    } = req.body || {};

    // ---- Shape checks on `weekly` ----
    if (!Array.isArray(weekly) || weekly.length !== 7) {
      return res
        .status(400)
        .json({ message: "weekly must be an array of exactly 7 day entries" });
    }

    const seenDays = new Set();
    const cleanedWeekly = [];

    for (const day of weekly) {
      if (!day || typeof day !== "object") {
        return res.status(400).json({ message: "Each weekly entry must be an object" });
      }
      if (
        !Number.isInteger(day.dayOfWeek) ||
        day.dayOfWeek < 0 ||
        day.dayOfWeek > 6
      ) {
        return res
          .status(400)
          .json({ message: "dayOfWeek must be an integer 0–6 (0=Sunday)" });
      }
      if (seenDays.has(day.dayOfWeek)) {
        return res
          .status(400)
          .json({ message: `Duplicate dayOfWeek ${day.dayOfWeek}` });
      }
      seenDays.add(day.dayOfWeek);

      const isOpen = Boolean(day.isOpen);

      // Filter ranges: keep only well-formed {start < end}
      const ranges = Array.isArray(day.ranges)
        ? day.ranges.filter(isValidRange)
        : [];

      // Filter breaks similarly
      const breaks = Array.isArray(day.breaks)
        ? day.breaks
            .filter(isValidRange)
            .map((b) => ({
              start: b.start,
              end: b.end,
              label: typeof b.label === "string" ? b.label.slice(0, 60) : "",
            }))
        : [];

      if (isOpen && ranges.length === 0) {
        return res.status(400).json({
          message: `Day ${day.dayOfWeek} is marked open but has no valid ranges`,
        });
      }

      cleanedWeekly.push({ dayOfWeek: day.dayOfWeek, isOpen, ranges, breaks });
    }

    // ---- Find existing or prepare new ----
    const existing = await ServiceAvailability.findOne({ service: service._id });

    const patch = {
      weekly: cleanedWeekly.sort((a, b) => a.dayOfWeek - b.dayOfWeek),
      updatedBy: userId,
    };
    if (Number.isInteger(slotMinutes)) patch.slotMinutes = slotMinutes;
    if (Number.isInteger(minNoticeMinutes)) patch.minNoticeMinutes = minNoticeMinutes;
    if (Number.isInteger(maxAdvanceDays)) patch.maxAdvanceDays = maxAdvanceDays;
    if (typeof timezone === "string" && timezone.trim()) {
      patch.timezone = timezone.trim();
    }

    let availability;
    if (existing) {
      Object.assign(existing, patch);
      await existing.save();
      availability = existing;
    } else {
      availability = await ServiceAvailability.create({
        service: service._id,
        owner: userId,
        createdBy: userId,
        timezone: patch.timezone || "Africa/Kigali",
        slotMinutes: patch.slotMinutes ?? 15,
        minNoticeMinutes: patch.minNoticeMinutes ?? 60,
        maxAdvanceDays: patch.maxAdvanceDays ?? 90,
        weekly: patch.weekly,
      });
    }

    return res.json({ message: "Availability saved", availability });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid availability data" });
    }
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ------------------------------------------------------------------
// POST /api/services/:id/availability/overrides   (auth, owner only)
// Create or replace a per-date override.
//
// Body: { date: "2025-12-25", isClosed: true, note: "Christmas" }
//   or: { date: "2025-12-31", isClosed: false, ranges:[{start,end}], breaks:[...] }
// ------------------------------------------------------------------
export const upsertOverride = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
    });
    if (!service) return res.status(404).json({ message: "Service not found" });

    const { date, isClosed = false, ranges = [], breaks = [], note = "" } = req.body || {};
    const asDate = fromDateKey(String(date));
    if (!asDate) {
      return res.status(400).json({ message: "date must be YYYY-MM-DD" });
    }

    const cleanRanges = Array.isArray(ranges) ? ranges.filter(isValidRange) : [];
    const cleanBreaks = Array.isArray(breaks) ? breaks.filter(isValidRange) : [];

    if (!isClosed && cleanRanges.length === 0) {
      return res.status(400).json({
        message: "ranges are required when isClosed is false",
      });
    }

    const override = await ServiceAvailabilityOverride.findOneAndUpdate(
      { service: service._id, date: asDate },
      {
        $set: {
          owner: userId,
          isClosed: Boolean(isClosed),
          ranges: cleanRanges,
          breaks: cleanBreaks,
          note: String(note || "").slice(0, 200),
        },
        $setOnInsert: {
          service: service._id,
          date: asDate,
          createdBy: userId,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    return res.json({ message: "Override saved", override });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid override" });
    }
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ------------------------------------------------------------------
// GET /api/services/:id/availability/overrides   (auth, owner only)
// List all overrides for this service
// ------------------------------------------------------------------
export const listOverrides = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const service = await Service.findOne({ _id: req.params.id, owner: userId });
    if (!service) return res.status(404).json({ message: "Service not found" });

    const overrides = await ServiceAvailabilityOverride.find({
      service: service._id,
    }).sort({ date: 1 });

    return res.json({
      overrides: overrides.map((o) => ({
        ...o.toObject(),
        dateKey: toDateKey(o.date),
      })),
    });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// ------------------------------------------------------------------
// DELETE /api/services/:id/availability/overrides/:dateKey   (auth, owner only)
// Remove an override by its YYYY-MM-DD key
// ------------------------------------------------------------------
export const deleteOverride = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const asDate = fromDateKey(String(req.params.dateKey));
    if (!asDate) {
      return res.status(400).json({ message: "Invalid date key" });
    }

    const service = await Service.findOne({ _id: req.params.id, owner: userId });
    if (!service) return res.status(404).json({ message: "Service not found" });

    const removed = await ServiceAvailabilityOverride.findOneAndDelete({
      service: service._id,
      date: asDate,
    });
    if (!removed) return res.status(404).json({ message: "Override not found" });

    return res.json({ message: "Override deleted", dateKey: req.params.dateKey });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};

// Owner-only reservations are represented as date-specific breaks. The public
// slot generator and booking validator already exclude these intervals.
export const createAvailabilityReservation = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) return res.status(400).json({ message: "Invalid service id" });
    const { date, start, end, note = "Reserved by service owner" } = req.body || {};
    const asDate = fromDateKey(String(date || ""));
    if (!asDate) return res.status(400).json({ message: "date must be YYYY-MM-DD" });
    if (!isValidRange({ start, end }) || start >= 1440) return res.status(400).json({ message: "Choose a valid start and end time" });
    const service = await Service.findOne({ _id: req.params.id, owner: userId, status: { $ne: "archived" } });
    if (!service) return res.status(404).json({ message: "Service not found or not owned by you" });

    const occupied = await Booking.findOne({
      $and: [
        { $or: [{ provider: service.owner }, { userId: service.owner }] },
        { $or: [{ dateKey: String(date) }, { date: String(date) }] },
        { $or: [
          { status: { $in: ["pending", "confirmed", "completed"] } },
          { status: "pending_payment", createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) } },
        ] },
        { startMinute: { $lt: end }, endMinute: { $gt: start } },
      ],
    }).select("_id");
    if (occupied) return res.status(409).json({ message: "This time already contains a customer booking" });

    let override = await ServiceAvailabilityOverride.findOne({ service: service._id, date: asDate });
    if (!override) {
      const weekly = await ServiceAvailability.findOne({ service: service._id });
      const dayOfWeek = new Date(asDate).getUTCDay();
      const day = weekly?.weekly?.find((item) => item.dayOfWeek === dayOfWeek);
      const ranges = day?.isOpen ? day.ranges : [{ start: 0, end: 1440 }];
      if (day && !day.isOpen) return res.status(409).json({ message: "This service is closed on that date" });
      if (!ranges.some((range) => start >= range.start && end <= range.end)) return res.status(409).json({ message: "Reservation must be within the service's available hours" });
      override = await ServiceAvailabilityOverride.create({
        service: service._id, owner: userId, date: asDate, createdBy: userId,
        isClosed: false, ranges,
        breaks: [{ start, end, label: String(note).slice(0, 60) }],
      });
    } else {
      if (override.isClosed) return res.status(409).json({ message: "This date is already closed" });
      if (!override.ranges.some((range) => start >= range.start && end <= range.end)) return res.status(409).json({ message: "Reservation must be within the available hours for this date" });
      if ((override.breaks || []).some((b) => start < b.end && b.start < end)) return res.status(409).json({ message: "This time is already reserved" });
      override.breaks.push({ start, end, label: String(note).slice(0, 60) });
      await override.save();
    }
    return res.status(201).json({ message: "Time reserved", override });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ message: "A reservation already exists for this date; refresh and try again" });
    if (err?.name === "ValidationError") return res.status(400).json({ message: err.message });
    return res.status(500).json({ message: errMsg(err) });
  }
};

export const deleteAvailabilityReservation = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });
    if (!isOid(req.params.id)) return res.status(400).json({ message: "Invalid service id" });
    const { date, start, end } = req.body || {};
    const asDate = fromDateKey(String(date || ""));
    if (!asDate || !isValidRange({ start, end })) return res.status(400).json({ message: "Provide a valid date, start and end" });
    const service = await Service.findOne({ _id: req.params.id, owner: userId });
    if (!service) return res.status(404).json({ message: "Service not found or not owned by you" });
    const override = await ServiceAvailabilityOverride.findOne({ service: service._id, owner: userId, date: asDate });
    if (!override) return res.status(404).json({ message: "Reservation not found" });
    const before = override.breaks.length;
    override.breaks = override.breaks.filter((b) => !(b.start === start && b.end === end));
    if (override.breaks.length === before) return res.status(404).json({ message: "Reservation not found" });
    await override.save();
    return res.json({ message: "Reservation removed", override });
  } catch (err) {
    return res.status(500).json({ message: errMsg(err) });
  }
};
