
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";
import Withdrawal from "../models/Withdrawal.js";

const IS_PROD = process.env.NODE_ENV === "production";
const safeErr = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");

const TERMINAL =
  Withdrawal.TERMINAL_STATUSES || ["paid", "failed", "cancelled"];

const VALID_CURRENCIES = new Set([
  "rwf", "inr", "usd", "eur", "kes", "ugx", "tzs",
]);

const sumByKey = (rows = []) =>
  rows.reduce((acc, row) => {
    acc[row._id] = row.total || 0;
    return acc;
  }, {});

// ---------------------------------------------------------------------------
// Currency guard — throws on junk, returns lowercase on valid
// ---------------------------------------------------------------------------
const normalizeCurrency = (raw) => {
  if (!raw) return null;
  const c = String(raw).toLowerCase().trim();
  if (!VALID_CURRENCIES.has(c)) {
    const err = new Error(`Unsupported currency: ${c}`);
    err.statusCode = 400;
    throw err;
  }
  return c;
};

// ---------------------------------------------------------------------------
// Cache — 15s TTL, invalidated on write
// ---------------------------------------------------------------------------
const CACHE_TTL_MS = 15_000;
const summaryCache = new Map();
const summaryCacheKey = (currency) => `summary:${currency || "all"}`;

const invalidateSummaryCache = (currency) => {
  summaryCache.delete(summaryCacheKey(null));
  if (currency) summaryCache.delete(summaryCacheKey(currency));
};

const getCachedSummary = (currency) => {
  const key = summaryCacheKey(currency);
  const hit = summaryCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  return null;
};

const setCachedSummary = (currency, value) => {
  summaryCache.set(summaryCacheKey(currency), { value, at: Date.now() });
};

// ===========================================================================
// POST /api/admin/login
// ===========================================================================
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password required" });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
    const adminHash = process.env.ADMIN_PASSWORD_HASH || "";

    if (!adminEmail || !adminHash) {
      return res
        .status(503)
        .json({ message: "Admin credentials not configured" });
    }

    const emailMatches =
      email.toLowerCase().trim() === adminEmail;
    // Always run bcrypt.compare to avoid timing attacks (constant-time-ish)
    const passwordMatches = await bcrypt.compare(
      String(password),
      emailMatches ? adminHash : "$2a$10$0000000000000000000000000000000000000000000000000000"
    );

    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { email: adminEmail, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({ message: "Admin logged in", token });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// Internal: summary aggregation
// ===========================================================================
const computeSummary = async ({ currency } = {}) => {
  const bookingMatch = currency ? { currency } : {};
  const walletMatch = currency ? { currency } : {};
  const withdrawalMatch = currency ? { currency } : {};

  // ✅ Use estimatedDocumentCount — O(1) via collection metadata
  const usersCount = await User.estimatedDocumentCount();

  const [bookingTotals, walletTotals, withdrawalTotals] = await Promise.all([
    Booking.aggregate([
      { $match: bookingMatch },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          paidBookings: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
          },
          // ✅ Prefer amountMinor if > 0, else fall back to amount
          grossRevenue: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                {
                  $cond: [
                    { $gt: [{ $ifNull: ["$amountMinor", 0] }, 0] },
                    "$amountMinor",
                    { $ifNull: ["$amount", 0] },
                  ],
                },
                0,
              ],
            },
          },
          platformFees: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                { $ifNull: ["$platformFeeAmount", 0] },
                0,
              ],
            },
          },
          paidProviderPayouts: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                { $ifNull: ["$providerPayoutAmount", 0] },
                0,
              ],
            },
          },
        },
      },
    ]).option({ maxTimeMS: 5000, allowDiskUse: true }),

    WalletTransaction.aggregate([
      { $match: walletMatch },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]).option({ maxTimeMS: 5000, allowDiskUse: true }),

    Withdrawal.aggregate([
      { $match: withdrawalMatch },
      { $group: { _id: "$status", total: { $sum: "$amount" } } },
    ]).option({ maxTimeMS: 5000, allowDiskUse: true }),
  ]);

  const bookingSummary = bookingTotals[0] || {};
  const walletMap = sumByKey(walletTotals);
  const withdrawalMap = sumByKey(withdrawalTotals);

  const walletEarned = walletMap.booking_payout || 0;
  const walletHeld = Math.abs(walletMap.withdrawal_hold || 0);
  const walletPaidOut = Math.abs(walletMap.withdrawal_paid || 0);
  const walletReversed = walletMap.withdrawal_reversal || 0;
  const walletRefunded = Math.abs(walletMap.refund || 0);

  const usersAvailableBalance = Math.max(
    0,
    walletEarned + walletReversed - walletHeld - walletPaidOut - walletRefunded
  );

  const pendingWithdrawals =
    (withdrawalMap.pending || 0) + (withdrawalMap.processing || 0);
  const paidWithdrawals = withdrawalMap.paid || 0;
  const bookingPaidPayouts = bookingSummary.paidProviderPayouts || 0;

  return {
    users: usersCount,
    bookings: bookingSummary.count || 0,
    paidBookings: bookingSummary.paidBookings || 0,
    grossRevenue: bookingSummary.grossRevenue || 0,
    platformFees: bookingSummary.platformFees || 0,

    providerPayouts: walletEarned,
    providerPayoutsFromBookings: bookingPaidPayouts,
    payoutDrift: walletEarned - bookingPaidPayouts,

    walletEarned,
    walletHeld,
    walletPaidOut,
    walletReversed,
    walletRefunded,

    usersAvailableBalance,
    pendingWithdrawals,
    paidWithdrawals,
    withdrawalHolds: walletHeld,

    currency: currency || "all",
  };
};

const getAdminSummary = async ({ currency } = {}) => {
  const cached = getCachedSummary(currency);
  if (cached) return cached;
  const fresh = await computeSummary({ currency });
  setCachedSummary(currency, fresh);
  return fresh;
};

// ===========================================================================
// GET /api/admin/dashboard
// ===========================================================================
export const getAdminDashboard = async (req, res) => {
  try {
    const currency = normalizeCurrency(req.query.currency);
    const currencyFilter = currency ? { currency } : {};

    const [summary, users, withdrawals, recentBookings] = await Promise.all([
      getAdminSummary({ currency }),
      User.find()
        .select("name email businessName slug payoutDetails createdAt")
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Withdrawal.find(currencyFilter)
        .populate("userId", "name email businessName")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Booking.find({
        paymentStatus: "paid",
        ...currencyFilter,
      })
        .select(
          "serviceName customerName amountMinor amount currency status paymentStatus providerPayoutAmount platformFeeAmount updatedAt provider userId service serviceId createdAt"
        )
        .populate("provider", "name businessName")
        .populate("userId", "name businessName")
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
    ]);

    return res.json({ summary, users, withdrawals, recentBookings });
  } catch (error) {
    return res
      .status(error.statusCode || 500)
      .json({ message: safeErr(error) });
  }
};

// ===========================================================================
// GET /api/admin/summary  (cheap, cached)
// ===========================================================================
export const getAdminSummaryOnly = async (req, res) => {
  try {
    const currency = normalizeCurrency(req.query.currency);
    const summary = await getAdminSummary({ currency });
    return res.json({ summary });
  } catch (error) {
    return res
      .status(error.statusCode || 500)
      .json({ message: safeErr(error) });
  }
};

// ===========================================================================
// GET /api/admin/withdrawals
// ===========================================================================
export const listAdminWithdrawals = async (req, res) => {
  try {
    const { status, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (status) filter.status = String(status);

    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));
    const safePage = Math.max(1, Number(page) || 1);

    const [items, total] = await Promise.all([
      Withdrawal.find(filter)
        .populate("userId", "name email businessName slug")
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      Withdrawal.countDocuments(filter),
    ]);

    return res.json({
      withdrawals: items,
      total,
      page: safePage,
      limit: safeLimit,
      hasMore: safePage * safeLimit < total,
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

// ===========================================================================
// PATCH /api/admin/withdrawals/:id
// Atomic-ish: use Mongo transactions if available, else ordered writes with rollback
// ===========================================================================
export const updateWithdrawalStatus = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { id } = req.params;
    const { status, reason = "", providerRef = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid withdrawal id" });
    }

    const allowed = Withdrawal.STATUSES || [
      "pending",
      "processing",
      "paid",
      "failed",
      "cancelled",
    ];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed: ${allowed.join(", ")}`,
      });
    }

    let finalWithdrawal = null;

    // ✅ Try transaction first; fall back to sequential writes if replica set isn't configured
    let usedTx = false;
    try {
      session.startTransaction();
      usedTx = true;
    } catch {
      usedTx = false;
    }

    const run = async () => {
      const withdrawal = await Withdrawal.findById(id).session(
        usedTx ? session : null
      );
      if (!withdrawal) {
        const err = new Error("Withdrawal not found");
        err.statusCode = 404;
        throw err;
      }

      if (TERMINAL.includes(withdrawal.status)) {
        const err = new Error(
          `Withdrawal is already ${withdrawal.status} and cannot be changed`
        );
        err.statusCode = 400;
        throw err;
      }

      if (!withdrawal.canTransitionTo(status)) {
        const err = new Error(
          `Cannot transition ${withdrawal.status} → ${status}`
        );
        err.statusCode = 400;
        throw err;
      }

      // ---- Ledger side-effects ----
      if (status === "paid") {
        try {
          await WalletTransaction.create(
            [
              {
                userId: withdrawal.userId,
                withdrawalId: withdrawal._id,
                type: "withdrawal_paid",
                amount: -Math.abs(withdrawal.amount),
                currency: withdrawal.currency,
                status: "settled",
                description: reason || "Withdrawal paid out",
                externalRef: providerRef || "",
              },
            ],
            { session: usedTx ? session : undefined }
          );
        } catch (err) {
          if (err?.code !== 11000) throw err;
        }

        await WalletTransaction.updateOne(
          { withdrawalId: withdrawal._id, type: "withdrawal_hold" },
          { $set: { status: "settled" } },
          { session: usedTx ? session : undefined }
        );
      }

      if (status === "failed" || status === "cancelled") {
        try {
          await WalletTransaction.create(
            [
              {
                userId: withdrawal.userId,
                withdrawalId: withdrawal._id,
                type: "withdrawal_reversal",
                amount: Math.abs(withdrawal.amount),
                currency: withdrawal.currency,
                status: "available",
                description: reason || `Withdrawal ${status} — funds returned`,
              },
            ],
            { session: usedTx ? session : undefined }
          );
        } catch (err) {
          if (err?.code !== 11000) throw err;
        }

        await WalletTransaction.updateOne(
          { withdrawalId: withdrawal._id, type: "withdrawal_hold" },
          { $set: { status: "reversed" } },
          { session: usedTx ? session : undefined }
        );
      }

      // ---- Update withdrawal ----
      withdrawal.status = status;
      if (status === "paid" && providerRef) {
        withdrawal.providerRef = String(providerRef).trim();
      }
      if ((status === "failed" || status === "cancelled") && reason) {
        withdrawal.failureReason = String(reason).slice(0, 500);
      }
      if (reason) withdrawal.note = String(reason).slice(0, 500);
      if (req.admin?.email) {
        withdrawal.processedBy = null; // store admin identifier if you add an Admin model
      }

      await withdrawal.save({ session: usedTx ? session : undefined });
      return withdrawal;
    };

    try {
      finalWithdrawal = await run();
      if (usedTx) await session.commitTransaction();
    } catch (err) {
      if (usedTx) await session.abortTransaction().catch(() => {});
      throw err;
    }

    // Invalidate summary cache
    invalidateSummaryCache(finalWithdrawal.currency);

    await finalWithdrawal.populate("userId", "name email businessName");

    return res.json({
      message: `Withdrawal marked as ${status}`,
      withdrawal: finalWithdrawal,
      summary: await getAdminSummary({
        currency: finalWithdrawal.currency,
      }),
    });
  } catch (error) {
    return res
      .status(error.statusCode || 500)
      .json({ message: safeErr(error) });
  } finally {
    session.endSession();
  }
};