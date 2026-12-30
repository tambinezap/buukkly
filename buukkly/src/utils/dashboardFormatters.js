// export const formatMoney = (amount = 0, currency = "RWF", locale = "en-RW") =>
//   new Intl.NumberFormat(locale, {
//     style: "currency",
//     currency,
//     maximumFractionDigits: currency === "RWF" ? 0 : 2,
//   }).format(amount / 100);

// export const formatCompactCurrency = (value, symbol = "FRw ") => {
//   if (value >= 1_000_000) {
//     return `${symbol}${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
//   }
//   if (value >= 1_000) {
//     return `${symbol}${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
//   }
//   return `${symbol}${value}`;
// };

// export const formatLocalDateKey = (date) => {
//   const year = date.getFullYear();
//   const month = String(date.getMonth() + 1).padStart(2, "0");
//   const day = String(date.getDate()).padStart(2, "0");
//   return `${year}-${month}-${day}`;
// };

// export const getBookingDate = (booking, fallback = new Date()) => {
//   const raw =
//     booking?.scheduledAt ||
//     booking?.date ||
//     booking?.startDate ||
//     booking?.createdAt;
//   const parsed = raw ? new Date(raw) : fallback;
//   return Number.isNaN(parsed.getTime()) ? fallback : parsed;
// };

// export const buildGmailShareUrl = (publicLink) => {
//   const params = new URLSearchParams({
//     su: "Book a service on Buukkly",
//     body: `Book with us here: ${publicLink}`,
//   });
//   return `https://mail.google.com/mail/?${params.toString()}`;
// };
const ZERO_DECIMAL_CURRENCIES = new Set(["RWF", "JPY", "KRW"]);

const CURRENCY_SYMBOLS = {
  RWF: "FRw ",
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  KES: "KSh ",
  UGX: "USh ",
  TZS: "TSh ",
};

export const normalizeCurrency = (currency = "RWF") => {
  const code = String(currency || "RWF").trim().toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : "RWF";
};

export const isZeroDecimalCurrency = (currency = "RWF") =>
  ZERO_DECIMAL_CURRENCIES.has(normalizeCurrency(currency));

/**
 * Converts minor units (or integer amounts) into major units for display.
 * Set `isMinorUnits = false` if your backend already returns major units.
 */
export const toMajorUnits = (
  amount = 0,
  currency = "RWF",
  isMinorUnits = true
) => {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 0;
  if (!isMinorUnits || isZeroDecimalCurrency(currency)) return numeric;
  return numeric / 100;
};

export const formatMoney = (
  amount = 0,
  currency = "RWF",
  locale = "en-RW",
  { isMinorUnits = true } = {}
) => {
  const code = normalizeCurrency(currency);
  const major = toMajorUnits(amount, code, isMinorUnits);
  const zeroDecimal = isZeroDecimalCurrency(code);

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    minimumFractionDigits: zeroDecimal ? 0 : 2,
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  }).format(major);
};

export const getCurrencySymbol = (currency = "RWF") => {
  const code = normalizeCurrency(currency);
  return CURRENCY_SYMBOLS[code] ?? `${code} `;
};

export const formatCompactCurrency = (
  value = 0,
  currencyOrSymbol = "RWF",
  { isMinorUnits = false } = {}
) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0";

  const isIsoCode =
    typeof currencyOrSymbol === "string" &&
    /^[A-Za-z]{3}$/.test(currencyOrSymbol.trim());

  const symbol = isIsoCode
    ? getCurrencySymbol(currencyOrSymbol)
    : currencyOrSymbol ?? "";

  const scaled = isIsoCode
    ? toMajorUnits(numeric, currencyOrSymbol, isMinorUnits)
    : numeric;

  const sign = scaled < 0 ? "-" : "";
  const abs = Math.abs(scaled);

  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${symbol}${(abs / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return `${sign}${symbol}${Math.round(abs)}`;
};

export const parseDateKeyToLocalDate = (dateKey) => {
  if (typeof dateKey !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 0, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export const parseTimeToMinutes = (timeStr) => {
  if (typeof timeStr !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 24 || minutes < 0 || minutes > 59) return null;
  if (hours === 24 && minutes > 0) return null;

  return hours * 60 + minutes;
};

export const formatLocalDateKey = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Resolves a booking's date/time without UTC-midnight off-by-one shifts.
 * If `includeTime` is true, applies `startMinute` or `startTime` when available.
 */
export const getBookingDate = (
  booking,
  fallback = new Date(),
  { includeTime = false } = {}
) => {
  const dateKey = booking?.dateKey || booking?.date;
  const localDate = parseDateKeyToLocalDate(dateKey);

  if (localDate) {
    if (!includeTime) return localDate;

    const minutes = Number.isInteger(booking?.startMinute)
      ? booking.startMinute
      : parseTimeToMinutes(booking?.startTime);

    if (minutes !== null) {
      localDate.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    }
    return localDate;
  }

  const raw = booking?.scheduledAt || booking?.startDate || booking?.createdAt;
  const parsed = raw ? new Date(raw) : fallback;
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

export const buildGmailShareUrl = (publicLink) => {
  if (!publicLink) return "";
  const params = new URLSearchParams({
    su: "Book a service on Buukkly",
    body: `Book with us here: ${publicLink}`,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
};