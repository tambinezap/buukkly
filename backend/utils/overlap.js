
import { formatMinutes } from "./time.js";

export const overlaps = (a, b) =>
  Number.isInteger(a?.start) &&
  Number.isInteger(a?.end) &&
  Number.isInteger(b?.start) &&
  Number.isInteger(b?.end) &&
  a.start < b.end &&
  b.start < a.end;

export const overlapsAny = (interval, list = []) =>
  list.some((other) => overlaps(interval, other));

// Intersection of two intervals, or null.
export const intersectIntervals = (a, b) => {
  if (!overlaps(a, b)) return null;
  return { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
};

export const mergeIntervals = (list = []) => {
  const valid = list
    .filter((i) => Number.isInteger(i?.start) && Number.isInteger(i?.end))
    .filter((i) => i.end > i.start)
    .sort((a, b) => a.start - b.start);

  const out = [];
  for (const cur of valid) {
    const last = out[out.length - 1];
    if (!last || cur.start > last.end) out.push({ ...cur });
    else last.end = Math.max(last.end, cur.end);
  }
  return out;
};

// Return parts of `range` not covered by any interval in `blocks`.
export const subtractIntervals = (range, blocks = []) => {
  if (!Number.isInteger(range?.start) || !Number.isInteger(range?.end)) {
    return [];
  }
  const mergedBlocks = mergeIntervals(
    blocks.filter((b) => overlaps(range, b))
  );
  const out = [];
  let cursor = range.start;
  for (const b of mergedBlocks) {
    if (b.start > cursor) out.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < range.end) out.push({ start: cursor, end: range.end });
  return out;
};

export const applyBuffers = (interval, beforeMinutes = 0, afterMinutes = 0) => {
  if (!Number.isInteger(interval?.start) || !Number.isInteger(interval?.end)) {
    return null;
  }
  const b = Number.isInteger(beforeMinutes) ? beforeMinutes : 0;
  const a = Number.isInteger(afterMinutes) ? afterMinutes : 0;
  return {
    start: Math.max(0, interval.start - b),
    end: Math.min(1440, interval.end + a),
  };
};


export const buildSlots = ({
  ranges = [],
  breaks = [],
  durationMinutes,
  slotMinutes = 15,
  booked = [],
}) => {
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) return [];
  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) return [];

  const blocked = mergeIntervals([...breaks, ...booked]);
  const free = ranges.flatMap((r) => subtractIntervals(r, blocked));

  const slots = [];
  for (const range of free) {
    for (
      let start = range.start;
      start + durationMinutes <= range.end;
      start += slotMinutes
    ) {
      const interval = { start, end: start + durationMinutes };
      if (!overlapsAny(interval, booked)) {
        slots.push({
          start: interval.start,
          end: interval.end,
          startTime: formatMinutes(interval.start),
          endTime: formatMinutes(interval.end),
        });
      }
    }
  }
  return slots.sort((a, b) => a.start - b.start);
};

export const canBook = (candidate, existing = []) =>
  !overlapsAny(candidate, existing);