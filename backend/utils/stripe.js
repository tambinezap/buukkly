// import Stripe from "stripe";

// const STRIPE_API_VERSION = "2024-11-20.acacia"; // pin so upgrades don't silently break


// const ZERO_DECIMAL = new Set([
//   "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg",
//   "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf",
// ]);

// // Currencies with 3 decimal places (very rare — mru, etc.)
// const THREE_DECIMAL = new Set(["bhd", "jod", "kwd", "omr", "tnd"]);

// const decimalsFor = (currency = "usd") => {
//   const c = String(currency).toLowerCase();
//   if (ZERO_DECIMAL.has(c)) return 0;
//   if (THREE_DECIMAL.has(c)) return 3;
//   return 2;
// };

// export const getStripe = () => {
//   if (!process.env.STRIPE_SECRET_KEY) return null;
//   return new Stripe(process.env.STRIPE_SECRET_KEY, {
//     apiVersion: STRIPE_API_VERSION,
//   });
// };

// export const getStripeWebhookSecret = () =>
//   process.env.STRIPE_WEBHOOK_SECRET || "";


// export const toStripeAmount = (amount, currency = "usd") => {
//   const n = Number(amount);
//   if (!Number.isFinite(n)) return 0;
//   const d = decimalsFor(currency);
//   return Math.round(n * Math.pow(10, d));
// };

// export const fromStripeAmount = (minorAmount, currency = "usd") => {
//   const n = Number(minorAmount);
//   if (!Number.isFinite(n)) return 0;
//   const d = decimalsFor(currency);
//   return n / Math.pow(10, d);
// };

// export const decimalsForCurrency = decimalsFor;
import Stripe from "stripe";

// Pin API version so a Stripe update doesn't silently change behavior
const STRIPE_API_VERSION = "2024-11-20.acacia";

// Currencies with 0 decimal places (per Stripe docs)
const ZERO_DECIMAL = new Set([
  "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg",
  "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf",
]);

// Currencies with 3 decimal places
const THREE_DECIMAL = new Set(["bhd", "jod", "kwd", "omr", "tnd"]);

export const decimalsFor = (currency = "usd") => {
  const c = String(currency).toLowerCase();
  if (ZERO_DECIMAL.has(c)) return 0;
  if (THREE_DECIMAL.has(c)) return 3;
  return 2;
};

// Alias so callers can import either name
export const decimalsForCurrency = decimalsFor;

export const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: STRIPE_API_VERSION,
  });
};

export const getStripeWebhookSecret = () =>
  process.env.STRIPE_WEBHOOK_SECRET || "";

/**
 * Convert major units → Stripe minor units.
 *   5000 RWF → 5000     (RWF has 0 decimals)
 *   5000 INR → 500000   (INR has 2 decimals)
 */
export const toStripeAmount = (amount, currency = "usd") => {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 0;
  const d = decimalsFor(currency);
  return Math.round(n * Math.pow(10, d));
};

/**
 * Reverse — used on webhook receipts.
 */
export const fromStripeAmount = (minorAmount, currency = "usd") => {
  const n = Number(minorAmount);
  if (!Number.isFinite(n)) return 0;
  const d = decimalsFor(currency);
  return n / Math.pow(10, d);
};