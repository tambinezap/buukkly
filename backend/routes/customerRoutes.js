import { Router } from "express";
import auth from "../middleware/auth.js";
import { cancelOwnBooking, listCustomerBookings } from "../controllers/customerController.js";

const router = Router();
router.use(auth);
router.get("/bookings", listCustomerBookings);
router.post("/bookings/:id/cancel", cancelOwnBooking);

export default router;
