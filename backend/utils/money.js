
// export const getPlatformFeePct = () => {
//   const raw = Number(process.env.PLATFORM_FEE_PCT ?? 10);
//   if (!Number.isFinite(raw)) return 10;
//   return Math.max(0, Math.min(100, raw));
// };


// export const PLATFORM_FEE_RATE = getPlatformFeePct() / 100;

// export const calculatePlatformSplit = (amountMinor) => {
//   const safeAmount = Number.isFinite(amountMinor)
//     ? Math.max(0, Math.round(amountMinor))
//     : 0;
//   const pct = getPlatformFeePct();
//   const platformFeeAmount = Math.round((safeAmount * pct) / 100);
//   const providerPayoutAmount = Math.max(0, safeAmount - platformFeeAmount);
//   return { platformFeeAmount, providerPayoutAmount };
// };

// /**
//  * Alias used by bookingController — same math, different name.
//  */
// export const computePayout = (amountMinor) => {
//   const { platformFeeAmount, providerPayoutAmount } = calculatePlatformSplit(
//     amountMinor
//   );
//   return {
//     amount: Math.max(0, Math.round(Number(amountMinor) || 0)),
//     platformFeeAmount,
//     providerPayoutAmount,
//   };
// };

// export const formatMinorMoney = (amountMinor, currency = "rwf", locale) => {
//   const c = String(currency || "rwf").toLowerCase();
//   const n = Number(amountMinor);
//   const safe = Number.isFinite(n) ? n : 0;
//   const d = decimalsForCurrency(c);
//   const major = safe / Math.pow(10, d);

//   // Default locale based on currency — RWF/INR/EUR/USD all readable in en
//   const loc =
//     locale ||
//     (c === "rwf" || c === "kes" || c === "ugx"
//       ? "en-RW"
//       : c === "inr"
//       ? "en-IN"
//       : "en-US");

//   try {
//     return new Intl.NumberFormat(loc, {
//       style: "currency",
//       currency: c.toUpperCase(),
//       minimumFractionDigits: d,
//       maximumFractionDigits: d,
//     }).format(major);
//   } catch {
//     return `${c.toUpperCase()} ${major.toFixed(d)}`;
//   }
// };

// // Re-export the decimal helper from stripe.js so imports stay clean
// import { decimalsForCurrency } from "./stripe.js";
// export { decimalsForCurrency };
import { decimalsForCurrency } from "./stripe.js";

/**
 * Fee percent, 0–100. Reads `PLATFORM_FEE_PCT` env.
 * Default 10 → matches the old hardcoded 0.1 rate.
 */
export const getPlatformFeePct = () => {
  const raw = Number(process.env.PLATFORM_FEE_PCT ?? 10);
  if (!Number.isFinite(raw)) return 10;
  return Math.max(0, Math.min(100, raw));
};

/**
 * Legacy constant (0–1). Kept so old imports don't break.
 * Prefer getPlatformFeePct().
 */
export const PLATFORM_FEE_RATE = getPlatformFeePct() / 100;

/**
 * Split an integer amount (minor units) into fee + payout.
 * The provider gets the remainder, so no cent is ever lost.
 */
export const calculatePlatformSplit = (amountMinor) => {
  const safeAmount = Number.isFinite(amountMinor)
    ? Math.max(0, Math.round(amountMinor))
    : 0;
  const pct = getPlatformFeePct();
  const platformFeeAmount = Math.round((safeAmount * pct) / 100);
  const providerPayoutAmount = Math.max(0, safeAmount - platformFeeAmount);
  return { platformFeeAmount, providerPayoutAmount };
};

/**
 * Alias used by bookingController — same math, different name.
 */
export const computePayout = (amountMinor) => {
  const { platformFeeAmount, providerPayoutAmount } = calculatePlatformSplit(
    amountMinor
  );
  return {
    amount: Math.max(0, Math.round(Number(amountMinor) || 0)),
    platformFeeAmount,
    providerPayoutAmount,
  };
};

/**
 * Format a minor-unit amount as a display string.
 *   formatMinorMoney(5000, "rwf") → "RWF 5,000"
 *   formatMinorMoney(500000, "inr") → "₹5,000.00"
 */
export const formatMinorMoney = (amountMinor, currency = "rwf", locale) => {
  const c = String(currency || "rwf").toLowerCase();
  const n = Number(amountMinor);
  const safe = Number.isFinite(n) ? n : 0;
  const d = decimalsForCurrency(c);
  const major = safe / Math.pow(10, d);

  const loc =
    locale ||
    (c === "rwf" || c === "kes" || c === "ugx"
      ? "en-RW"
      : c === "inr"
      ? "en-IN"
      : "en-US");

  try {
    return new Intl.NumberFormat(loc, {
      style: "currency",
      currency: c.toUpperCase(),
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    }).format(major);
  } catch {
    return `${c.toUpperCase()} ${major.toFixed(d)}`;
  }
};