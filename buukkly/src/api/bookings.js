
// import client from "./client";


// /* ---------- Public business page ---------- */

// /** GET /api/public/businesses/:slug — public business profile + active services. */
// export const getPublicBusiness = (slug) =>
//   client.get(`/public/businesses/${slug}`);

// /* ---------- Booking OTP (public) ---------- */

// /** POST /api/public/bookings/otp/request — request email OTP before booking. */
// export const requestPublicBookingOtp = (customerEmail) =>
//   client.post("/public/bookings/otp/request", { customerEmail });

// /** POST /api/public/bookings/otp/verify — verify OTP without consuming it. */
// export const verifyPublicBookingOtp = ({ customerEmail, emailOtp }) => 
//   client.post("/public/bookings/otp/verify", { customerEmail, emailOtp });

// export const createPublicBooking = (slug, payload) =>
//   client.post(`/public/businesses/${slug}/bookings`, payload);

// /** GET /api/public/bookings/status?session_id=... — check Stripe payment status. */
// export const getPublicBookingStatus = (sessionId) =>
//   client.get("/public/bookings/status", {
//     params: { session_id: sessionId },
//   });

// /** POST /api/public/bookings/cancel-payment — mark a pending_payment booking as failed. */
// export const cancelPublicBookingPayment = (bookingId) =>
//   client.post("/public/bookings/cancel-payment", { booking_id: bookingId });

// /* ---------- Public slot lookup (bookingRoutes — no auth) ---------- */

// /** GET /api/services/:id/slots?date=YYYY-MM-DD — available slots for a date. */
// export const getServiceSlots = (serviceId, date) =>
//   client.get(`/services/${serviceId}/slots`, { params: { date } });

// /* ---------- Provider booking management (auth) ---------- */

// /** GET /api/bookings/provider — list bookings for the logged-in provider. */
// export const getProviderBookings = (params) =>
//   client.get("/bookings/provider", { params });

// /**
//  * PATCH /api/bookings/:id/status — provider updates booking status.
//  * Allowed: confirmed | completed | cancelled | no_show (per Booking schema)
//  */
// export const updateBookingStatus = (bookingId, status, reason = "") =>
//   client.patch(`/bookings/${bookingId}/status`, { status, reason });

// /* ---------- Guest booking cancel/lookup (public) ---------- */

// /** GET /api/bookings/lookup — lookup a booking by reference/email. */
// export const lookupBooking = (params) =>
//   client.get("/bookings/lookup", { params });

// /** POST /api/bookings/:id/cancel — customer cancels their booking. */
// export const cancelBookingAsCustomer = (bookingId, reason = "") =>
//   client.post(`/bookings/${bookingId}/cancel`, { reason });
import client from "./client";

const encodeSegment = (value) => encodeURIComponent(String(value ?? "").trim());

/* ---------- Public business page ---------- */

/** GET /api/public/businesses/:slug — public business profile + active services. */
export const getPublicBusiness = (slug) =>
  client.get(`/public/businesses/${encodeSegment(slug)}`);

/* ---------- Booking OTP (public) ---------- */

/** POST /api/public/bookings/otp/request — request email OTP before booking. */
export const requestPublicBookingOtp = (customerEmail) =>
  client.post("/public/bookings/otp/request", { customerEmail });

/** POST /api/public/bookings/otp/verify — verify OTP without consuming it. */
export const verifyPublicBookingOtp = ({ customerEmail, emailOtp }) =>
  client.post("/public/bookings/otp/verify", { customerEmail, emailOtp });

/** POST /api/public/businesses/:slug/bookings — create a public booking. */
export const createPublicBooking = (slug, payload) =>
  client.post(`/public/businesses/${encodeSegment(slug)}/bookings`, payload);

/** GET /api/public/bookings/status?session_id=... — check Stripe payment status. */
export const getPublicBookingStatus = (sessionId) =>
  client.get("/public/bookings/status", {
    params: { session_id: sessionId },
  });

/** POST /api/public/bookings/cancel-payment — mark a pending_payment booking as failed. */
export const cancelPublicBookingPayment = (bookingId) =>
  client.post("/public/bookings/cancel-payment", { booking_id: bookingId });

/* ---------- Public slot lookup (bookingRoutes — no auth) ---------- */

/** GET /api/services/:id/slots?date=YYYY-MM-DD — available slots for a date. */
export const getServiceSlots = (serviceId, date) =>
  client.get(`/services/${encodeSegment(serviceId)}/slots`, {
    params: { date },
  });

/* ---------- Provider booking management (auth) ---------- */

/** GET /api/bookings — primary provider booking list (used by useDashboardData). */
export const listBookings = (params) =>
  client.get("/bookings", { params });

/** GET /api/bookings/provider — backward-compatible provider booking list. */
export const getProviderBookings = (params) =>
  client.get("/bookings/provider", { params });

/**
 * PATCH /api/bookings/:id/status — provider updates booking status.
 * Allowed: pending | pending_payment | confirmed | completed | cancelled | payment_failed | no_show
 */
export const updateBookingStatus = (bookingId, status, reason = "") =>
  client.patch(`/bookings/${encodeSegment(bookingId)}/status`, {
    status,
    reason,
  });

/* ---------- Guest booking cancel/lookup (public) ---------- */

/** GET /api/bookings/lookup — lookup a booking by reference/email. */
export const lookupBooking = (params) =>
  client.get("/bookings/lookup", { params });

/**
 * POST /api/bookings/:id/cancel — customer cancels their booking.
 * Backend requires `email` along with optional `reason`.
 */
export const cancelBookingAsCustomer = (
  bookingId,
  { email, reason = "" } = {}
) =>
  client.post(`/bookings/${encodeSegment(bookingId)}/cancel`, {
    email,
    reason,
  });
/** PATCH /api/bookings/:id/reschedule — provider changes the appointment time. */
export const rescheduleBooking = (bookingId, { date, startTime, reason = "" }) =>
  client.patch(`/bookings/${encodeSegment(bookingId)}/reschedule`, { date, startTime, reason });
