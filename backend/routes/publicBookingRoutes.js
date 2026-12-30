// import { Router } from "express";
// import {
//   getPublicBusiness,
//   requestPublicBookingOtp,
//   verifyPublicBookingOtp,
//   createPublicBooking,
//   getBookingStatus,
//   cancelPublicBookingPayment,
// } from "../controllers/publicController.js";

// const router = Router();

// // ---- Public business page ----
// router.get("/businesses/:slug", getPublicBusiness);

// // ---- OTP ----
// router.post("/bookings/otp/request", requestPublicBookingOtp);
// router.post("/bookings/otp/verify", verifyPublicBookingOtp);

// // ---- Booking + payment ----
// router.post("/businesses/:slug/bookings", createPublicBooking);
// router.get("/bookings/status", getBookingStatus);
// router.post("/bookings/cancel-payment", cancelPublicBookingPayment);

// export default router;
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

// Per-email + per-IP limit for OTP request
const BOOKING_OTP_LIMIT = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => {
    const email = String(req.body?.customerEmail || "")
      .toLowerCase()
      .trim();
    return `booking-otp:${email}:${req.ip}`;
  },
});

// Per-IP limit for booking creation (blocks scan/abuse)
const BOOKING_CREATE_LIMIT = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => `booking-create:${req.ip}`,
});

// Per-IP limit for public business view (blocks scraping at scale)
const PUBLIC_VIEW_LIMIT = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  keyGenerator: (req) => `public-view:${req.ip}`,
});

router.get("/businesses/:slug", PUBLIC_VIEW_LIMIT, getPublicBusiness);
router.post("/bookings/otp/request", BOOKING_OTP_LIMIT, requestPublicBookingOtp);
router.post("/bookings/otp/verify", verifyPublicBookingOtp);
router.post(
  "/businesses/:slug/bookings",
  BOOKING_CREATE_LIMIT,
  createPublicBooking
);
router.get("/bookings/status", getBookingStatus);
router.post("/bookings/cancel-payment", cancelPublicBookingPayment);

export default router;