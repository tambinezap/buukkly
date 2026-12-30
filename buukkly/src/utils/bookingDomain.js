import {
  formatLocalDateKey,
  getBookingDate,
  parseTimeToMinutes,
} from "./dashboardFormatters";

const MINUTES_PER_DAY = 1440;

export const toId = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return String(val._id ?? val.id ?? "");
};

export const minutesToHHMM = (mins) => {
  if (!Number.isInteger(mins) || mins < 0 || mins > MINUTES_PER_DAY) return "";
  const clamped = mins === MINUTES_PER_DAY ? MINUTES_PER_DAY - 1 : mins;
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
};

export const normalizeAvailability = (raw) => {
  if (!raw) return null;

  const weekly = Array.isArray(raw.weekly)
    ? [...raw.weekly]
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
        .map((day) => ({
          dayOfWeek: day.dayOfWeek,
          isOpen: Boolean(day.isOpen),
          ranges: (day.ranges || []).map((r) => ({
            start: r.start,
            end: r.end,
            startTime: minutesToHHMM(r.start),
            endTime: minutesToHHMM(r.end),
          })),
          breaks: (day.breaks || []).map((b) => ({
            start: b.start,
            end: b.end,
            label: b.label || "",
            startTime: minutesToHHMM(b.start),
            endTime: minutesToHHMM(b.end),
          })),
        }))
    : [];

  return {
    id: toId(raw),
    serviceId: toId(raw.service),
    ownerId: toId(raw.owner),
    timezone: raw.timezone || "Africa/Kigali",
    slotMinutes: raw.slotMinutes ?? 15,
    minNoticeMinutes: raw.minNoticeMinutes ?? 60,
    maxAdvanceDays: raw.maxAdvanceDays ?? 90,
    weekly,
    updatedAt: raw.updatedAt || null,
  };
};

export const normalizeService = (raw, availabilityByServiceId = {}) => {
  const id = toId(raw);
  const media = [...(raw.media || [])].sort(
    (a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)
  );
  const coverMedia = media.find((m) => m.isCover) || media[0] || null;
  const pricing = raw.pricing || {};
  const timing = raw.timing || {};

  return {
    ...raw,
    id,
    _id: id,
    ownerId: toId(raw.owner),
    category: raw.category || null,
    media,
    coverUrl: coverMedia?.thumbnailUrl || coverMedia?.url || "",
    amountMinor: pricing.amount ?? 0,
    currency: (pricing.currency || "RWF").toUpperCase(),
    durationMinutes: timing.durationMinutes ?? 30,
    bufferBeforeMinutes: timing.bufferBeforeMinutes ?? 0,
    bufferAfterMinutes: timing.bufferAfterMinutes ?? 0,
    maxBookingsPerSlot: timing.maxBookingsPerSlot ?? 1,
    availability: availabilityByServiceId[id] || null,
    hasAvailability: Boolean(availabilityByServiceId[id]),
  };
};

export const normalizeBooking = (raw, servicesById = {}) => {
  const serviceId = toId(raw.serviceId ?? raw.service);
  const serviceMeta = servicesById[serviceId] || null;
  const dateKey = raw.dateKey || raw.date || "";
  const startMinute = Number.isInteger(raw.startMinute)
    ? raw.startMinute
    : parseTimeToMinutes(raw.startTime);

  const scheduledDate = getBookingDate(
    { ...raw, dateKey, startMinute },
    new Date(),
    { includeTime: true }
  );

  const amountMinor =
    raw.amountMinor ?? raw.amount ?? serviceMeta?.amountMinor ?? 0;
  const providerPayoutAmount = raw.providerPayoutAmount ?? amountMinor;

  return {
    ...raw,
    id: toId(raw),
    serviceId,
    serviceName: raw.serviceName || serviceMeta?.name || "Service",
    currency: (raw.currency || serviceMeta?.currency || "RWF").toUpperCase(),
    amountMinor,
    providerPayoutAmount,
    dateKey: dateKey || formatLocalDateKey(scheduledDate),
    startMinute,
    scheduledDate,
  };
};