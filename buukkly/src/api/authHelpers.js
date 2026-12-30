/* ============================================================
 * Pure helpers for the User auth layer.
 * Values/functions only — no components — safe for Fast Refresh.
 * ============================================================ */

export const TOKEN_KEY = "token";

/** Reads the current user token from localStorage. */
export const readToken = () => localStorage.getItem(TOKEN_KEY);

/** Stores or clears the user token. */
export const writeToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

/** True when a user token exists — used by protected routes. */
export const isAuthenticated = () => Boolean(readToken());

/**
 * Normalizes the `user` object returned by /auth/login, /auth/register,
 * and /auth/me into a single stable shape.
 */
export const normalizeUser = (raw = {}) => ({
  id: raw.id || raw._id || "",
  _id: raw._id || raw.id || "",
  name: raw.name || "",
  email: raw.email || "",
  slug: raw.slug || "",
  businessName: raw.businessName || "",
  businessDescription: raw.businessDescription || "",
  brandTheme: raw.brandTheme || "emerald",
  brandAccent: raw.brandAccent || "#047857",
  timezone: raw.timezone || "Africa/Kigali",
  googleCalendarConnected: Boolean(raw.googleCalendarConnected),
  googleCalendarId: raw.googleCalendarId || "primary",
  payoutDetails: {
    accountHolderName: raw.payoutDetails?.accountHolderName || "",
    bankName: raw.payoutDetails?.bankName || "",
    accountLast4: raw.payoutDetails?.accountLast4 || "",
    ifsc: raw.payoutDetails?.ifsc || "",
    upiId: raw.payoutDetails?.upiId || "",
    isComplete: Boolean(raw.payoutDetails?.isComplete),
  },
  stripeConfigured: Boolean(raw.stripeConfigured),
});

/**
 * Normalizes the top-level auth response `{ message, token, user }`.
 * `adminClient`-like autosave is done in `client.js`, so this only
 * returns a clean object for callers.
 */
export const normalizeAuthResponse = (raw = {}) => ({
  message: raw.message || "",
  token: raw.token || "",
  user: normalizeUser(raw.user || {}),
});

/**
 * Returns a user-friendly error message from an Axios error.
 */
export const extractErrorMessage = (error, fallback = "Something went wrong") =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;