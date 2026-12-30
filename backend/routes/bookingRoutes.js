import { Router } from "express";
import auth from "../middleware/auth.js";
import {
  getSlots,
  createBooking,
  listProviderBookings,
  lookupBooking,
  updateBookingStatus,
  cancelBookingAsCustomer,
} from "../controllers/bookingController.js";

const router = Router();

// ---- Public: availability lookup & guest booking ----
router.get("/services/:id/slots", getSlots);
router.post("/services/:id/bookings", createBooking);
router.get("/bookings/lookup", lookupBooking);
router.post("/bookings/:id/cancel", cancelBookingAsCustomer);

// ---- Provider (auth) ----
router.get("/bookings", auth, listProviderBookings);
router.get("/bookings/provider", auth, listProviderBookings);
router.patch("/bookings/:id/status", auth, updateBookingStatus);

export default router;