import client from "./client";

export const getMyBookings = () => client.get("/customer/bookings");
export const cancelMyBooking = (bookingId, reason = "") =>
  client.post(`/customer/bookings/${encodeURIComponent(bookingId)}/cancel`, { reason });
