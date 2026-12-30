/**
 * Build a Google Calendar "add event" URL for the customer.
 * Time is emitted in UTC (Z-suffixed) so Google renders it in the user's
 * own timezone correctly, using the provider's IANA timezone.
 */

const pad = (n) => String(n).padStart(2, "0");

const parseHHMM = (hhmm) => {
  if (typeof hhmm !== "string") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
};

const minutesToHHMM = (minutes) => {
  if (!Number.isInteger(minutes)) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${pad(h)}:${pad(m)}`;
};

/**
 * Convert a wall-clock date+time in an IANA timezone to a UTC string
 * in the "YYYYMMDDTHHmmssZ" format Google Calendar expects.
 */
const toGoogleDateTime = (dateKey, minutes, timezone) => {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  if (!Number.isInteger(minutes)) return null;

  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  // Build the naive UTC ms, then subtract the local offset at that instant.
  const naive = Date.parse(
    `${dateKey}T${pad(hh)}:${pad(mm)}:00.000Z`
  );
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(naive));
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const localHour = Number(get("hour") ?? "0");
  const localMinute = Number(get("minute") ?? "0");
  const offsetMin = localHour * 60 + localMinute - minutes;

  const utcMs = naive - offsetMin * 60_000;
  const d = new Date(utcMs);
  const Y = d.getUTCFullYear();
  const M = pad(d.getUTCMonth() + 1);
  const D = pad(d.getUTCDate());
  const h = pad(d.getUTCHours());
  const m = pad(d.getUTCMinutes());
  return `${Y}${M}${D}T${h}${m}00Z`;
};

export const buildCustomerCalendarUrl = ({ business, service, booking }) => {
  // Resolve date + start/end minutes from the merged Booking model
  const dateKey = booking.date || booking.dateKey;
  const startMinute =
    Number.isInteger(booking.startMinute)
      ? booking.startMinute
      : parseHHMM(booking.startTime);
  const endMinute =
    Number.isInteger(booking.endMinute)
      ? booking.endMinute
      : parseHHMM(booking.endTime);
  const timezone =
    business?.timezone || booking.timezone || "Africa/Kigali";

  if (
    !dateKey ||
    !Number.isInteger(startMinute) ||
    !Number.isInteger(endMinute)
  ) {
    return "";
  }

  const dtStart = toGoogleDateTime(dateKey, startMinute, timezone);
  const dtEnd = toGoogleDateTime(dateKey, endMinute, timezone);
  if (!dtStart || !dtEnd) return "";

  const text = `${service?.name || "Appointment"} with ${
    business?.businessName || business?.name || "Provider"
  }`;
  const details = booking.notes
    ? `${booking.notes}\n\nBooking with ${business?.businessName || "provider"}.`
    : `Booking with ${business?.businessName || "provider"}.`;
  const location = business?.address || business?.businessAddress || "";

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text,
    dates: `${dtStart}/${dtEnd}`,
    details,
    ctz: timezone,
  });
  if (location) params.set("location", location);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

// Named helper the calendar service can use
export { toGoogleDateTime, minutesToHHMM };