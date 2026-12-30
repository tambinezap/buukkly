
import mongoose from "mongoose";

const WALLET_TYPES = [
  "booking_payout",     // credit: earnings from a completed booking
  "withdrawal_hold",    // debit:  funds locked while withdrawal is processing
  "withdrawal_paid",    // debit:  withdrawal confirmed by the payout provider
  "withdrawal_reversal",// credit: withdrawal failed — funds returned to wallet
  "refund",             // debit:  customer got a refund, claw back from wallet
  "adjustment",         // credit or debit: manual correction
];

const WALLET_STATUSES = [
  "pending",    // created, not yet effective
  "available",  // money is in the wallet
  "held",       // locked by a pending withdrawal
  "settled",    // withdrawn and confirmed
  "reversed",   // cancelled / reverted
  "failed",     // related operation failed
];

const walletTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      index: true,
      default: null,
    },
    withdrawalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Withdrawal",
      index: true,
      default: null,
    },

    type: {
      type: String,
      enum: WALLET_TYPES,
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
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
      enum: WALLET_STATUSES,
      default: "available",
      index: true,
    },

    balanceAfter: {
      type: Number,
      default: null,
      validate: {
        validator: (v) => v === null || Number.isInteger(v),
        message: "balanceAfter must be an integer or null",
      },
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },

    externalRef: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

// ---- Query indexes ---------------------------------------------------------
walletTransactionSchema.index({ userId: 1, createdAt: -1 });
walletTransactionSchema.index({ userId: 1, status: 1 });

// ---- Performance indexes for admin aggregates ----------------------------
walletTransactionSchema.index({ currency: 1, type: 1 });
walletTransactionSchema.index({ type: 1, status: 1 });

// ---- Idempotency indexes --------------------------------------------------
walletTransactionSchema.index(
  { bookingId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      bookingId: { $type: "objectId" },
      type: "booking_payout",
    },
    name: "uniq_booking_payout_per_booking",
  }
);

walletTransactionSchema.index(
  { withdrawalId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      withdrawalId: { $type: "objectId" },
      type: { $in: ["withdrawal_hold", "withdrawal_paid"] },
    },
    name: "uniq_withdrawal_txns",
  }
);

walletTransactionSchema.pre("validate", function () {
  if (!Number.isInteger(this.amount)) return;

  const mustBePositive = ["booking_payout", "withdrawal_reversal", "adjustment"];
  const mustBeNegative = ["withdrawal_hold", "withdrawal_paid", "refund"];

  if (mustBePositive.includes(this.type) && this.amount < 0) {
    this.invalidate("amount", `${this.type} must have a positive amount`);
  }
  if (mustBeNegative.includes(this.type) && this.amount > 0) {
    this.invalidate("amount", `${this.type} must have a negative amount`);
  }
});

const WalletTransaction =
  mongoose.models.WalletTransaction ||
  mongoose.model("WalletTransaction", walletTransactionSchema);

export default WalletTransaction;
export { WALLET_TYPES, WALLET_STATUSES };