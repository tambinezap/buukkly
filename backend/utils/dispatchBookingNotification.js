import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { sendBookingNotification } from "./bookingNotifications.js";

const EVENTS = {
  "booking-created": { customerTitle: "Booking received", providerTitle: "New booking received" },
  "booking-confirmed": { customerTitle: "Booking confirmed", providerTitle: "Booking confirmed" },
  "booking-rescheduled": { customerTitle: "Booking rescheduled", providerTitle: "Booking rescheduled" },
  "booking-cancelled": { customerTitle: "Booking cancelled", providerTitle: "Booking cancelled" },
  "payment-status": { customerTitle: "Payment status updated", providerTitle: "Payment status updated" },
};

const eventMessage = (type, booking) => {
  const when = [booking.dateKey || booking.date, booking.startTime && booking.endTime ? `${booking.startTime}–${booking.endTime}` : ""].filter(Boolean).join(" ");
  if (type === "booking-created") return `Your booking for ${booking.serviceName || "a service"} was received. Status: ${booking.status}.`;
  if (type === "booking-confirmed") return `Your booking for ${booking.serviceName || "a service"} on ${when} is confirmed.`;
  if (type === "booking-rescheduled") return `Your booking for ${booking.serviceName || "a service"} has a new appointment time: ${when}.`;
  if (type === "booking-cancelled") return `Your booking for ${booking.serviceName || "a service"} was cancelled.`;
  return `Payment for ${booking.serviceName || "your booking"} is now ${booking.paymentStatus || "updated"}.`;
};

export const dispatchBookingNotification = async ({ bookingId, type, reason = "" }) => {
  if (!EVENTS[type]) throw new Error(`Unsupported booking notification type: ${type}`);
  const Booking = (await import("../models/Booking.js")).Booking;
  const booking = await Booking.findById(bookingId).populate("provider", "email businessName name timezone brandAccent");
  if (!booking) return { skipped: true, reason: "booking-not-found" };

  const providerId = booking.provider?._id || booking.provider || booking.userId;
  const customer = await User.findOne({ email: String(booking.customerEmail || "").toLowerCase() }).select("_id email");
  const baseMessage = eventMessage(type, booking);
  const providerMessage = type === "booking-created"
    ? `${booking.customerName} booked ${booking.serviceName || "your service"} for ${booking.dateKey || booking.date} at ${booking.startTime}.`
    : baseMessage;

  const records = [];
  if (customer?._id) records.push({
    recipient: customer._id, booking: booking._id, type,
    title: EVENTS[type].customerTitle, message: reason ? `${baseMessage} Reason: ${reason}` : baseMessage,
    metadata: { bookingId: String(booking._id), status: booking.status, paymentStatus: booking.paymentStatus, audience: "customer" },
  });
  if (providerId) records.push({
    recipient: providerId, booking: booking._id, type,
    title: EVENTS[type].providerTitle, message: reason ? `${providerMessage} Reason: ${reason}` : providerMessage,
    metadata: { bookingId: String(booking._id), status: booking.status, paymentStatus: booking.paymentStatus, audience: "provider" },
  });

  if (records.length) {
    try { await Notification.insertMany(records, { ordered: false }); }
    catch (error) { console.error("[notifications] in-app persistence failed:", error?.message || error); }
  }

  const emailType = ({
    "booking-created": "created",
    "booking-confirmed": "confirmed",
    "booking-rescheduled": "rescheduled",
    "booking-cancelled": "cancelled",
    "payment-status": "payment",
  })[type];
  if (booking.provider?.email) {
    try {
      await sendBookingNotification({
        business: booking.provider,
        service: { name: booking.serviceName },
        booking: {
          _id: booking._id, customerName: booking.customerName, customerEmail: booking.customerEmail,
          date: booking.dateKey || booking.date, startTime: booking.startTime, endTime: booking.endTime,
          status: booking.status, paymentStatus: booking.paymentStatus, amount: booking.amountMinor ?? booking.amount,
          currency: (booking.currency || "rwf").toLowerCase(), notes: booking.notes,
          customerCalendarUrl: booking.customerCalendarUrl, notificationReason: reason,
        },
        type: emailType,
      });
    } catch (error) {
      console.error("[notifications] email dispatch failed:", error?.message || error);
    }
  }
  return { inApp: records.length, emailType };
};

export const scheduleBookingNotification = (args) => {
  dispatchBookingNotification(args).catch((error) =>
    console.error("[notifications] dispatch failed:", error?.message || error)
  );
};
