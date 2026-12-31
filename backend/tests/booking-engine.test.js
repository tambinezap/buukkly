import test from "node:test";
import assert from "node:assert/strict";
import { fromDateKey, isWithinBookingWindow } from "../utils/time.js";
import { applyBuffers, buildSlots, overlaps, overlapsAny } from "../utils/overlap.js";

test("fromDateKey accepts real dates and rejects impossible dates", () => {
  assert.equal(fromDateKey("2026-12-31")?.toISOString(), "2026-12-31T00:00:00.000Z");
  assert.equal(fromDateKey("2026-02-31"), null);
  assert.equal(fromDateKey("2026-13-01"), null);
  assert.equal(fromDateKey("not-a-date"), null);
});

test("slot generation respects working ranges and breaks", () => {
  const slots = buildSlots({
    ranges: [{ start: 9 * 60, end: 12 * 60 }, { start: 13 * 60, end: 17 * 60 }],
    breaks: [],
    durationMinutes: 60,
    slotMinutes: 60,
  });
  assert.deepEqual(slots.map((slot) => slot.startTime), [
    "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00",
  ]);
});

test("overlap checks treat touching appointments as non-overlapping", () => {
  assert.equal(overlaps({ start: 540, end: 600 }, { start: 600, end: 660 }), false);
  assert.equal(overlapsAny({ start: 590, end: 610 }, [{ start: 600, end: 660 }]), true);
});

test("buffers block the surrounding time", () => {
  const blocked = applyBuffers({ start: 600, end: 660 }, 15, 20);
  assert.deepEqual(blocked, { start: 585, end: 680 });
  assert.equal(overlapsAny({ start: 670, end: 700 }, [blocked]), true);
});

test("booking window rejects times inside minimum notice and beyond advance limit", () => {
  const now = 1_800_000_000_000;
  assert.equal(isWithinBookingWindow({ startMs: now + 30_000, nowMs: now, minNoticeMinutes: 5, maxAdvanceDays: 30 }), false);
  assert.equal(isWithinBookingWindow({ startMs: now + 31 * 86_400_000, nowMs: now, minNoticeMinutes: 0, maxAdvanceDays: 30 }), false);
  assert.equal(isWithinBookingWindow({ startMs: now + 60 * 60_000, nowMs: now, minNoticeMinutes: 30, maxAdvanceDays: 30 }), true);
});
