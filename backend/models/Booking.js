import mongoose from "mongoose";



const BOOKING_STATUSES = [
  "pending",
  "pending_payment",
  "confirmed",
  "completed",
  "cancelled",
  "payment_failed",
  "no_show",
];

// Statuses that "occupy" a time slot. The partial unique index uses this list.
const ACTIVE_STATUSES = ["pending", "pending_payment", "confirmed", "completed"];

const bookingSchema = new mongoose.Schema(
  {
    // ---- Relationships (both naming conventions kept) ----------------------
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    userId: {
      // your original name for "the provider being booked"
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    availability: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceAvailability",
      default: null,
    },

    // ---- Schedule ----------------------------------------------------------
    // Both date and dateKey are present. The hook copies one into the other.
    date: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"],
      index: true,
    },
    dateKey: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, "dateKey must be YYYY-MM-DD"],
      index: true,
    },

    startTime: { type: String },   // "10:00"
    endTime: { type: String },     // "10:45"

    startMinute: {
      type: Number,
      min: 0,
      max: 1439,
      validate: {
        validator: (v) => v === undefined || Number.isInteger(v),
        message: "startMinute must be an integer",
      },
    },
    endMinute: {
      type: Number,
      min: 1,
      max: 1440,
      validate: {
        validator: (v) => v === undefined || Number.isInteger(v),
        message: "endMinute must be an integer",
      },
    },

    timezone: { type: String, default: "Africa/Kigali" },

    // ---- Customer ----------------------------------------------------------
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
      maxlength: 120,
    },
    customerEmail: {
      type: String,
      required: [true, "Customer email is required"],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"],
      index: true,
    },
    customerPhone: { type: String, default: "", trim: true, maxlength: 40 },
    customerAvatar: { type: String, default: "A1.png" },

    // ---- Snapshot of service at booking time -------------------------------
    serviceName: { type: String, default: "" },
    durationMinutes: {
      type: Number,
      min: 1,
      validate: {
        validator: (v) => v === undefined || Number.isInteger(v),
        message: "durationMinutes must be an integer",
      },
    },

    amountMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: (v) => v === undefined || Number.isInteger(v),
        message: "amountMinor must be an integer",
      },
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: (v) => v === undefined || Number.isInteger(v),
        message: "amount must be an integer",
      },
    },
    platformFeeAmount: { type: Number, default: 0, min: 0 },
    providerPayoutAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "rwf", lowercase: true },

    // ---- Stripe / payments -------------------------------------------------
    stripeSessionId: { type: String, default: "", index: true },
    paymentRef: { type: String, default: "" },
    paymentStatus: {
      type: String,
      enum: ["not_required", "pending", "paid", "failed", "refunded"],
      default: "not_required",
    },
    payoutStatus: {
      type: String,
      enum: ["not_required", "pending", "available", "withdrawn"],
      default: "not_required",
    },

    // ---- Status ------------------------------------------------------------
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "confirmed",
      index: true,
    },
    statusHistory: [
      {
        from: { type: String, default: null },
        to: { type: String, required: true },
        at: { type: Date, default: Date.now },
        by: {
          type: String,
          enum: ["customer", "provider", "system", "stripe"],
          default: "system",
        },
        reason: { type: String, default: "" },
      },
    ],

    // ---- Calendar + notifications -----------------------------------------
    googleEventId: { type: String, default: "" },
    customerCalendarUrl: { type: String, default: "" },
    providerCalendarUrl: { type: String, default: "" },
    notificationsSent: {
      created: { type: Boolean, default: false },
      rescheduled: { type: Boolean, default: false },
      cancelled: { type: Boolean, default: false },
    },
    reminderSent: { type: Boolean, default: false },

    // ---- Reschedule --------------------------------------------------------
    isRescheduled: { type: Boolean, default: false },
    rescheduleCount: { type: Number, default: 0 },

    // ---- Cancellation ------------------------------------------------------
    cancelledAt: { type: Date, default: null },
    cancelledBy: {
      type: String,
      enum: [null, "customer", "provider", "system"],
      default: null,
    },
    cancellationReason: { type: String, default: "", maxlength: 500 },

    // ---- Customer input ----------------------------------------------------
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

// ---- 🔒 Double-booking guarantee ------------------------------------------
bookingSchema.index(
  { service: 1, dateKey: 1, startMinute: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_STATUSES } },
    name: "uniq_active_booking_per_slot",
  }
);

// ---- Query indexes ---------------------------------------------------------
bookingSchema.index({ provider: 1, dateKey: 1, startMinute: 1 });
bookingSchema.index({ userId: 1, dateKey: 1, startMinute: 1 });
bookingSchema.index({ customerEmail: 1, dateKey: -1 });
bookingSchema.index({ status: 1, dateKey: 1 });

// ---- Pre-validate: sync aliases + sanity check ----------------------------
bookingSchema.pre("validate", function () {
  // service ↔ serviceId
  if (!this.service && this.serviceId) this.service = this.serviceId;
  if (!this.serviceId && this.service) this.serviceId = this.service;

  // provider ↔ userId
  if (!this.provider && this.userId) this.provider = this.userId;
  if (!this.userId && this.provider) this.userId = this.provider;

  // date ↔ dateKey
  if (!this.date && this.dateKey) this.date = this.dateKey;
  if (!this.dateKey && this.date) this.dateKey = this.date;

  // amount ↔ amountMinor
  if (
    (this.amountMinor === undefined || this.amountMinor === 0) &&
    this.amount
  ) {
    this.amountMinor = this.amount;
  }
  if (
    (this.amount === undefined || this.amount === 0) &&
    this.amountMinor
  ) {
    this.amount = this.amountMinor;
  }

  // startTime "HH:MM" ↔ startMinute
  if (this.startTime && Number.isInteger(this.startMinute) === false) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(this.startTime);
    if (m) this.startMinute = Number(m[1]) * 60 + Number(m[2]);
  }
  if (this.endTime && Number.isInteger(this.endMinute) === false) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(this.endTime);
    if (m) this.endMinute = Number(m[1]) * 60 + Number(m[2]);
  }

  // end > start (only if both present)
  if (
    Number.isInteger(this.startMinute) &&
    Number.isInteger(this.endMinute) &&
    this.endMinute <= this.startMinute
  ) {
    this.invalidate("endMinute", "endMinute must be greater than startMinute");
  }

  // Required checks (replacing the earlier `required: true` on the aliased pairs)
  if (!this.service) this.invalidate("service", "service is required");
  if (!this.provider) this.invalidate("provider", "provider is required");
  if (!this.dateKey) this.invalidate("dateKey", "dateKey is required");
  if (!this.startTime || !this.endTime) {
    this.invalidate("startTime", "startTime and endTime are required");
  }
  if (!Number.isInteger(this.startMinute) || !Number.isInteger(this.endMinute)) {
    this.invalidate("startMinute", "startMinute and endMinute must be integers");
  }
});

// ---- Pre-save: derive display strings + statusHistory ---------------------
bookingSchema.pre("save", function () {
  // Derive display strings from integers when missing
  if (!this.startTime && Number.isInteger(this.startMinute)) {
    const s = this.startMinute;
    this.startTime = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
      s % 60
    ).padStart(2, "0")}`;
  }
  if (!this.endTime && Number.isInteger(this.endMinute)) {
    const e = this.endMinute;
    this.endTime = `${String(Math.floor(e / 60)).padStart(2, "0")}:${String(
      e % 60
    ).padStart(2, "0")}`;
  }

  // Initial status history
  if (this.isNew && !this.statusHistory?.length) {
    this.statusHistory = [
      { from: null, to: this.status || "confirmed", by: "system" },
    ];
  }
});

export const Booking =
  mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

export const BOOKING_ACTIVE_STATUSES = ACTIVE_STATUSES;
export default Booking;