
import WalletTransaction from "../models/WalletTransaction.js";


let Withdrawal = null;
try {
  Withdrawal = (await import("../models/Withdrawal.js")).default;
} catch {
  Withdrawal = null;
}


export const createBookingPayoutTransaction = async ({
  booking,
  description,
}) => {
  if (!booking) return null;

  const providerId = booking.provider || booking.userId;
  const payoutAmount =
    typeof booking.providerPayoutAmount === "number"
      ? booking.providerPayoutAmount
      : 0;

  if (!providerId || payoutAmount <= 0) return null;

  const currency =
    typeof booking.currency === "string" && booking.currency
      ? booking.currency.toLowerCase()
      : "rwf";

  try {
    return await WalletTransaction.create({
      userId: providerId,
      bookingId: booking._id,
      type: "booking_payout",
      amount: payoutAmount, // positive — money in
      currency,
      status: "available",
      description: description || "Booking payout after platform fee",
      externalRef: booking.stripeSessionId || booking.paymentRef || "",
    });
  } catch (error) {
    // ✅ Idempotent — return the existing payout instead of failing
    if (error?.code === 11000) {
      return WalletTransaction.findOne({
        bookingId: booking._id,
        type: "booking_payout",
      });
    }
    throw error;
  }
};

export const reverseBookingPayoutTransaction = async ({
  booking,
  description,
}) => {
  if (!booking) return null;

  const original = await WalletTransaction.findOne({
    bookingId: booking._id,
    type: "booking_payout",
  });
  if (!original) return null;

  // ✅ If a refund already exists for this booking, return it (idempotent)
  const existingRefund = await WalletTransaction.findOne({
    bookingId: booking._id,
    type: "refund",
  });
  if (existingRefund) return existingRefund;

  return WalletTransaction.create({
    userId: original.userId,
    bookingId: booking._id,
    type: "refund",
    amount: -Math.abs(original.amount), // negative — money out
    currency: original.currency,
    status: "settled",
    description: description || "Booking refund clawback",
  });
};


export const getWalletSummary = async (userId, { currency } = {}) => {
  const match = { userId };
  if (currency) match.currency = String(currency).toLowerCase();

  const ledgerRows = await WalletTransaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$type",
        total: { $sum: "$amount" },
      },
    },
  ]);

  const withdrawalRows = Withdrawal
    ? await Withdrawal.aggregate([
        { $match: { userId } },
        { $group: { _id: "$status", total: { $sum: "$amount" } } },
      ])
    : [];

  const byType = {};
  for (const r of ledgerRows) byType[r._id] = r.total || 0;

  const byWithdrawalStatus = {};
  for (const r of withdrawalRows)
    byWithdrawalStatus[r._id] = r.total || 0;

  const earned = byType.booking_payout || 0;                 // +
  const held = Math.abs(byType.withdrawal_hold || 0);        // −
  const paidOut = Math.abs(byType.withdrawal_paid || 0);     // −
  const reversed = byType.withdrawal_reversal || 0;          // +
  const refunded = Math.abs(byType.refund || 0);             // −
  const adjustments = byType.adjustment || 0;                // ±

  // ✅ Held AND paidOut both subtracted — a hold is money the provider
  // can't spend until the withdrawal settles or reverses.
  const available = Math.max(
    0,
    earned + adjustments + reversed - refunded - held - paidOut
  );

  const pendingWithdrawals =
    (byWithdrawalStatus.pending || 0) +
    (byWithdrawalStatus.processing || 0);
  const paidWithdrawals = byWithdrawalStatus.paid || 0;

  return {
    available,                 // provider can withdraw this
    withdrawable: Math.max(0, available - pendingWithdrawals),

    earned,
    held,                      // locked by in-flight withdrawals
    paidOut,                   // already withdrawn (settled)
    reversed,                  // failed withdrawals returned
    refunded,
    adjustments,

    pendingWithdrawals,
    paidWithdrawals,

    currency: currency ? String(currency).toLowerCase() : "rwf",
  };
};

// ---------------------------------------------------------------------------
// Wallet history (paginated, sanitized)
// ---------------------------------------------------------------------------
export const getWalletHistory = async (
  userId,
  { limit = 20, offset = 0, currency } = {}
) => {
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const safeOffset = Math.max(0, Number(offset) || 0);

  const match = { userId };
  if (currency) match.currency = String(currency).toLowerCase();

  const [items, total] = await Promise.all([
    WalletTransaction.find(match)
      .sort({ createdAt: -1 })
      .skip(safeOffset)
      .limit(safeLimit)
      .select(
        "type amount currency status description externalRef balanceAfter bookingId withdrawalId createdAt"
      )
      .lean(),
    WalletTransaction.countDocuments(match),
  ]);

  return {
    items,
    total,
    limit: safeLimit,
    offset: safeOffset,
    hasMore: safeOffset + items.length < total,
  };
};