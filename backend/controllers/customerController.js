import mongoose from "mongoose";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import { cancelBookingCalendarEvent } from "../utils/googleCalendar.js";

const getUserId = (req) => req.user?.id || req.user?.userId;
const safeError = (error) =>
  process.env.NODE_ENV === "production" ? "Server error" : error?.message || "Server error";

export const listCustomerBookings = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return res.status(401).json({ message: "Not authorized" });
    }
    const user = await User.findById(userId).select("email name");
    if (!user) return res.status(401).json({ message: "Account not found" });

    const bookings = await Booking.find({
      customerEmail: user.email.toLowerCase(),
    })
      .populate("provider", "name businessName slug brandAccent")
      .populate("service", "name pricing timing")
      .sort({ dateKey: -1, startMinute: -1 })
      .limit(100);

    return res.json({ bookings });
  } catch (error) {
    return res.status(500).json({ message: safeError(error) });
  }
};

export const cancelOwnBooking = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return res.status(401).json({ message: "Not authorized" });
    }
    const user = await User.findById(userId).select("email");
    if (!user) return res.status(401).json({ message: "Account not found" });

    const booking = await Booking.findOne({
      _id: req.params.id,
      customerEmail: user.email.toLowerCase(),
    });
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.status === "pending_payment") {
      return res.status(409).json({ message: "Payment is still being processed. Check your payment status before cancelling." });
    }
    if (["cancelled", "completed", "no_show"].includes(booking.status)) {
      return res.status(400).json({ message: `Booking is already ${booking.status}` });
    }

    const previous = booking.status;
    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    booking.cancelledBy = "customer";
    booking.cancellationReason = String(req.body?.reason || "").slice(0, 500);
    booking.statusHistory.push({
      from: previous,
      to: "cancelled",
      by: "customer",
      reason: booking.cancellationReason,
    });
    await booking.save();
    Booking.findById(booking._id)
      .populate("provider", "name businessName slug timezone googleCalendarConnected googleRefreshToken googleCalendarId")
      .then(async (full) => {
        if (full?.provider) await cancelBookingCalendarEvent({ business: full.provider, booking: full });
      })
      .catch((error) => console.error("[customer.cancel] calendar update failed:", error?.message || error));
    return res.json({ message: "Booking cancelled", booking });
  } catch (error) {
    return res.status(500).json({ message: safeError(error) });
  }
};
