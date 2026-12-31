
const MINUTES_IN_DAY = 1440;
const MS_IN_MINUTE = 60_000;
const MS_IN_DAY = 86_400_000;

// ---------- minute <-> string ----------

export const parseHHMM = (hhmm) => {
  if (typeof hhmm !== "string") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 24 || min < 0 || min > 59) return null;
  const total = h * 60 + min;
  return total <= MINUTES_IN_DAY ? total : null;
};

export const formatMinutes = (minutes) => {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > MINUTES_IN_DAY) {
    return null;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

// ---------- day keys ----------

// "YYYY-MM-DD" from any Date, in UTC.
export const toDateKey = (d) => {
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
};

// "YYYY-MM-DD" → Date at 00:00 UTC.
export const fromDateKey = (key) => {
  if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const dt = new Date(`${key}T00:00:00.000Z`);
  if (isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== key) return null;
  return dt;
};

// Day-of-week (0=Sun … 6=Sat) for a calendar date in a given IANA timezone.
export const dayOfWeekFor = (dateKey, timezone = "UTC") => {
  const dt = fromDateKey(dateKey);
  if (!dt) return null;
  const short = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: timezone,
  }).format(dt);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(short);
};

// ---------- calendar helpers ----------

// UNIX ms of local midnight for a given dateKey + timezone.
export const localMidnightMs = (dateKey, timezone = "UTC") => {
  const dt = fromDateKey(dateKey);
  if (!dt) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false,
  }).formatToParts(dt);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const h = Number(get("hour") ?? "0");
  const min = Number(get("minute") ?? "0");
  const s = Number(get("second") ?? "0");
  return dt.getTime() - (h * 60 + min) * 60_000 - s * 1000;
};

// Number of calendar days between two dateKeys.
export const daysBetweenKeys = (aKey, bKey) => {
  const a = fromDateKey(aKey);
  const b = fromDateKey(bKey);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / MS_IN_DAY);
};

// Is startMs within the [now + minNotice, now + maxAdvanceDays] window?
export const isWithinBookingWindow = ({
  startMs,
  nowMs = Date.now(),
  minNoticeMinutes = 0,
  maxAdvanceDays = 365,
}) => {
  if (!Number.isFinite(startMs)) return false;
  const minNoticeMs = minNoticeMinutes * MS_IN_MINUTE;
  if (startMs < nowMs + minNoticeMs) return false;
  if (startMs > nowMs + maxAdvanceDays * MS_IN_DAY) return false;
  return true;
};