
// import Booking from "../models/Booking.js";
// import Service from "../models/Service.js";
// import User from "../models/User.js";
// import {
//   buildCustomerCalendarUrl,
// } from "../utils/calendarLink.js";
// import { createBookingCalendarEvent } from "../utils/googleCalendar.js";
// import { sendBookingNotification } from "../utils/bookingNotifications.js";
// import { requestEmailOtp, verifyEmailOtp } from "../utils/emailOtp.js";
// import { generateSlots } from "../utils/slotGenerator.js";
// import { getStripe } from "../utils/stripe.js";
// import { calculatePlatformSplit } from "../utils/money.js";
// import { createBookingPayoutTransaction } from "../utils/wallet.js";
// import {
//   findActiveSlotBookings,
//   getBusinessBySlug,
//   toPublicBusiness,
//   hasSlotConflict,
//   parseHHMM,
// } from "../utils/slotHelpers.js";

// const IS_PROD = process.env.NODE_ENV === "production";
// const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
// const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// const safeErr = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");

// // ===========================================================================
// // GET /api/public/businesses/:slug
// // Public business profile + its active services
// // ===========================================================================
// export const getPublicBusiness = async (req, res) => {
//   try {
//     const business = await getBusinessBySlug(req.params.slug);
//     if (!business) {
//       return res.status(404).json({ message: "Business not found" });
//     }

//     // ✅ Match the new Service model: owner + status 'active'
//     const services = await Service.find({
//       owner: business._id,
//       status: "active",
//     })
//       .select("name slug description icon pricing timing media category")
//       .populate("category", "slug name icon")
//       .populate("media", "url thumbnailUrl isCover sortOrder")
//       .sort({ name: 1 });

//     return res.json({
//       business: toPublicBusiness(business),
//       services,
//     });
//   } catch (error) {
//     return res.status(500).json({ message: safeErr(error) });
//   }
// };

// // ===========================================================================
// // POST /api/public/bookings/otp/request
// // Send an OTP before a booking
// // ===========================================================================
// export const requestPublicBookingOtp = async (req, res) => {
//   try {
//     const rawEmail = req.body?.customerEmail;
//     const email =
//       typeof rawEmail === "string" ? rawEmail.toLowerCase().trim() : "";

//     if (!email) return res.status(400).json({ message: "Email is required" });
//     if (!EMAIL_RE.test(email)) {
//       return res.status(400).json({ message: "Invalid email" });
//     }

//     const result = await requestEmailOtp({ email, purpose: "booking" });
//     return res.status(200).json({ message: "OTP sent", ...result });
//   } catch (error) {
//     return res.status(500).json({ message: safeErr(error) });
//   }
// };

// // ===========================================================================
// // POST /api/public/bookings/otp/verify
// // Verify OTP without consuming it (create booking consumes later)
// // ===========================================================================
// export const verifyPublicBookingOtp = async (req, res) => {
//   try {
//     const rawEmail = req.body?.customerEmail;
//     const email =
//       typeof rawEmail === "string" ? rawEmail.toLowerCase().trim() : "";
//     const otpCode = req.body?.emailOtp ?? req.body?.code;

//     if (!email || !otpCode) {
//       return res.status(400).json({ message: "Email and OTP are required" });
//     }
//     if (!EMAIL_RE.test(email)) {
//       return res.status(400).json({ message: "Invalid email" });
//     }

//     const otpResult = await verifyEmailOtp({
//       email,
//       purpose: "booking",
//       code: String(otpCode),
//       consume: false,
//     });

//     if (!otpResult.verified) {
//       return res
//         .status(400)
//         .json({ message: otpResult.reason || "Invalid OTP" });
//     }

//     return res.json({ message: "OTP verified" });
//   } catch (error) {
//     return res.status(500).json({ message: safeErr(error) });
//   }
// };

// // ===========================================================================
// // POST /api/public/businesses/:slug/bookings
// // Create a booking (paid → pending_payment + Stripe session)
// // ===========================================================================
// export const createPublicBooking = async (req, res) => {
//   try {
//     const {
//       serviceId,
//       customerName,
//       customerEmail,
//       customerAvatar,
//       date,
//       startTime,
//       notes,
//       emailOtp,
//     } = req.body || {};

//     // ---- Input ----
//     if (!serviceId || !customerName || !customerEmail || !date || !startTime) {
//       return res
//         .status(400)
//         .json({ message: "serviceId, customerName, customerEmail, date, startTime are required" });
//     }
//     if (!EMAIL_RE.test(String(customerEmail))) {
//       return res.status(400).json({ message: "Invalid customerEmail" });
//     }
//     if (!/^\d{1,2}:\d{2}$/.test(String(startTime))) {
//       return res.status(400).json({ message: "startTime must be HH:MM" });
//     }
//     if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
//       return res.status(400).json({ message: "date must be YYYY-MM-DD" });
//     }

//     const normalizedEmail = String(customerEmail).toLowerCase().trim();
//     const startMinute = parseHHMM(String(startTime));
//     if (!Number.isInteger(startMinute)) {
//       return res.status(400).json({ message: "Invalid startTime" });
//     }

//     // ---- Business ----
//     const business = await getBusinessBySlug(req.params.slug);
//     if (!business) {
//       return res.status(404).json({ message: "Business not found" });
//     }

//     // ---- Service (owner + active) ----
//     const service = await Service.findOne({
//       _id: serviceId,
//       owner: business._id,
//       status: "active",
//     });
//     if (!service) {
//       return res.status(404).json({ message: "Service not found" });
//     }

//     const durationMinutes = service.timing?.durationMinutes;
//     if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
//       return res
//         .status(500)
//         .json({ message: "Service duration is not configured" });
//     }
//     const endMinute = startMinute + durationMinutes;
//     if (endMinute > 1440) {
//       return res.status(400).json({ message: "Booking would run past midnight" });
//     }

//     // ---- Slot conflict pre-check ----
//     const occupying = await findActiveSlotBookings({
//       providerId: business._id,
//       dateKey: String(date),
//     });
//     if (
//       hasSlotConflict({
//         candidateStartMinute: startMinute,
//         candidateEndMinute: endMinute,
//         bookings: occupying,
//       })
//     ) {
//       return res
//         .status(409)
//         .json({ message: "That slot is no longer available" });
//     }

//     // ---- OTP (consume now) ----
//     if (!emailOtp) {
//       return res
//         .status(400)
//         .json({ message: "Email verification (emailOtp) is required" });
//     }
//     const otpResult = await verifyEmailOtp({
//       email: normalizedEmail,
//       purpose: "booking",
//       code: String(emailOtp),
//       consume: true,
//     });
//     if (!otpResult.verified) {
//       return res
//         .status(400)
//         .json({ message: otpResult.reason || "Email verification failed" });
//     }

//     // ---- Money ----
//     // Service.pricing.amount is ALREADY in minor units. Do NOT re-multiply.
//     const amountMinor = Math.max(0, Number(service.pricing?.amount || 0));
//     const currency = String(service.pricing?.currency || "rwf").toLowerCase();

//     const { platformFeeAmount, providerPayoutAmount } =
//       calculatePlatformSplit(amountMinor);

//     const stripe = amountMinor > 0 ? getStripe() : null;
//     if (amountMinor > 0 && !stripe) {
//       return res
//         .status(503)
//         .json({ message: "Stripe payments are not configured yet" });
//     }

//     // ---- Customer calendar URL (unauthenticated fallback) ----
//     const customerCalendarUrl = buildCustomerCalendarUrl({
//       business,
//       service,
//       booking: {
//         date,
//         dateKey: date,
//         startMinute,
//         endMinute,
//         startTime: String(startTime),
//         endTime: `${String(Math.floor(endMinute / 60)).padStart(2, "0")}:${String(
//           endMinute % 60
//         ).padStart(2, "0")}`,
//         customerName,
//         customerEmail: normalizedEmail,
//         notes,
//         timezone: business.timezone || "Africa/Kigali",
//       },
//     });

//     // ---- Create booking ----
//     const isPaid = amountMinor > 0;

//     let booking;
//     try {
//       booking = await Booking.create({
//         // ✅ Dual field names for merged model compatibility
//         service: service._id,
//         serviceId: service._id,
//         provider: business._id,
//         userId: business._id,

//         date: String(date),
//         dateKey: String(date),
//         startMinute,
//         endMinute,
//         startTime: String(startTime),
//         endTime: `${String(Math.floor(endMinute / 60)).padStart(2, "0")}:${String(
//           endMinute % 60
//         ).padStart(2, "0")}`,
//         timezone: business.timezone || "Africa/Kigali",

//         customerName: String(customerName).trim(),
//         customerEmail: normalizedEmail,
//         customerAvatar: customerAvatar || "A1.png",
//         customerPhone: String(req.body?.customerPhone || "").trim(),

//         serviceName: service.name,
//         durationMinutes,

//         amount: amountMinor,
//         amountMinor,
//         platformFeeAmount,
//         providerPayoutAmount,
//         currency,
//         payoutStatus: isPaid ? "pending" : "not_required",
//         paymentStatus: isPaid ? "pending" : "not_required",
//         status: isPaid ? "pending_payment" : "confirmed",

//         notes: String(notes || "").trim(),
//         customerCalendarUrl,
//       });
//     } catch (err) {
//       if (err?.code === 11000) {
//         return res
//           .status(409)
//           .json({ message: "That slot was just taken. Please pick another." });
//       }
//       throw err;
//     }

//     // ---- Free booking → confirm + calendar + email immediately ----
//     if (!isPaid) {
//       try {
//         const calendarResult = await createBookingCalendarEvent({
//           business,
//           service,
//           booking,
//         });
//         booking.googleEventId = calendarResult.googleEventId || "";
//         booking.customerCalendarUrl =
//           calendarResult.customerCalendarUrl || customerCalendarUrl;
//         booking.providerCalendarUrl = calendarResult.providerCalendarUrl || "";
//         await booking.save();
//       } catch (calendarError) {
//         console.error(
//           "Calendar create failed (free booking):",
//           calendarError?.message
//         );
//       }

//       sendBookingNotification({
//         business,
//         service,
//         booking: {
//           _id: booking._id,
//           customerName: booking.customerName,
//           customerEmail: booking.customerEmail,
//           date: booking.dateKey || booking.date,
//           startTime: booking.startTime,
//           endTime: booking.endTime,
//           status: booking.status,
//           paymentStatus: booking.paymentStatus,
//           amount: booking.amountMinor ?? booking.amount,
//           currency: booking.currency,
//           notes: booking.notes,
//           customerCalendarUrl: booking.customerCalendarUrl,
//         },
//         type: "confirmed",
//       }).catch((e) =>
//         console.error("Booking email failed:", e?.message || e)
//       );

//       return res.status(201).json({
//         message: "Booking confirmed",
//         booking,
//         customerCalendarUrl: booking.customerCalendarUrl,
//         requiresPayment: false,
//       });
//     }

//     // ---- Paid booking → Stripe checkout ----
//     let session;
//     try {
//       session = await stripe.checkout.sessions.create({
//         mode: "payment",
//         payment_method_types: ["card"],
//         customer_email: normalizedEmail,
//         line_items: [
//           {
//             quantity: 1,
//             price_data: {
//               currency,
//               unit_amount: amountMinor, // ✅ already minor — no re-multiply
//               product_data: {
//                 name: service.name,
//                 description: `${date} ${startTime} (${durationMinutes} min)`,
//               },
//             },
//           },
//         ],
//         metadata: {
//           bookingId: String(booking._id),
//           providerId: String(business._id),
//         },
//         success_url: `${CLIENT_URL}/booking/success?session_id={CHECKOUT_SESSION_ID}&slug=${business.slug}`,
//         cancel_url: `${CLIENT_URL}/booking/cancelled?booking_id=${booking._id}&slug=${business.slug}`,
//       });
//     } catch (stripeError) {
//       // Roll back the pending booking so the slot isn't held for nothing
//       await Booking.deleteOne({ _id: booking._id }).catch(() => {});
//       return res.status(502).json({
//         message: "Failed to create payment session",
//         error: IS_PROD ? undefined : stripeError?.message,
//       });
//     }

//     booking.stripeSessionId = session.id;
//     booking.paymentRef = session.id;
//     await booking.save();

//     return res.status(201).json({
//       message: "Continue to payment",
//       bookingId: booking._id,
//       checkoutUrl: session.url,
//       requiresPayment: true,
//     });
//   } catch (error) {
//     return res
//       .status(error.statusCode || 500)
//       .json({ message: safeErr(error) });
//   }
// };

// // ===========================================================================
// // Internal: confirm a paid booking (called from getBookingStatus / webhook)
// // ===========================================================================
// export const confirmPaidBooking = async ({
//   booking,
//   business,
//   service,
//   session,
// }) => {
//   // Idempotent — already confirmed
//   if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
//     return booking;
//   }

//   // Re-check conflict (someone else may have paid while this one was pending)
//   const conflicts = await Booking.find({
//     _id: { $ne: booking._id },
//     $or: [{ provider: booking.provider }, { userId: booking.userId }],
//     $or: [
//       { dateKey: booking.dateKey, status: "confirmed" },
//       { date: booking.date, status: "confirmed" },
//     ],
//   }).select("startMinute endMinute startTime endTime");

//   if (
//     hasSlotConflict({
//       candidateStartMinute: booking.startMinute ?? parseHHMM(booking.startTime),
//       candidateEndMinute: booking.endMinute ?? parseHHMM(booking.endTime),
//       bookings: conflicts,
//     })
//   ) {
//     booking.status = "payment_failed";
//     booking.paymentStatus = "failed";
//     booking.statusHistory.push({
//       from: booking.status,
//       to: "payment_failed",
//       by: "system",
//       reason: "Slot taken between payment start and confirmation",
//     });
//     await booking.save();
//     throw new Error("This slot is no longer available. No booking was created.");
//   }

//   const prevStatus = booking.status;
//   booking.status = "confirmed";
//   booking.paymentStatus = "paid";
//   booking.payoutStatus =
//     (booking.providerPayoutAmount || 0) > 0 ? "available" : "not_required";
//   if (session?.id) {
//     booking.paymentRef = session.id;
//     if (!booking.stripeSessionId) booking.stripeSessionId = session.id;
//   }
//   booking.statusHistory.push({
//     from: prevStatus,
//     to: "confirmed",
//     by: "system",
//     reason: "Payment received",
//   });

//   // Calendar event
//   try {
//     const calendarResult = await createBookingCalendarEvent({
//       business,
//       service,
//       booking,
//     });
//     booking.googleEventId = calendarResult.googleEventId || "";
//     if (calendarResult.customerCalendarUrl) {
//       booking.customerCalendarUrl = calendarResult.customerCalendarUrl;
//     }
//     if (calendarResult.providerCalendarUrl) {
//       booking.providerCalendarUrl = calendarResult.providerCalendarUrl;
//     }
//   } catch (calendarError) {
//     console.error(
//       "Calendar create failed (paid booking):",
//       calendarError?.message
//     );
//   }

//   await booking.save();

//   // Wallet ledger — booking payout
//   await createBookingPayoutTransaction({
//     booking,
//     description: `Booking payment from ${booking.customerName || "Customer"}`,
//   }).catch((e) => console.error("Payout txn failed:", e?.message || e));

//   // Email
//   sendBookingNotification({
//     business,
//     service,
//     booking: {
//       _id: booking._id,
//       customerName: booking.customerName,
//       customerEmail: booking.customerEmail,
//       date: booking.dateKey || booking.date,
//       startTime: booking.startTime,
//       endTime: booking.endTime,
//       status: booking.status,
//       paymentStatus: booking.paymentStatus,
//       amount: booking.amountMinor ?? booking.amount,
//       currency: booking.currency,
//       notes: booking.notes,
//       customerCalendarUrl: booking.customerCalendarUrl,
//     },
//     type: "confirmed",
//   }).catch((e) => console.error("Booking email failed:", e?.message || e));

//   return booking;
// };

// // ===========================================================================
// // GET /api/public/bookings/status?session_id=...&booking_id=...
// // ===========================================================================
// export const getBookingStatus = async (req, res) => {
//   try {
//     const { session_id: sessionId, booking_id: bookingId } = req.query;

//     if (!sessionId && !bookingId) {
//       return res
//         .status(400)
//         .json({ message: "session_id or booking_id is required" });
//     }

//     const query = sessionId
//       ? { stripeSessionId: String(sessionId) }
//       : { _id: String(bookingId) };

//     let booking = await Booking.findOne(query).populate(
//       "service",
//       "name pricing timing"
//     );
//     if (!booking) {
//       return res.status(404).json({ message: "Booking not found" });
//     }

//     // If already confirmed → just return it
//     if (
//       booking.status === "confirmed" &&
//       booking.paymentStatus === "paid"
//     ) {
//       return res.json({ booking });
//     }

//     // If still pending_payment → verify Stripe
//     if (sessionId && booking.status === "pending_payment") {
//       const stripe = getStripe();
//       if (!stripe) {
//         return res
//           .status(503)
//           .json({ message: "Stripe payments are not configured yet" });
//       }

//       let session;
//       try {
//         session = await stripe.checkout.sessions.retrieve(String(sessionId));
//       } catch (stripeError) {
//         return res.status(502).json({
//           message: "Failed to fetch payment session",
//           error: IS_PROD ? undefined : stripeError?.message,
//         });
//       }

//       if (session.payment_status !== "paid") {
//         const prev = booking.status;
//         booking.status = "payment_failed";
//         booking.paymentStatus = "failed";
//         booking.statusHistory.push({
//           from: prev,
//           to: "payment_failed",
//           by: "system",
//           reason: `Stripe session payment_status: ${session.payment_status}`,
//         });
//         await booking.save();
//         return res.status(402).json({
//           message: "Payment was not successful. No booking was created.",
//           booking,
//         });
//       }

//       const [business, service] = await Promise.all([
//         User.findById(booking.provider || booking.userId),
//         Service.findById(booking.service || booking.serviceId),
//       ]);
//       if (!business || !service) {
//         return res
//           .status(404)
//           .json({ message: "Booking provider or service was not found" });
//       }

//       try {
//         await confirmPaidBooking({ booking, business, service, session });
//       } catch (err) {
//         return res.status(409).json({ message: err.message });
//       }

//       booking = await Booking.findById(booking._id).populate(
//         "service",
//         "name pricing timing"
//       );
//     }

//     return res.json({ booking });
//   } catch (error) {
//     return res.status(500).json({ message: safeErr(error) });
//   }
// };

// export const cancelPublicBookingPayment = async (req, res) => {
//   try {
//     const bookingId = req.body?.booking_id || req.body?.bookingId;
//     if (!bookingId) {
//       return res
//         .status(400)
//         .json({ message: "booking_id is required" });
//     }

//     const booking = await Booking.findOne({
//       _id: String(bookingId),
//       status: "pending_payment",
//     });
//     if (!booking) {
//       return res.json({ message: "No pending booking to cancel" });
//     }

//     const prev = booking.status;
//     booking.status = "payment_failed";
//     booking.paymentStatus = "failed";
//     booking.statusHistory.push({
//       from: prev,
//       to: "payment_failed",
//       by: "customer",
//       reason: "Checkout cancelled",
//     });
//     await booking.save();

//     return res.json({
//       message: "Payment was not completed. No booking was created.",
//     });
//   } catch (error) {
//     return res.status(500).json({ message: safeErr(error) });
//   }
// };
import mongoose from "mongoose";
import { randomUUID } from "crypto";
import BookingDayLock from "../models/BookingDayLock.js";
import { ServiceAvailability, ServiceAvailabilityOverride } from "../models/Availability.js";
import { dayOfWeekFor, fromDateKey, isWithinBookingWindow } from "../utils/time.js";
import { buildSlots, applyBuffers, overlapsAny } from "../utils/overlap.js";
import Booking from "../models/Booking.js";
import Service from "../models/Service.js";
import User from "../models/User.js";
import { buildCustomerCalendarUrl } from "../utils/calendarLink.js";
import { createBookingCalendarEvent } from "../utils/googleCalendar.js";
import { sendBookingNotification } from "../utils/bookingNotifications.js";
import { requestEmailOtp, verifyEmailOtp } from "../utils/emailOtp.js";
import { getStripe } from "../utils/stripe.js";
import { calculatePlatformSplit } from "../utils/money.js";
import { createBookingPayoutTransaction } from "../utils/wallet.js";
import {
  findActiveSlotBookings,
  getBusinessBySlug,
  toPublicBusiness,
  hasSlotConflict,
  parseHHMM,
} from "../utils/slotHelpers.js";

const IS_PROD = process.env.NODE_ENV === "production";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{1,2}:\d{2}$/;
const safeErr = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

const isValidDateString = (s) => {
  if (!DATE_RE.test(String(s))) return false;
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  // Round-trip: rejects "2026-02-31" which JS rolls over to March
  return d.toISOString().slice(0, 10) === String(s);
};

const localMinutesToUtcMs = (dateKey, minutes, timezone) => {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const naive = Date.parse(`${dateKey}T${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")}:00.000Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(naive));
  const get = (type) => parts.find((part) => part.type === type)?.value;
  const offsetMinutes = Number(get("hour") || 0) * 60 + Number(get("minute") || 0) - minutes;
  return naive - offsetMinutes * 60_000;
};

const acquireBookingDayLock = async (provider, dateKey) => {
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

const isValidTimeString = (s) => {
  if (!TIME_RE.test(String(s))) return false;
  const [h, m] = String(s).split(":").map(Number);
  return (
    Number.isInteger(h) &&
    Number.isInteger(m) &&
    h >= 0 &&
    h <= 23 &&
    m >= 0 &&
    m <= 59
  );
};

const minutesToHHMM = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(
    minutes % 60
  ).padStart(2, "0")}`;

/**
 * Safe projection of a Booking for public/unauthenticated callers.
 * Never exposes payout/financial internals or provider calendar URLs.
 */
const toPublicBookingResponse = (booking) => {
  if (!booking) return null;
  const b = booking.toObject ? booking.toObject() : booking;
  return {
    _id: b._id,
    bookingId: b._id,
    status: b.status,
    paymentStatus: b.paymentStatus,
    serviceName: b.serviceName || b.service?.name || "",
    serviceId: b.service || b.serviceId || null,
    date: b.dateKey || b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    durationMinutes: b.durationMinutes,
    customerName: b.customerName,
    amount: b.amountMinor ?? b.amount ?? 0,
    currency: b.currency,
    notes: b.notes || "",
    customerCalendarUrl: b.customerCalendarUrl || "",
    createdAt: b.createdAt,
  };
};

// ===========================================================================
// GET /api/public/businesses/:slug
// Public business profile + its active services
// ===========================================================================
export const getPublicBusiness = async (req, res) => {
  try {
    const business = await getBusinessBySlug(req.params.slug);
    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }

    const services = await Service.find({
      owner: business._id,
      status: "active",
    })
      .select("name slug description icon pricing timing media category")
      .populate("category", "slug name icon")
      .populate("media", "url thumbnailUrl isCover sortOrder")
      .sort({ name: 1 });

    return res.json({
      business: toPublicBusiness(business),
      services,
      // ✅ NEW: signal canonical slug when request was a historical slug
      canonicalSlug: business.slug,
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// POST /api/public/bookings/otp/request
// Send an OTP before a booking
// ===========================================================================
export const requestPublicBookingOtp = async (req, res) => {
  try {
    const rawEmail = req.body?.customerEmail;
    const email =
      typeof rawEmail === "string" ? rawEmail.toLowerCase().trim() : "";

    if (!email) return res.status(400).json({ message: "Email is required" });
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Invalid email" });
    }

    const otpResponse = await requestEmailOtp({ email, purpose: "booking" });

    // ✅ FIX: do NOT spread `...otpResponse`. Pick explicit fields only.
    // Prevents dev-only `otp` field or unknown fields from leaking.
    const safeResponse = { message: "OTP sent" };
    if (otpResponse?.expiresIn !== undefined) {
      safeResponse.expiresIn = otpResponse.expiresIn;
    }
    if (otpResponse?.expiresAt !== undefined) {
      safeResponse.expiresAt = otpResponse.expiresAt;
    }
    if (!IS_PROD && otpResponse?.otp !== undefined) {
      safeResponse.devOtp = otpResponse.otp;
    }

    return res.status(200).json(safeResponse);
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// POST /api/public/bookings/otp/verify
// Verify OTP without consuming it (create booking consumes later)
// ===========================================================================
export const verifyPublicBookingOtp = async (req, res) => {
  try {
    const rawEmail = req.body?.customerEmail;
    const email =
      typeof rawEmail === "string" ? rawEmail.toLowerCase().trim() : "";
    const otpCode = req.body?.emailOtp ?? req.body?.code;

    if (!email || !otpCode) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Invalid email" });
    }

    const otpResult = await verifyEmailOtp({
      email,
      purpose: "booking",
      code: String(otpCode),
      consume: false,
    });

    if (!otpResult.verified) {
      return res
        .status(400)
        .json({ message: otpResult.reason || "Invalid OTP" });
    }

    return res.json({ message: "OTP verified" });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// POST /api/public/businesses/:slug/bookings
// Create a booking (paid → pending_payment + Stripe session)
// ===========================================================================
export const createPublicBooking = async (req, res) => {
  try {
    const {
      serviceId,
      customerName,
      customerEmail,
      customerAvatar,
      date,
      startTime,
      notes,
      emailOtp,
    } = req.body || {};

    // ---- Input ----
    if (!serviceId || !customerName || !customerEmail || !date || !startTime) {
      return res.status(400).json({
        message:
          "serviceId, customerName, customerEmail, date, startTime are required",
      });
    }

    // ✅ FIX: ObjectId validation — prevents Mongoose CastError → 500
    if (!mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({ message: "Invalid serviceId" });
    }
    if (!EMAIL_RE.test(String(customerEmail))) {
      return res.status(400).json({ message: "Invalid customerEmail" });
    }
    if (!isValidTimeString(startTime)) {
      return res
        .status(400)
        .json({ message: "startTime must be HH:MM (00:00–23:59)" });
    }
    // ✅ FIX: real date validation — rejects 2026-02-31 / 2026-99-99
    if (!isValidDateString(date)) {
      return res
        .status(400)
        .json({ message: "date must be a valid YYYY-MM-DD" });
    }

    const normalizedEmail = String(customerEmail).toLowerCase().trim();
    const startMinute = parseHHMM(String(startTime));
    if (!Number.isInteger(startMinute)) {
      return res.status(400).json({ message: "Invalid startTime" });
    }

    // ---- Business ----
    const business = await getBusinessBySlug(req.params.slug);
    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }

    // ---- Service (owner + active) ----
    const service = await Service.findOne({
      _id: serviceId,
      owner: business._id,
      status: "active",
    });
    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    // Serialize all bookings for this provider/date so simultaneous requests
    // cannot both pass the availability check before either writes a booking.
    const dayLockToken = await acquireBookingDayLock(business._id, String(date));
    if (!dayLockToken) {
      return res.status(409).json({ message: "Another booking is being placed for this provider and date. Please retry shortly." });
    }
    res.on("finish", () => {
      BookingDayLock.deleteOne({ provider: business._id, dateKey: String(date), token: dayLockToken })
        .catch((lockError) => console.error("Booking lock release failed:", lockError?.message || lockError));
    });

    const durationMinutes = service.timing?.durationMinutes;
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      return res
        .status(500)
        .json({ message: "Service duration is not configured" });
    }
    const endMinute = startMinute + durationMinutes;
    if (endMinute > 1440) {
      return res
        .status(400)
        .json({ message: "Booking would run past midnight" });
    }

    // ---- Enforce provider availability and booking window ----
    const availability = await ServiceAvailability.findOne({ service: service._id });
    if (!availability) {
      return res.status(409).json({ message: "This service has no availability configured yet." });
    }
    const timezone = availability.timezone || business.timezone || "Africa/Kigali";
    const dayOfWeek = dayOfWeekFor(String(date), timezone);
    const override = await ServiceAvailabilityOverride.findOne({
      service: service._id,
      date: fromDateKey(String(date)),
    });
    const weeklyDay = availability.weekly.find((day) => day.dayOfWeek === dayOfWeek);
    const ranges = override ? (override.isClosed ? [] : override.ranges || []) : (weeklyDay?.isOpen ? weeklyDay.ranges || [] : []);
    const breaks = override ? (override.isClosed ? [] : override.breaks || []) : (weeklyDay?.isOpen ? weeklyDay.breaks || [] : []);
    if (!ranges.length) {
      return res.status(409).json({ message: "The provider is not accepting bookings on this date." });
    }
    const slotMinutes = Number(availability.slotMinutes || 15);
    const validStarts = buildSlots({ ranges, breaks, durationMinutes, slotMinutes });
    if (!validStarts.some((slot) => slot.start === startMinute)) {
      return res.status(409).json({ message: "That time is outside the provider's available booking slots." });
    }
    const startMs = localMinutesToUtcMs(String(date), startMinute, timezone);
    if (!isWithinBookingWindow({
      startMs,
      minNoticeMinutes: availability.minNoticeMinutes,
      maxAdvanceDays: availability.maxAdvanceDays,
    })) {
      return res.status(409).json({ message: "That time is outside the provider's booking window." });
    }

    // Check every active appointment for this provider, not only this service.
    const occupying = await Booking.find({
      $and: [
        { $or: [{ provider: business._id }, { userId: business._id }] },
        { $or: [{ dateKey: String(date) }, { date: String(date) }] },
        {
          $or: [
            { status: { $in: ["pending", "confirmed", "completed"] } },
            { status: "pending_payment", createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) } },
          ],
        },
      ],
    }).populate("service", "timing").select("startMinute endMinute startTime endTime service");
    const candidate = applyBuffers(
      { start: startMinute, end: endMinute },
      Number(service.timing?.bufferBeforeMinutes || 0),
      Number(service.timing?.bufferAfterMinutes || 0)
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
      return res.status(409).json({ message: "That slot is no longer available. Please choose another time." });
    }

    // ---- OTP: verify WITHOUT consuming yet (fix #4) ----
    // Consuming happens only after the booking row is written, so a failure
    // during Booking.create leaves the OTP usable for a retry.
    if (!emailOtp) {
      return res
        .status(400)
        .json({ message: "Email verification (emailOtp) is required" });
    }
    const otpResult = await verifyEmailOtp({
      email: normalizedEmail,
      purpose: "booking",
      code: String(emailOtp),
      consume: false, // ✅ FIX: don't burn the OTP until booking exists
    });
    if (!otpResult.verified) {
      return res
        .status(400)
        .json({ message: otpResult.reason || "Email verification failed" });
    }

    // ---- Money ----
    const amountMinor = Math.max(0, Number(service.pricing?.amount || 0));
    const currency = String(service.pricing?.currency || "rwf").toLowerCase();

    const { platformFeeAmount, providerPayoutAmount } =
      calculatePlatformSplit(amountMinor);

    const stripe = amountMinor > 0 ? getStripe() : null;
    if (amountMinor > 0 && !stripe) {
      return res
        .status(503)
        .json({ message: "Stripe payments are not configured yet" });
    }

    // ---- Customer calendar URL ----
    const endTimeStr = minutesToHHMM(endMinute);
    const customerCalendarUrl = buildCustomerCalendarUrl({
      business,
      service,
      booking: {
        date,
        dateKey: date,
        startMinute,
        endMinute,
        startTime: String(startTime),
        endTime: endTimeStr,
        customerName,
        customerEmail: normalizedEmail,
        notes,
        timezone,
      },
    });

    // ---- Create booking ----
    const isPaid = amountMinor > 0;

    let booking;
    try {
      booking = await Booking.create({
        service: service._id,
        serviceId: service._id,
        availability: availability._id,
        provider: business._id,
        userId: business._id,

        date: String(date),
        dateKey: String(date),
        startMinute,
        endMinute,
        startTime: String(startTime),
        endTime: endTimeStr,
        timezone: business.timezone || "Africa/Kigali",

        customerName: String(customerName).trim(),
        customerEmail: normalizedEmail,
        customerAvatar: customerAvatar || "A1.png",
        customerPhone: String(req.body?.customerPhone || "").trim(),

        serviceName: service.name,
        durationMinutes,

        amount: amountMinor,
        amountMinor,
        platformFeeAmount,
        providerPayoutAmount,
        currency,
        payoutStatus: isPaid ? "pending" : "not_required",
        paymentStatus: isPaid ? "pending" : "not_required",
        status: isPaid ? "pending_payment" : "confirmed",

        notes: String(notes || "").trim(),
        customerCalendarUrl,
      });
    } catch (err) {
      if (err?.code === 11000) {
        return res
          .status(409)
          .json({ message: "That slot was just taken. Please pick another." });
      }
      throw err;
    }

    // ✅ FIX: consume the OTP now that the booking exists.
    // Best-effort — a consume failure must not undo a successful booking;
    // the OTP will expire naturally (TTL).
    await verifyEmailOtp({
      email: normalizedEmail,
      purpose: "booking",
      code: String(emailOtp),
      consume: true,
    }).catch((e) =>
      console.error("OTP consume failed (booking created):", e?.message || e)
    );

    // ---- Free booking → calendar + email immediately ----
    if (!isPaid) {
      try {
        const calendarResult = await createBookingCalendarEvent({
          business,
          service,
          booking,
        });
        booking.googleEventId = calendarResult.googleEventId || "";
        booking.customerCalendarUrl =
          calendarResult.customerCalendarUrl || customerCalendarUrl;
        booking.providerCalendarUrl = calendarResult.providerCalendarUrl || "";
        await booking.save();
      } catch (calendarError) {
        console.error(
          "Calendar create failed (free booking):",
          calendarError?.message
        );
      }

      sendBookingNotification({
        business,
        service,
        booking: {
          _id: booking._id,
          customerName: booking.customerName,
          customerEmail: booking.customerEmail,
          date: booking.dateKey || booking.date,
          startTime: booking.startTime,
          endTime: booking.endTime,
          status: booking.status,
          paymentStatus: booking.paymentStatus,
          amount: booking.amountMinor ?? booking.amount,
          currency: booking.currency,
          notes: booking.notes,
          customerCalendarUrl: booking.customerCalendarUrl,
        },
        type: "confirmed",
      }).catch((e) =>
        console.error("Booking email failed:", e?.message || e)
      );

      // ✅ FIX: return a safe projection, not the raw Mongoose doc
      return res.status(201).json({
        message: "Booking confirmed",
        booking: toPublicBookingResponse(booking),
        customerCalendarUrl: booking.customerCalendarUrl,
        requiresPayment: false,
      });
    }

    // ---- Paid booking → Stripe checkout ----
    let session;
    try {
      session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: normalizedEmail,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency,
              unit_amount: amountMinor,
              product_data: {
                name: service.name,
                description: `${date} ${startTime} (${durationMinutes} min)`,
              },
            },
          },
        ],
        metadata: {
          bookingId: String(booking._id),
          providerId: String(business._id),
        },
        success_url: `${CLIENT_URL}/booking/success?session_id={CHECKOUT_SESSION_ID}&slug=${business.slug}`,
        cancel_url: `${CLIENT_URL}/booking/cancelled?booking_id=${booking._id}&slug=${business.slug}`,
      });
    } catch (stripeError) {
      await Booking.deleteOne({ _id: booking._id }).catch(() => {});
      return res.status(502).json({
        message: "Failed to create payment session",
        error: IS_PROD ? undefined : stripeError?.message,
      });
    }

    booking.stripeSessionId = session.id;
    booking.paymentRef = session.id;
    await booking.save();

    // ✅ Safe response — no raw mongoose doc
    return res.status(201).json({
      message: "Continue to payment",
      bookingId: booking._id,
      checkoutUrl: session.url,
      requiresPayment: true,
    });
  } catch (error) {
    return res
      .status(error.statusCode || 500)
      .json({ message: safeErr(error) });
  }
};

// ===========================================================================
// Internal: confirm a paid booking (called from getBookingStatus / webhook)
// ===========================================================================
export const confirmPaidBooking = async ({
  booking,
  business,
  service,
  session,
}) => {
  // Idempotent — already confirmed
  if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
    return booking;
  }

  const lockDateKey = booking.dateKey || booking.date;
  const lockProviderId = booking.provider || booking.userId;
  const lockToken = await acquireBookingDayLock(lockProviderId, lockDateKey);
  if (!lockToken) {
    throw new Error("Another booking is being processed for this provider and date. Please retry shortly.");
  }

  try {
  // Recheck the provider's calendar while holding the same distributed lock
  // used by new bookings, so payment confirmations cannot race one another.
  // ✅ FIX (critical): use $and — the previous code had two `$or` keys in one
  // object literal, so the SECOND `$or` silently overwrote the FIRST. The
  // provider filter was being dropped, causing false conflict matches across
  // ALL providers at the same time slot.
  const conflicts = await Booking.find({
    _id: { $ne: booking._id },
    $and: [
      { $or: [{ provider: booking.provider }, { userId: booking.userId }] },
      { $or: [{ dateKey: booking.dateKey }, { date: booking.date }] },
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
      start: booking.startMinute ?? parseHHMM(booking.startTime),
      end: booking.endMinute ?? parseHHMM(booking.endTime),
    },
    Number(service.timing?.bufferBeforeMinutes || 0),
    Number(service.timing?.bufferAfterMinutes || 0)
  );
  const blocked = conflicts.map((item) => applyBuffers(
    {
      start: Number.isInteger(item.startMinute) ? item.startMinute : parseHHMM(item.startTime),
      end: Number.isInteger(item.endMinute) ? item.endMinute : parseHHMM(item.endTime),
    },
    Number(item.service?.timing?.bufferBeforeMinutes || 0),
    Number(item.service?.timing?.bufferAfterMinutes || 0)
  )).filter(Boolean);

  if (!candidate || overlapsAny(candidate, blocked)) {
    const prev = booking.status;
    booking.status = "payment_failed";
    booking.paymentStatus = "failed";
    booking.statusHistory.push({
      from: prev,
      to: "payment_failed",
      by: "system",
      reason: "Slot taken between payment start and confirmation",
    });
    await booking.save();
    throw new Error(
      "This slot is no longer available. No booking was created."
    );
  }

  const prevStatus = booking.status;
  booking.status = "confirmed";
  booking.paymentStatus = "paid";
  booking.payoutStatus =
    (booking.providerPayoutAmount || 0) > 0 ? "available" : "not_required";
  if (session?.id) {
    booking.paymentRef = session.id;
    if (!booking.stripeSessionId) booking.stripeSessionId = session.id;
  }
  booking.statusHistory.push({
    from: prevStatus,
    to: "confirmed",
    by: "system",
    reason: "Payment received",
  });

  // Calendar event
  try {
    const calendarResult = await createBookingCalendarEvent({
      business,
      service,
      booking,
    });
    booking.googleEventId = calendarResult.googleEventId || "";
    if (calendarResult.customerCalendarUrl) {
      booking.customerCalendarUrl = calendarResult.customerCalendarUrl;
    }
    if (calendarResult.providerCalendarUrl) {
      booking.providerCalendarUrl = calendarResult.providerCalendarUrl;
    }
  } catch (calendarError) {
    console.error(
      "Calendar create failed (paid booking):",
      calendarError?.message
    );
  }

  await booking.save();

  // Wallet ledger — booking payout
  await createBookingPayoutTransaction({
    booking,
    description: `Booking payment from ${booking.customerName || "Customer"}`,
  }).catch((e) => console.error("Payout txn failed:", e?.message || e));

  // Email
  sendBookingNotification({
    business,
    service,
    booking: {
      _id: booking._id,
      customerName: booking.customerName,
      customerEmail: booking.customerEmail,
      date: booking.dateKey || booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      amount: booking.amountMinor ?? booking.amount,
      currency: booking.currency,
      notes: booking.notes,
      customerCalendarUrl: booking.customerCalendarUrl,
    },
    type: "confirmed",
  }).catch((e) => console.error("Booking email failed:", e?.message || e));

  return booking;
  } finally {
    await BookingDayLock.deleteOne({
      provider: lockProviderId,
      dateKey: lockDateKey,
      token: lockToken,
    }).catch((lockError) => console.error("Payment confirmation lock release failed:", lockError?.message || lockError));
  }
};

// ===========================================================================
// GET /api/public/bookings/status?session_id=...
// ✅ FIX: booking_id branch removed — it leaked full docs by guessable ID.
// Only session_id (from Stripe redirect) is accepted now.
// ===========================================================================
export const getBookingStatus = async (req, res) => {
  try {
    const { session_id: sessionId } = req.query;

    if (!sessionId) {
      return res.status(400).json({
        message: "session_id is required",
      });
    }

    // ✅ FIX: no populate — serviceName is already on the booking as a snapshot
    let booking = await Booking.findOne({
      stripeSessionId: String(sessionId),
    });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Already confirmed → return safe projection
    if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
      return res.json({ booking: toPublicBookingResponse(booking) });
    }

    // Still pending_payment → verify with Stripe
    if (booking.status === "pending_payment") {
      const stripe = getStripe();
      if (!stripe) {
        return res
          .status(503)
          .json({ message: "Stripe payments are not configured yet" });
      }

      let session;
      try {
        session = await stripe.checkout.sessions.retrieve(String(sessionId));
      } catch (stripeError) {
        return res.status(502).json({
          message: "Failed to fetch payment session",
          error: IS_PROD ? undefined : stripeError?.message,
        });
      }

      if (session.payment_status !== "paid") {
        const prev = booking.status;
        booking.status = "payment_failed";
        booking.paymentStatus = "failed";
        booking.statusHistory.push({
          from: prev,
          to: "payment_failed",
          by: "system",
          reason: `Stripe session payment_status: ${session.payment_status}`,
        });
        await booking.save();
        return res.status(402).json({
          message: "Payment was not successful. No booking was created.",
          booking: toPublicBookingResponse(booking),
        });
      }

      const [business, service] = await Promise.all([
        User.findById(booking.provider || booking.userId),
        Service.findById(booking.service || booking.serviceId),
      ]);
      if (!business || !service) {
        return res
          .status(404)
          .json({ message: "Booking provider or service was not found" });
      }

      try {
        await confirmPaidBooking({ booking, business, service, session });
      } catch (err) {
        return res.status(409).json({ message: err.message });
      }

      booking = await Booking.findById(booking._id);
    }

    return res.json({ booking: toPublicBookingResponse(booking) });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// POST /api/public/bookings/cancel-payment
// ===========================================================================
export const cancelPublicBookingPayment = async (req, res) => {
  try {
    const bookingId = req.body?.booking_id || req.body?.bookingId;
    if (!bookingId) {
      return res.status(400).json({ message: "booking_id is required" });
    }

    // ✅ FIX: reject invalid IDs before query (avoid CastError)
    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({ message: "Invalid booking_id" });
    }

    const booking = await Booking.findOne({
      _id: String(bookingId),
      status: "pending_payment",
    });
    if (!booking) {
      return res.json({ message: "No pending booking to cancel" });
    }

    // ✅ FIX (critical): verify with Stripe BEFORE cancelling.
    // If the customer already paid, do NOT mark payment_failed — let
    // getBookingStatus/confirmPaidBooking confirm it instead.
    if (booking.stripeSessionId) {
      const stripe = getStripe();
      if (stripe) {
        try {
          const session = await stripe.checkout.sessions.retrieve(
            String(booking.stripeSessionId)
          );
          if (
            session?.status === "complete" ||
            session?.payment_status === "paid"
          ) {
            // Payment already completed — do not cancel. Return success
            // (idempotent) so the caller can redirect to the success page.
            return res.status(200).json({
              message: "Payment already completed",
              paid: true,
            });
          }
        } catch (stripeErr) {
          // Couldn't verify with Stripe — don't cancel blindly.
          return res.status(502).json({
            message: "Could not verify payment status. Please try again.",
            error: IS_PROD ? undefined : stripeErr?.message,
          });
        }
      }
    }

    const prev = booking.status;
    booking.status = "payment_failed";
    booking.paymentStatus = "failed";
    booking.statusHistory.push({
      from: prev,
      to: "payment_failed",
      by: "customer",
      reason: "Checkout cancelled",
    });
    await booking.save();

    return res.json({
      message: "Payment was not completed. No booking was created.",
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};