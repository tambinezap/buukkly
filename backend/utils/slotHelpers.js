import Booking from "../models/Booking.js";
import User from "../models/User.js";

// Slot holds for in-flight payments: 30 min window
export const HOLD_WINDOW_MS = 30 * 60 * 1000;
export const holdWindowStart = () => new Date(Date.now() - HOLD_WINDOW_MS);

export const findActiveSlotBookings = ({ providerId, dateKey }) => {
  return Booking.find({
    $or: [
      { provider: providerId, dateKey },
      { userId: providerId, date: dateKey },
    ],
    $and: [
      {
        $or: [
          { status: { $in: ["confirmed", "completed"] } },
          {
            status: "pending_payment",
            createdAt: { $gte: holdWindowStart() },
          },
        ],
      },
    ],
  }).select("startMinute endMinute startTime endTime status");
};

/**
 * Resolve a provider (User) by their public slug.
 */
export const getBusinessBySlug = (slug) => {
  if (!slug || typeof slug !== "string") return Promise.resolve(null);
  return User.findOne({ slug: slug.toLowerCase().trim() });
};

/**
 * Strip private fields from a User doc for public exposure.
 */
export const toPublicBusiness = (business) => ({
  id: business._id,
  name: business.name,
  slug: business.slug,
  businessName: business.businessName,
  businessDescription: business.businessDescription,
  brandTheme: business.brandTheme,
  brandAccent: business.brandAccent,
  timezone: business.timezone,
  googleCalendarConnected: business.googleCalendarConnected,
});

/**
 * Filter a list of occupying bookings to those that overlap the candidate.
 * Accepts candidates in either string ("HH:MM") or integer minutes form.
 */
export const hasSlotConflict = ({
  candidateStartMinute,
  candidateEndMinute,
  bookings,
}) => {
  for (const b of bookings) {
    const s = Number.isInteger(b.startMinute)
      ? b.startMinute
      : parseHHMM(b.startTime);
    const e = Number.isInteger(b.endMinute) ? b.endMinute : parseHHMM(b.endTime);
    if (s === null || e === null) continue;
    if (candidateStartMinute < e && s < candidateEndMinute) return true;
  }
  return false;
};

const parseHHMM = (hhmm) => {
  if (typeof hhmm !== "string") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 24 || min < 0 || min > 59) return null;
  return h * 60 + min;
};

export { parseHHMM };