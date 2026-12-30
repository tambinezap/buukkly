
import { formatMinutes } from "./time.js";
import {
  mergeIntervals,
  subtractIntervals,
  overlapsAny,
} from "./overlap.js";

export const generateSlots = ({
  windows = [],
  breaks = [],
  booked = [],
  duration,
  step = 15,
}) => {
  if (!Number.isInteger(duration) || duration <= 0) return [];
  if (!Number.isInteger(step) || step <= 0) return [];

  const blocked = mergeIntervals([...breaks, ...booked]);
  const free = windows.flatMap((w) => subtractIntervals(w, blocked));

  const slots = [];
  for (const range of free) {
    for (let start = range.start; start + duration <= range.end; start += step) {
      const candidate = { start, end: start + duration };
      if (overlapsAny(candidate, booked)) continue;
      slots.push({
        start: candidate.start,
        end: candidate.end,
        startTime: formatMinutes(candidate.start),
        endTime: formatMinutes(candidate.end),
      });
    }
  }
  return slots.sort((a, b) => a.start - b.start);
};