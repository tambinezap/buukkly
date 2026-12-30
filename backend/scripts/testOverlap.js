import { overlaps, buildSlots, applyBuffers } from "../utils/overlap.js";

// 1) Two existing bookings
const existing = [
  { start: 600, end: 645 }, // 10:00–10:45
  { start: 720, end: 765 }, // 12:00–12:45
];

// 2) Mon–Fri 09:00–17:00, lunch 12:00–13:00
const ranges = [{ start: 540, end: 1020 }];
const breaks = [{ start: 720, end: 780 }];

// 3) 45-min service, 15-min step, 5/10 buffers
const padded = existing.map((b) => applyBuffers(b, 5, 10));

const slots = buildSlots({
  ranges,
  breaks,
  durationMinutes: 45,
  slotMinutes: 15,
  booked: padded,
});

// 4) Prove no double-booking
for (const s of slots) {
  if (overlaps({ start: s.start, end: s.end }, existing[0]) ||
      overlaps({ start: s.start, end: s.end }, existing[1])) {
    throw new Error(`DOUBLE-BOOKED at ${s.startTime}`);
  }
}

console.log(`✅ ${slots.length} free slots, no overlaps`);
console.log("First 5:", slots.slice(0, 5));