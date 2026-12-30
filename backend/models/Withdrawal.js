
import mongoose from "mongoose";

const WITHDRAWAL_STATUSES = [
  "pending",
  "processing",
  "paid",
  "failed",
  "cancelled",
];

const WITHDRAWAL_METHODS = [
  "bank_transfer",
  "mobile_money",
  "stripe",
  "paypal",
  "other",
];

const TERMINAL_STATUSES = ["paid", "failed", "cancelled"];

// Shared subdocument schema used by BOTH `destination` and `payoutSnapshot`.
// Both fields are kept for compatibility — a pre-validate hook keeps them in
// sync so callers can write to either field and downstream readers see it.
const payoutInfoSchema = new mongoose.Schema(
  {
    accountHolderName: { type: String, default: "", trim: true },
    bankName: { type: String, default: "", trim: true },
    accountNumber: { type: String, default: "", trim: true },
    accountLast4: { type: String, default: "", trim: true },
    ifsc: { type: String, default: "", trim: true },
    upiId: { type: String, default: "", trim: true },
    mobileNumber: { type: String, default: "", trim: true },
    currency: { type: String, default: "", lowercase: true, trim: true },
    extra: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const withdrawalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: [true, "amount is required"],
      min: [1, "amount must be at least 1 minor unit"],
      validate: {
        validator: (v) => Number.isInteger(v),
        message: "amount must be an integer (minor units)",
      },
    },
    currency: {
      type: String,
      default: "rwf",
      lowercase: true,
      trim: true,
      match: [/^[a-z]{3}$/, "currency must be a 3-letter ISO code"],
    },

    status: {
      type: String,
      enum: WITHDRAWAL_STATUSES,
      default: "pending",
      index: true,
    },

    method: {
      type: String,
      enum: WITHDRAWAL_METHODS,
      default: "bank_transfer",
    },

    // ✅ Kept from your version
    destination: {
      type: payoutInfoSchema,
      default: () => ({}),
    },

    // ✅ Added — alias for the newer controller
    payoutSnapshot: {
      type: payoutInfoSchema,
      default: () => ({}),
    },

    // When the snapshot was taken
    payoutSnapshotAt: { type: Date, default: null },

    providerRef: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },

    failureReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    requestedAt: { type: Date, default: Date.now },
    processedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    failedAt: { type: Date, default: null },

    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

// ---- Query indexes ---------------------------------------------------------
withdrawalSchema.index({ userId: 1, status: 1, createdAt: -1 });
withdrawalSchema.index({ userId: 1, createdAt: -1 });
withdrawalSchema.index({ status: 1, requestedAt: 1 });

// ---- Performance index for admin aggregates ------------------------------
withdrawalSchema.index({ currency: 1, status: 1, createdAt: -1 });

// ---- Idempotency: providerRef must be unique when present ------------------
withdrawalSchema.index(
  { providerRef: 1 },
  {
    unique: true,
    partialFilterExpression: { providerRef: { type: "string", $ne: "" } },
    name: "uniq_withdrawal_provider_ref",
  }
);

// ---- Pre-validate: sync destination ↔ payoutSnapshot + status consistency
withdrawalSchema.pre("validate", function () {
  const destHasData =
    this.destination &&
    Object.values(this.destination.toObject?.() || this.destination).some(
      (v) => v && v !== ""
    );
  const snapHasData =
    this.payoutSnapshot &&
    Object.values(this.payoutSnapshot.toObject?.() || this.payoutSnapshot).some(
      (v) => v && v !== ""
    );

  // ✅ If caller wrote only `payoutSnapshot`, copy it to `destination`
  if (snapHasData && !destHasData) {
    this.destination = { ...this.payoutSnapshot.toObject?.() || this.payoutSnapshot };
  }

  // ✅ If caller wrote only `destination`, copy it to `payoutSnapshot`
  if (destHasData && !snapHasData) {
    this.payoutSnapshot = { ...this.destination.toObject?.() || this.destination };
  }

  // ✅ Ensure at least one is populated
  if (!destHasData && !snapHasData) {
    // Fall back to a default empty object — leave validation to the controller
    this.destination = this.destination || {};
    this.payoutSnapshot = this.payoutSnapshot || {};
  }

  // Auto timestamp
  if (!this.payoutSnapshotAt) this.payoutSnapshotAt = new Date();

  // paid must have paidAt
  if (this.status === "paid" && !this.paidAt) this.paidAt = new Date();

  // failed must have failedAt
  if (this.status === "failed" && !this.failedAt) this.failedAt = new Date();
});

// ---- Pre-save: auto-set timestamps on transitions ------------------------
withdrawalSchema.pre("save", function () {
  if (this.isNew) {
    if (!this.requestedAt) this.requestedAt = new Date();
    return;
  }
  if (this.isModified("status")) {
    if (this.status === "processing" && !this.processedAt)
      this.processedAt = new Date();
    if (this.status === "paid" && !this.paidAt) this.paidAt = new Date();
    if (this.status === "failed" && !this.failedAt) this.failedAt = new Date();
  }
});

// ---- Enforce allowed transitions -----------------------------------------
const TRANSITIONS = {
  pending: ["processing", "paid", "failed", "cancelled"],
  processing: ["paid", "failed"],
  paid: [],
  failed: [],
  cancelled: [],
};

withdrawalSchema.methods.canTransitionTo = function (nextStatus) {
  const allowed = TRANSITIONS[this.status] || [];
  return allowed.includes(nextStatus);
};

// ---- Destination complete? (works for both field names) ------------------
const checkComplete = (method, d) => {
  if (!d) return false;
  if (method === "bank_transfer") {
    return Boolean(d.accountHolderName && d.accountNumber);
  }
  if (method === "mobile_money") {
    return Boolean(d.mobileNumber);
  }
  if (method === "stripe" || method === "paypal") {
    return Boolean(d.accountHolderName);
  }
  return true;
};

withdrawalSchema.methods.destinationComplete = function () {
  return checkComplete(
    this.method,
    (this.destination?.toObject?.() || this.destination) ||
      (this.payoutSnapshot?.toObject?.() || this.payoutSnapshot)
  );
};

withdrawalSchema.methods.payoutSnapshotComplete = function () {
  return checkComplete(
    this.method,
    (this.payoutSnapshot?.toObject?.() || this.payoutSnapshot) ||
      (this.destination?.toObject?.() || this.destination)
  );
};

// ---- Statics -------------------------------------------------------------
withdrawalSchema.statics.STATUSES = WITHDRAWAL_STATUSES;
withdrawalSchema.statics.METHODS = WITHDRAWAL_METHODS;
withdrawalSchema.statics.TERMINAL_STATUSES = TERMINAL_STATUSES;
withdrawalSchema.statics.TRANSITIONS = TRANSITIONS;

const Withdrawal =
  mongoose.models.Withdrawal ||
  mongoose.model("Withdrawal", withdrawalSchema);

export default Withdrawal;
export { WITHDRAWAL_STATUSES, WITHDRAWAL_METHODS, TERMINAL_STATUSES };