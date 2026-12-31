import { Router } from "express";
import auth from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import {
  getSlots,
  listProviderBookings,
  lookupBooking,
  updateBookingStatus,
  rescheduleBooking,
  cancelBookingAsCustomer,
} from "../controllers/bookingController.js";

const router = Router();

// ---- Public: availability lookup & guest booking ----
router.get("/services/:id/slots", rateLimit({ windowMs: 60 * 1000, max: 90 }), getSlots);
router.get("/bookings/lookup", rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), lookupBooking);
router.post("/bookings/:id/cancel", cancelBookingAsCustomer);

// ---- Provider (auth) ----
router.get("/bookings", auth, listProviderBookings);
router.get("/bookings/provider", auth, listProviderBookings);
router.patch("/bookings/:id/status", auth, updateBookingStatus);
router.patch("/bookings/:id/reschedule", auth, rescheduleBooking);

export default router;