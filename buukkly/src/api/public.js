import client from "./client";

export const getPublicBusiness = (slug) =>
  client.get(`/public/businesses/${encodeURIComponent(slug)}`);

export const requestPublicBookingOtp = (customerEmail) =>
  client.post("/public/bookings/otp/request", { customerEmail });

export const verifyPublicBookingOtp = ({ customerEmail, emailOtp }) =>
  client.post("/public/bookings/otp/verify", { customerEmail, emailOtp });


export const createPublicBooking = (slug, payload) =>
  client.post(
    `/public/businesses/${encodeURIComponent(slug)}/bookings`,
    payload
  );

export const getPublicBookingStatus = (sessionId) =>
  client.get("/public/bookings/status", {
    params: { session_id: sessionId },
  });


export const cancelPublicBookingPayment = (bookingId) =>
  client.post("/public/bookings/cancel-payment", { booking_id: bookingId });