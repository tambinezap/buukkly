import mongoose from "mongoose";


const MINUTES_IN_DAY = 1440;
const DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6]; // 0=Sun … 6=Sat

// ---------- Shared validators (used by subdoc AND parent) ----------

const isValidMinuteValue = (v) =>
  Number.isInteger(v) && v >= 0 && v <= MINUTES_IN_DAY;

const isValidInterval = (r) =>
  r &&
  isValidMinuteValue(r.start) &&
  isValidMinuteValue(r.end) &&
  r.end > r.start;

const intervalsOverlap = (a, b) => a.start < b.end && b.start < a.end;

const findOverlap = (ranges = []) => {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) {
    if (intervalsOverlap(sorted[i - 1], sorted[i])) {
      return [sorted[i - 1], sorted[i]];
    }
  }
  return null;
};

// =============================================================================
// Subdocument schemas (no pre-hooks — parent validates everything)
// =============================================================================

const timeRangeSchema = new mongoose.Schema(
  {
    start: {
      type: Number,
      required: true,
      validate: {
        validator: isValidMinuteValue,
        message: "start must be an integer minute 0–1440",
      },
    },
    end: {
      type: Number,
      required: true,
      validate: {
        validator: isValidMinuteValue,
        message: "end must be an integer minute 0–1440",
      },
    },
  },
  { _id: false }
);

const breakRangeSchema = new mongoose.Schema(
  {
    start: {
      type: Number,
      required: true,
      validate: {
        validator: isValidMinuteValue,
        message: "break.start must be an integer minute 0–1440",
      },
    },
    end: {
      type: Number,
      required: true,
      validate: {
        validator: isValidMinuteValue,
        message: "break.end must be an integer minute 0–1440",
      },
    },
    label: {
      type: String,
      default: "",
      trim: true,
      maxlength: [60, "Break label must be ≤ 60 chars"],
    },
  },
  { _id: false }
);

const dayScheduleSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      enum: DAYS_OF_WEEK,
    },
    isOpen: { type: Boolean, default: false },
    ranges: { type: [timeRangeSchema], default: [] },
    breaks: { type: [breakRangeSchema], default: [] },
  },
  { _id: false }
);

// =============================================================================
// 1) ServiceAvailability — weekly schedule (ONE doc per service)
// =============================================================================

const serviceAvailabilitySchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required"],
      unique: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    timezone: {
      type: String,
      required: true,
      default: "Africa/Kigali",
      trim: true,
      maxlength: [64, "Timezone must be ≤ 64 chars"],
    },
    weekly: {
      type: [dayScheduleSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 7,
        message: "weekly must contain exactly 7 day entries",
      },
    },
    slotMinutes: {
      type: Number,
      default: 15,
      enum: {
        values: [5, 10, 15, 20, 30, 45, 60],
        message: "slotMinutes must be one of 5, 10, 15, 20, 30, 45, 60",
      },
    },
    minNoticeMinutes: {
      type: Number,
      default: 60,
      min: [0, "minNoticeMinutes cannot be negative"],
    },
    maxAdvanceDays: {
      type: Number,
      default: 90,
      min: [1, "maxAdvanceDays must be ≥ 1"],
      max: [365, "maxAdvanceDays must be ≤ 365"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

serviceAvailabilitySchema.index({ owner: 1, service: 1 });

// ---------- Single pre-validate hook: validates the ENTIRE weekly array ----------
serviceAvailabilitySchema.pre("validate", function () {
  if (!Array.isArray(this.weekly)) return;

  // 1) Every dayOfWeek appears exactly once
  const seen = new Set();
  for (const day of this.weekly) {
    if (!DAYS_OF_WEEK.includes(day?.dayOfWeek)) {
      this.invalidate("weekly", `Invalid dayOfWeek: ${day?.dayOfWeek}`);
      return;
    }
    if (seen.has(day.dayOfWeek)) {
      this.invalidate("weekly", `Duplicate dayOfWeek: ${day.dayOfWeek}`);
      return;
    }
    seen.add(day.dayOfWeek);
  }

  // 2) Closed days must not declare ranges (sanity)
  //    Open days: ranges valid + non-overlapping, breaks inside a range.
  for (const day of this.weekly) {
    const ranges = day.ranges || [];
    const breaks = day.breaks || [];

    for (const r of ranges) {
      if (!isValidInterval(r)) {
        this.invalidate(
          "weekly",
          `Invalid range on day ${day.dayOfWeek}: [${r.start}-${r.end}]`
        );
        return;
      }
    }
    for (const b of breaks) {
      if (!isValidInterval(b)) {
        this.invalidate(
          "weekly",
          `Invalid break on day ${day.dayOfWeek}: [${b.start}-${b.end}]`
        );
        return;
      }
    }

    if (!day.isOpen) continue;

    if (ranges.length === 0) {
      this.invalidate(
        "weekly",
        `Day ${day.dayOfWeek} is open but has no ranges`
      );
      return;
    }

    const overlap = findOverlap(ranges);
    if (overlap) {
      this.invalidate(
        "weekly",
        `Overlapping ranges on day ${day.dayOfWeek}: ` +
          `[${overlap[0].start}-${overlap[0].end}] and ` +
          `[${overlap[1].start}-${overlap[1].end}]`
      );
      return;
    }

    for (const b of breaks) {
      const inside = ranges.some(
        (r) => b.start >= r.start && b.end <= r.end
      );
      if (!inside) {
        this.invalidate(
          "weekly",
          `Break [${b.start}-${b.end}] on day ${day.dayOfWeek} ` +
            `does not fall inside any range`
        );
        return;
      }
    }
  }
});

export const ServiceAvailability =
  mongoose.models.ServiceAvailability ||
  mongoose.model("ServiceAvailability", serviceAvailabilitySchema);

// =============================================================================
// 2) ServiceAvailabilityOverride — per-date exception (ONE doc per service+date)
// =============================================================================

const overrideDateSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Stored at 00:00 UTC of the calendar day (e.g. 2025-12-25T00:00:00Z).
    date: {
      type: Date,
      required: [true, "Date is required"],
      index: true,
    },
    isClosed: { type: Boolean, default: false },
    ranges: { type: [timeRangeSchema], default: [] },
    breaks: { type: [breakRangeSchema], default: [] },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Note must be ≤ 200 chars"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

overrideDateSchema.index({ service: 1, date: 1 }, { unique: true });
overrideDateSchema.index({ owner: 1, date: 1 });

// ---------- Single pre-validate hook for the override ----------
overrideDateSchema.pre("validate", function () {
  const ranges = this.ranges || [];
  const breaks = this.breaks || [];

  for (const r of ranges) {
    if (!isValidInterval(r)) {
      this.invalidate("ranges", `Invalid range: [${r.start}-${r.end}]`);
      return;
    }
  }
  for (const b of breaks) {
    if (!isValidInterval(b)) {
      this.invalidate("breaks", `Invalid break: [${b.start}-${b.end}]`);
      return;
    }
  }

  if (this.isClosed) return; // closed days don't need ranges

  if (ranges.length === 0) {
    this.invalidate("ranges", "ranges are required when isClosed is false");
    return;
  }

  const overlap = findOverlap(ranges);
  if (overlap) {
    this.invalidate(
      "ranges",
      `Overlapping ranges: [${overlap[0].start}-${overlap[0].end}] and ` +
        `[${overlap[1].start}-${overlap[1].end}]`
    );
    return;
  }

  for (const b of breaks) {
    const inside = ranges.some((r) => b.start >= r.start && b.end <= r.end);
    if (!inside) {
      this.invalidate(
        "breaks",
        `Break [${b.start}-${b.end}] does not fall inside any range`
      );
      return;
    }
  }
});

export const ServiceAvailabilityOverride =
  mongoose.models.ServiceAvailabilityOverride ||
  mongoose.model("ServiceAvailabilityOverride", overrideDateSchema);

// =============================================================================
// Utility: build a default weekly schedule (Mon–Fri 09:00–17:00, Sat 10:00–14:00)
// =============================================================================

export const buildDefaultWeekly = () => {
  const closed = { isOpen: false, ranges: [], breaks: [] };
  const weekday = {
    isOpen: true,
    ranges: [{ start: 9 * 60, end: 17 * 60 }],
    breaks: [{ start: 12 * 60, end: 13 * 60, label: "Lunch" }],
  };
  const saturday = {
    isOpen: true,
    ranges: [{ start: 10 * 60, end: 14 * 60 }],
    breaks: [],
  };

  return [
    { dayOfWeek: 0, ...closed },   // Sun
    { dayOfWeek: 1, ...weekday },  // Mon
    { dayOfWeek: 2, ...weekday },  // Tue
    { dayOfWeek: 3, ...weekday },  // Wed
    { dayOfWeek: 4, ...weekday },  // Thu
    { dayOfWeek: 5, ...weekday },  // Fri
    { dayOfWeek: 6, ...saturday }, // Sat
  ];
};