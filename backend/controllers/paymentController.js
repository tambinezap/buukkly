import mongoose from "mongoose";
import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";
import Withdrawal from "../models/Withdrawal.js";
import { getWalletSummary } from "../utils/wallet.js";

const IS_PROD = process.env.NODE_ENV === "production";
const safeErr = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");
const getUserId = (req) => req.user?.id || req.user?.userId;

const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

// Minimum withdrawal per currency, in minor units. Env overridable.
const DEFAULT_MIN_WITHDRAWAL = { rwf: 1000, kes: 100, ugx: 5000, inr: 10000 };
const getMinWithdrawal = (currency = "rwf") =>
  Number(process.env[`MIN_WITHDRAWAL_${String(currency).toUpperCase()}`]) ||
  DEFAULT_MIN_WITHDRAWAL[String(currency).toLowerCase()] ||
  100;

const maskAccountNumber = (accountNumber = "") => {
  const digits = String(accountNumber).replace(/\D/g, "");
  return digits.slice(-4);
};

// Picks the correct method based on which payout fields are present.
const inferMethod = (payoutDetails = {}) => {
  if (payoutDetails.upiId) return "bank_transfer"; // UPI is bank-side; use bank_transfer
  if (payoutDetails.accountNumber) return "bank_transfer";
  if (payoutDetails.mobileNumber) return "mobile_money";
  return "other";
};

// ===========================================================================
// GET /api/payments/overview
// ===========================================================================
export const getPaymentOverview = async (req, res) => {
  try {
    const rawId = getUserId(req);
    if (!rawId) return res.status(401).json({ message: "Not authorized" });
    const userId = toObjectId(rawId);

    const [user, summary, transactions, withdrawals] = await Promise.all([
      User.findById(userId).select("payoutDetails"),
      getWalletSummary(userId),
      WalletTransaction.find({ userId })
        .sort({ createdAt: -1 })
        .limit(15)
        .select(
          "type amount currency status description externalRef createdAt bookingId withdrawalId"
        )
        .lean(),
      Withdrawal.find({ userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .select(
          "amount currency status method payoutSnapshot payoutSnapshotAt providerRef failureReason requestedAt paidAt createdAt"
        )
        .lean(),
    ]);

    return res.json({
      payoutDetails: user?.payoutDetails || {},
      wallet: summary,
      transactions,
      withdrawals,
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// PUT /api/payments/payout-details
// ===========================================================================
export const updatePayoutDetails = async (req, res) => {
  try {
    const rawId = getUserId(req);
    if (!rawId) return res.status(401).json({ message: "Not authorized" });

    const {
      accountHolderName,
      bankName,
      accountNumber,
      ifsc,
      upiId,
      mobileNumber,
    } = req.body || {};

    if (!accountHolderName || typeof accountHolderName !== "string") {
      return res
        .status(400)
        .json({ message: "accountHolderName is required" });
    }

    // Need at least one destination
    const hasDestination =
      (typeof accountNumber === "string" && accountNumber.trim()) ||
      (typeof upiId === "string" && upiId.trim()) ||
      (typeof mobileNumber === "string" && mobileNumber.trim());

    if (!hasDestination) {
      return res.status(400).json({
        message:
          "Provide at least one destination: accountNumber, upiId, or mobileNumber",
      });
    }

    const payoutDetails = {
      accountHolderName: accountHolderName.trim(),
      bankName: (bankName || "").trim(),
      accountLast4: accountNumber ? maskAccountNumber(accountNumber) : "",
      ifsc: (ifsc || "").trim().toUpperCase(),
      upiId: (upiId || "").trim(),
      mobileNumber: (mobileNumber || "").trim(),
      isComplete: Boolean(
        accountHolderName.trim() &&
          (accountNumber?.trim() || upiId?.trim() || mobileNumber?.trim())
      ),
      updatedAt: new Date(),
    };

    const user = await User.findByIdAndUpdate(
      rawId,
      { payoutDetails },
      { new: true, runValidators: true }
    ).select("payoutDetails");

    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json({
      message: "Payout details saved",
      payoutDetails: user.payoutDetails,
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// POST /api/payments/withdrawals
// Body: { amount (minor units), currency?, accountNumber?, upiId?, mobileNumber?, method? }
//
// The customer MAY pass the raw account number in the request if they don't
// want it stored on User — the controller uses it ONLY for the snapshot.
// ===========================================================================
export const requestWithdrawal = async (req, res) => {
  try {
    const rawId = getUserId(req);
    if (!rawId) return res.status(401).json({ message: "Not authorized" });

    const userId = toObjectId(rawId);
    const amount = Math.round(Number(req.body?.amount || 0));
    const currency = String(req.body?.currency || "rwf").toLowerCase();

    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: "amount must be a positive integer" });
    }

    const minAmount = getMinWithdrawal(currency);
    if (amount < minAmount) {
      return res.status(400).json({
        message: `Minimum withdrawal is ${minAmount} minor units of ${currency.toUpperCase()}`,
      });
    }

    const user = await User.findById(userId).select("payoutDetails");
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.payoutDetails?.isComplete) {
      return res
        .status(400)
        .json({ message: "Add payout details before requesting a withdrawal" });
    }

    // ---- Currency-scoped wallet check ----
    const summary = await getWalletSummary(userId, { currency });

    // Guard against concurrent withdrawals — don't allow the sum of pending
    // withdrawals to exceed available balance
    if (amount > summary.available) {
      return res
        .status(400)
        .json({ message: "Withdrawal amount exceeds available balance" });
    }

    // ---- Build the payout snapshot with the full destination info ----
    // Snapshot must contain enough info for the payout provider to send money.
    // User.payoutDetails only has accountLast4 — so we need the raw account number
    // (from req.body OR a stored copy) at withdrawal-request time.
    const rawAccountNumber = String(
      req.body?.accountNumber || ""
    ).replace(/\s+/g, "");
    const rawMobileNumber = String(req.body?.mobileNumber || "").trim();
    const rawUpiId = String(req.body?.upiId || user.payoutDetails.upiId || "").trim();

    const method =
      req.body?.method ||
      inferMethod({
        accountNumber: rawAccountNumber,
        upiId: rawUpiId,
        mobileNumber: rawMobileNumber,
      });

    // Payout snapshot — must be complete for the chosen method
    const payoutSnapshot = {
      method,
      accountHolderName: user.payoutDetails.accountHolderName || "",
      bankName: user.payoutDetails.bankName || "",
      accountNumber: rawAccountNumber,
      accountLast4: user.payoutDetails.accountLast4 || "",
      ifsc: user.payoutDetails.ifsc || "",
      upiId: rawUpiId,
      mobileNumber: rawMobileNumber,
      currency,
      extra: {},
    };

    // ✅ Sanity check BEFORE creating anything
    const snapshotComplete =
      (method === "bank_transfer" &&
        payoutSnapshot.accountHolderName &&
        (payoutSnapshot.accountNumber || payoutSnapshot.upiId)) ||
      (method === "mobile_money" && payoutSnapshot.mobileNumber) ||
      (method === "other" && payoutSnapshot.accountHolderName);

    if (!snapshotComplete) {
      return res.status(400).json({
        message:
          method === "mobile_money"
            ? "mobileNumber is required for mobile money payouts"
            : "accountNumber or upiId is required for bank payouts",
      });
    }

    // ---- Create withdrawal + hold, atomically-ish ----
    // Note: without a Mongo session (replica set required), this is not fully
    // atomic. To make it safe, we create the hold FIRST (unique on withdrawalId
    // prevents duplicates), then the withdrawal. If hold fails, we abort.
    //
    // We use withdrawalId = new ObjectId() so we can attach it before either
    // document exists (both point to the same logical withdrawal).
    const withdrawalId = new mongoose.Types.ObjectId();

    let hold;
    try {
      hold = await WalletTransaction.create({
        userId,
        withdrawalId,
        type: "withdrawal_hold",
        amount: -Math.abs(amount), // ✅ NEGATIVE
        currency,
        status: "held", // ✅ live hold
        description: "Withdrawal requested",
      });
    } catch (holdError) {
      return res.status(500).json({
        message: "Failed to lock funds for withdrawal",
        error: IS_PROD ? undefined : holdError?.message,
      });
    }

    let withdrawal;
    try {
      withdrawal = await Withdrawal.create({
        _id: withdrawalId,
        userId,
        amount, // positive
        currency,
        status: "pending",
        method,
        payoutSnapshot,
        payoutSnapshotAt: new Date(),
      });
    } catch (withdrawalError) {
      // Roll back the hold so funds aren't stuck
      await WalletTransaction.deleteOne({ _id: hold._id }).catch(() => {});
      return res.status(500).json({
        message: "Failed to create withdrawal record",
        error: IS_PROD ? undefined : withdrawalError?.message,
      });
    }

    return res.status(201).json({
      message: "Withdrawal requested",
      withdrawal,
      wallet: await getWalletSummary(userId, { currency }),
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// POST /api/payments/withdrawals/:id/cancel   (user cancels own pending withdrawal)
// ===========================================================================
export const cancelWithdrawal = async (req, res) => {
  try {
    const rawId = getUserId(req);
    if (!rawId) return res.status(401).json({ message: "Not authorized" });

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid withdrawal id" });
    }

    const withdrawal = await Withdrawal.findOne({
      _id: id,
      userId: rawId,
      status: "pending",
    });
    if (!withdrawal) {
      return res.status(404).json({
        message: "Pending withdrawal not found or not owned by you",
      });
    }

    withdrawal.status = "cancelled";
    await withdrawal.save();

    // Release the hold
    await WalletTransaction.updateOne(
      { withdrawalId: withdrawal._id, type: "withdrawal_hold" },
      { $set: { status: "reversed" } }
    );

    return res.json({
      message: "Withdrawal cancelled",
      withdrawal,
      wallet: await getWalletSummary(rawId, {
        currency: withdrawal.currency,
      }),
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};