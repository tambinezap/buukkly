// /* ============================================================
//  * Pure helpers and normalizers for the Admin Dashboard.
//  * This file exports ONLY plain values/functions — no components —
//  * so Vite Fast Refresh does not complain.
//  * ============================================================ */

// export const TERMINAL_WITHDRAWAL_STATUSES = ["paid", "rejected"];

// export const isTerminalWithdrawalStatus = (status) =>
//   TERMINAL_WITHDRAWAL_STATUSES.includes(status);

// export const formatMoney = (amount = 0, currency = "RWF") => {
//   const value = Number(amount) / 100;
//   return new Intl.NumberFormat("en-RW", {
//     style: "currency",
//     currency: String(currency || "RWF").toUpperCase(),
//     maximumFractionDigits: 0,
//   }).format(Number.isFinite(value) ? value : 0);
// };

// export const formatNumber = (n = 0) =>
//   new Intl.NumberFormat("en-IN").format(
//     Number.isFinite(Number(n)) ? Number(n) : 0
//   );

// export const formatStatusLabel = (status = "") =>
//   status
//     ? status
//         .split("_")
//         .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
//         .join(" ")
//     : "";

// export const resolveProviderName = (item) =>
//   item?.userId?.businessName ||
//   item?.userId?.name ||
//   item?.provider?.businessName ||
//   item?.provider?.name ||
//   item?.businessName ||
//   item?.name ||
//   "Provider";

// export const resolvePayoutAccountLine = (withdrawal) => {
//   const snap = withdrawal?.payoutSnapshot || withdrawal?.destination || {};
//   const bank = snap.bankName || snap.bankname;
//   if (bank && snap.accountLast4) return `${bank} • **** ${snap.accountLast4}`;
//   if (bank) return bank;
//   if (snap.upiId) return snap.upiId;
//   if (snap.mobileNumber) return `Mobile • ${snap.mobileNumber}`;
//   if (snap.accountLast4) return `**** ${snap.accountLast4}`;
//   return withdrawal?.accountDetails || "UPI Connection";
// };

// /**
//  * Aggregates raw services/bookings into a top-services list when the
//  * backend dashboard does not already provide `topServices`.
//  */
// export const computeTopServicesFromRaw = (
//   rawServices = [],
//   rawBookings = []
// ) => {
//   if (rawServices?.length > 0 && rawServices[0]?.count !== undefined) {
//     return rawServices;
//   }

//   const byName = {};

//   for (const b of rawBookings) {
//     const name = b.serviceId?.name || b.serviceName || "Service";
//     byName[name] = byName[name] || { name, count: 0, amount: 0 };
//     byName[name].count += 1;
//     byName[name].amount += Number(b.amount || 0);
//   }

//   if (Object.keys(byName).length === 0) {
//     for (const s of rawServices) {
//       const name = s.name || "Service";
//       byName[name] = byName[name] || {
//         name,
//         count: 0,
//         amount: Number(s.pricing?.amount || 0),
//       };
//       byName[name].count += 1;
//     }
//   }

//   return Object.values(byName)
//     .sort((a, b) => b.count - a.count)
//     .slice(0, 5);
// };

// const FALLBACK_CHART_DATA = [
//   { m: "Jan", bookings: 42, payouts: 28 },
//   { m: "Feb", bookings: 48, payouts: 32 },
//   { m: "Mar", bookings: 52, payouts: 34 },
//   { m: "Apr", bookings: 44, payouts: 30 },
//   { m: "May", bookings: 58, payouts: 40 },
//   { m: "Jun", bookings: 62, payouts: 42 },
//   { m: "Jul", bookings: 70, payouts: 46 },
//   { m: "Aug", bookings: 64, payouts: 44 },
//   { m: "Sep", bookings: 72, payouts: 50 },
//   { m: "Oct", bookings: 78, payouts: 54 },
//   { m: "Nov", bookings: 66, payouts: 48 },
//   { m: "Dec", bookings: 82, payouts: 58 },
// ];

// /**
//  * Normalizes the raw dashboard payload into a stable shape the UI
//  * can rely on. Handles missing/aliased fields and empty states.
//  */
// export const normalizeDashboardData = (rawData = {}) => {
//   const summary = rawData?.summary || {};
//   const recentBookings = rawData?.recentBookings || [];
//   const providers = rawData?.providers || [];
//   const withdrawals = rawData?.withdrawals || [];
//   const rawTopServices = rawData?.topServices || [];
//   const rawChartData = rawData?.chartData || [];

//   const totalBookings =
//     summary.totalBookings ??
//     summary.bookingsCount ??
//     summary.bookings ??
//     recentBookings.length;

//   const confirmedBookings =
//     summary.confirmedBookings ?? summary.confirmed ?? 0;
//   const pendingBookings = summary.pendingBookings ?? summary.pending ?? 0;
//   const cancelledBookings =
//     summary.cancelledBookings ?? summary.cancelled ?? 0;

//   const activeProviders =
//     summary.activeProviders ?? summary.providers ?? providers.length;

//   const totalRevenue =
//     summary.totalRevenue ?? summary.grossRevenue ?? summary.grossVolume ?? 0;
//   const platformFees = summary.platformFees ?? 0;
//   const providerPayouts = summary.providerPayouts ?? 0;
//   const withdrawalHolds = summary.withdrawalHolds ?? 0;
//   const targetAmount = summary.targetIncome ?? summary.monthlyTarget ?? 0;

//   const currency = summary.currency || "RWF";

//   const targetProgress =
//     targetAmount > 0
//       ? Math.min(100, Math.round((totalRevenue / targetAmount) * 100))
//       : 0;

//   const chartData = rawChartData.length > 0 ? rawChartData : FALLBACK_CHART_DATA;

//   return {
//     summary: {
//       totalBookings,
//       confirmedBookings,
//       pendingBookings,
//       cancelledBookings,
//       activeProviders,
//       totalRevenue,
//       platformFees,
//       providerPayouts,
//       withdrawalHolds,
//       targetAmount,
//       currency,
//       targetProgress,
//     },
//     recentBookings,
//     providers,
//     withdrawals,
//     topServices: rawTopServices,
//     chartData,
//     raw: rawData,
//   };
// };
/* ============================================================
 * Pure helpers and normalizers for the Admin Dashboard.
 * This file exports ONLY plain values/functions — no components —
 * so Vite Fast Refresh does not complain.
 * ============================================================ */

export const TERMINAL_WITHDRAWAL_STATUSES = ["paid", "rejected"];

export const isTerminalWithdrawalStatus = (status) =>
  TERMINAL_WITHDRAWAL_STATUSES.includes(status);

export const formatMoney = (amount = 0, currency = "RWF") => {
  const value = Number(amount) / 100;
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: String(currency || "RWF").toUpperCase(),
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
};

export const formatNumber = (n = 0) =>
  new Intl.NumberFormat("en-IN").format(
    Number.isFinite(Number(n)) ? Number(n) : 0
  );

export const formatStatusLabel = (status = "") =>
  status
    ? status
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : "";

export const resolveProviderName = (item) =>
  item?.userId?.businessName ||
  item?.userId?.name ||
  item?.provider?.businessName ||
  item?.provider?.name ||
  item?.businessName ||
  item?.name ||
  "Provider";

export const resolvePayoutAccountLine = (withdrawal) => {
  const snap = withdrawal?.payoutSnapshot || withdrawal?.destination || {};
  const bank = snap.bankName || snap.bankname;
  if (bank && snap.accountLast4) return `${bank} • **** ${snap.accountLast4}`;
  if (bank) return bank;
  if (snap.upiId) return snap.upiId;
  if (snap.mobileNumber) return `Mobile • ${snap.mobileNumber}`;
  if (snap.accountLast4) return `**** ${snap.accountLast4}`;
  return withdrawal?.accountDetails || "UPI Connection";
};

/**
 * Aggregates raw services/bookings into a top-services list when the
 * backend dashboard does not already provide `topServices`.
 */
export const computeTopServicesFromRaw = (
  rawServices = [],
  rawBookings = []
) => {
  if (rawServices?.length > 0 && rawServices[0]?.count !== undefined) {
    return rawServices;
  }

  const byName = {};

  for (const b of rawBookings) {
    const name = b.serviceId?.name || b.serviceName || "Service";
    byName[name] = byName[name] || { name, count: 0, amount: 0 };
    byName[name].count += 1;
    byName[name].amount += Number(b.amount || 0);
  }

  if (Object.keys(byName).length === 0) {
    for (const s of rawServices) {
      const name = s.name || "Service";
      byName[name] = byName[name] || {
        name,
        count: 0,
        amount: Number(s.pricing?.amount || 0),
      };
      byName[name].count += 1;
    }
  }

  return Object.values(byName)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
};

const FALLBACK_CHART_DATA = [
  { m: "Jan", bookings: 42, payouts: 28 },
  { m: "Feb", bookings: 48, payouts: 32 },
  { m: "Mar", bookings: 52, payouts: 34 },
  { m: "Apr", bookings: 44, payouts: 30 },
  { m: "May", bookings: 58, payouts: 40 },
  { m: "Jun", bookings: 62, payouts: 42 },
  { m: "Jul", bookings: 70, payouts: 46 },
  { m: "Aug", bookings: 64, payouts: 44 },
  { m: "Sep", bookings: 72, payouts: 50 },
  { m: "Oct", bookings: 78, payouts: 54 },
  { m: "Nov", bookings: 66, payouts: 48 },
  { m: "Dec", bookings: 82, payouts: 58 },
];

/**
 * Normalizes the raw dashboard payload into a stable shape the UI
 * can rely on. Handles missing/aliased fields and empty states.
 */
export const normalizeDashboardData = (rawData = {}) => {
  const summary = rawData?.summary || {};
  const recentBookings = rawData?.recentBookings || [];
  const providers = rawData?.providers || [];
  const withdrawals = rawData?.withdrawals || [];
  const rawTopServices = rawData?.topServices || [];
  const rawChartData = rawData?.chartData || [];

  const totalBookings =
    summary.totalBookings ??
    summary.bookingsCount ??
    summary.bookings ??
    recentBookings.length;

  const confirmedBookings =
    summary.confirmedBookings ?? summary.confirmed ?? 0;
  const pendingBookings = summary.pendingBookings ?? summary.pending ?? 0;
  const cancelledBookings =
    summary.cancelledBookings ?? summary.cancelled ?? 0;

  const activeProviders =
    summary.activeProviders ?? summary.providers ?? providers.length;

  const totalRevenue =
    summary.totalRevenue ?? summary.grossRevenue ?? summary.grossVolume ?? 0;
  const platformFees = summary.platformFees ?? 0;
  const providerPayouts = summary.providerPayouts ?? 0;
  const withdrawalHolds = summary.withdrawalHolds ?? 0;
  const targetAmount = summary.targetIncome ?? summary.monthlyTarget ?? 0;

  const currency = summary.currency || "RWF";

  const targetProgress =
    targetAmount > 0
      ? Math.min(100, Math.round((totalRevenue / targetAmount) * 100))
      : 0;

  const chartData = rawChartData.length > 0 ? rawChartData : FALLBACK_CHART_DATA;

  return {
    summary: {
      totalBookings,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
      activeProviders,
      totalRevenue,
      platformFees,
      providerPayouts,
      withdrawalHolds,
      targetAmount,
      currency,
      targetProgress,
    },
    recentBookings,
    providers,
    withdrawals,
    topServices: rawTopServices,
    chartData,
    raw: rawData,
  };
};