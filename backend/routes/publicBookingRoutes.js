import { Router } from "express";
import {
  getPublicBusiness,
  requestPublicBookingOtp,
  verifyPublicBookingOtp,
  createPublicBooking,
  getBookingStatus,
  cancelPublicBookingPayment,
} from "../controllers/publicController.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = Router();

const bookingOtpRequestLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyFn: (req) => `booking-otp:${String(req.body?.customerEmail || "").toLowerCase().trim()}:${req.ip}`,
});

const bookingOtpVerifyLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyFn: (req) => `booking-otp-verify:${String(req.body?.customerEmail || "").toLowerCase().trim()}:${req.ip}`,
});

const bookingCreateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyFn: (req) => `booking-create:${req.ip}`,
});

const publicViewLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  keyFn: (req) => `public-view:${req.ip}`,
});

router.get("/businesses/:slug", publicViewLimit, getPublicBusiness);
router.post("/bookings/otp/request", bookingOtpRequestLimit, requestPublicBookingOtp);
router.post("/bookings/otp/verify", bookingOtpVerifyLimit, verifyPublicBookingOtp);
router.post("/businesses/:slug/bookings", bookingCreateLimit, createPublicBooking);
router.get("/bookings/status", rateLimit({ windowMs: 60 * 1000, max: 60 }), getBookingStatus);
router.post("/bookings/cancel-payment", rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), cancelPublicBookingPayment);

export default router;
