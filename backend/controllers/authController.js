
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requestEmailOtp, verifyEmailOtp } from "../utils/emailOtp.js";
import slugify from "../utils/slug.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_COLOR_REGEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const SLUG_MAX_LENGTH = 60;
const NAME_MAX_LENGTH = 120;
const BUSINESS_NAME_MAX_LENGTH = 120;
const BUSINESS_DESCRIPTION_MAX_LENGTH = 1000;
const BRAND_THEMES = ["emerald", "indigo", "rose", "amber", "slate"];
const IS_PROD = process.env.NODE_ENV === "production";
const DEFAULT_TIMEZONE = "Africa/Kigali"; // Rwanda

const TIMEZONE_REGEX = /^[A-Za-z_]+([-+][0-9]{1,2})?(\/[A-Za-z_]+([-+][0-9]{1,2})?)?$/;

const createToken = (userId) =>
  jwt.sign(
    { userId, id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );


const toSelfResponse = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  slug: user.slug,
  businessName: user.businessName,
  businessDescription: user.businessDescription,
  brandTheme: user.brandTheme,
  brandAccent: user.brandAccent,
  timezone: user.timezone,
  googleCalendarConnected: user.googleCalendarConnected,
  googleCalendarId: user.googleCalendarId,
  payoutDetails: user.payoutDetails,
  stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
});

const toPublicResponse = (user) => ({
  id: user._id,
  _id: user._id,
  slug: user.slug,
  businessName: user.businessName,
  businessDescription: user.businessDescription,
  brandTheme: user.brandTheme,
  brandAccent: user.brandAccent,
});

const generateUniqueSlug = async (source, excludeId = null) => {
  const base = (slugify(source || "") || "business").slice(0, SLUG_MAX_LENGTH);
  const query = excludeId ? { _id: { $ne: excludeId } } : {};

  let candidate = base;
  let counter = 1;

  while (await User.exists({ ...query, slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
};

const getUserId = (req) => req.user?.id || req.user?.userId;

const normalizeEmail = (value) =>
  typeof value === "string" ? value.toLowerCase().trim() : "";

// Lenient — accepts any IANA-style zone, trims whitespace.
const isValidTimezone = (tz) => {
  if (typeof tz !== "string") return false;
  const trimmed = tz.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 64 &&
    TIMEZONE_REGEX.test(trimmed)
  );
};

const serverErrorMessage = (error) =>
  IS_PROD ? "Server error" : error?.message || "Server error";

// ------------------------------------------------------------------
// POST /api/auth/register/request-otp
// ------------------------------------------------------------------
export const requestRegistrationOTP = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body?.email);

    if (!normalizedEmail) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const otpResponse = await requestEmailOtp({
      email: normalizedEmail,
      purpose: "registration",
    });

    // Explicitly pick fields from otpResponse — do NOT spread.
    // This prevents any dev-only `otp` field from leaking in the response.
    const safeResponse = {
      message: "OTP sent successfully",
    };
    if (otpResponse?.expiresIn !== undefined) {
      safeResponse.expiresIn = otpResponse.expiresIn;
    }
    if (otpResponse?.expiresAt !== undefined) {
      safeResponse.expiresAt = otpResponse.expiresAt;
    }
    // In dev only, expose the OTP so testing is possible without email.
    if (!IS_PROD && otpResponse?.otp !== undefined) {
      safeResponse.devOtp = otpResponse.otp;
    }

    return res.status(200).json(safeResponse);
  } catch (error) {
    return res.status(500).json({ message: serverErrorMessage(error) });
  }
};

// ------------------------------------------------------------------
// POST /api/auth/register/verify-otp
// ------------------------------------------------------------------
export const verifyRegistrationOTP = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body?.email);
    const otpCode = req.body?.code ?? req.body?.emailOtp;

    if (!normalizedEmail || !otpCode) {
      return res
        .status(400)
        .json({ message: "Email and OTP are required" });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists." });
    }

    const otpResult = await verifyEmailOtp({
      email: normalizedEmail,
      purpose: "registration",
      code: String(otpCode),
      consume: false,
    });

    if (!otpResult?.verified) {
      return res
        .status(400)
        .json({ message: otpResult?.reason || "Invalid or expired OTP" });
    }

    return res.status(200).json({
      message: "Email verified successfully",
      verified: true,
    });
  } catch (error) {
    return res.status(500).json({ message: serverErrorMessage(error) });
  }
};

// ------------------------------------------------------------------
// POST /api/auth/register
// ------------------------------------------------------------------
export const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      businessName,
      businessDescription,
      timezone,
      code,
      emailOtp,
    } = req.body || {};

    const otpCode = code ?? emailOtp;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (name.trim().length > NAME_MAX_LENGTH) {
      return res
        .status(400)
        .json({ message: `Name must be ≤ ${NAME_MAX_LENGTH} characters` });
    }
    if (typeof email !== "string") {
      return res.status(400).json({ message: "Email is required" });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters long" });
    }
    if (!otpCode) {
      return res.status(400).json({ message: "OTP code is required" });
    }

    // Validate optional string fields
    if (
      businessName !== undefined &&
      typeof businessName !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "businessName must be a string" });
    }
    if (
      businessName !== undefined &&
      businessName.trim().length > BUSINESS_NAME_MAX_LENGTH
    ) {
      return res
        .status(400)
        .json({
          message: `businessName must be ≤ ${BUSINESS_NAME_MAX_LENGTH} characters`,
        });
    }
    if (
      businessDescription !== undefined &&
      typeof businessDescription !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "businessDescription must be a string" });
    }
    if (
      businessDescription !== undefined &&
      businessDescription.trim().length > BUSINESS_DESCRIPTION_MAX_LENGTH
    ) {
      return res
        .status(400)
        .json({
          message: `businessDescription must be ≤ ${BUSINESS_DESCRIPTION_MAX_LENGTH} characters`,
        });
    }

    const normalizedEmail = normalizeEmail(email);
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    // ---- Timezone: lenient validation, fallback = Africa/Kigali ----
    const tz =
      typeof timezone === "string" && timezone.trim()
        ? timezone.trim()
        : DEFAULT_TIMEZONE;

    if (!isValidTimezone(tz)) {
      return res.status(400).json({
        message: "Invalid timezone",
        received: JSON.stringify(timezone ?? null),
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const otpResult = await verifyEmailOtp({
      email: normalizedEmail,
      purpose: "registration",
      code: String(otpCode),
      consume: true,
    });
    if (!otpResult?.verified) {
      return res
        .status(400)
        .json({ message: otpResult?.reason || "Email verification failed" });
    }

    const hashPassword = await bcrypt.hash(password, 10);

    // Shared user payload — reused across first attempt and retry
    const buildUserPayload = (slug) => ({
      name: name.trim(),
      email: normalizedEmail,
      password: hashPassword,
      slug,
      businessName: typeof businessName === "string" ? businessName.trim() : "",
      businessDescription:
        typeof businessDescription === "string"
          ? businessDescription.trim()
          : "",
      timezone: tz,
    });

    let user;
    try {
      const finalSlug = await generateUniqueSlug(businessName || name);
      user = await User.create(buildUserPayload(finalSlug));
    } catch (err) {
      if (err?.code === 11000 && err?.keyPattern?.slug) {
        // Slug collision on concurrent insert — retry once with a fresh slug.
        // NOTE: the retry ALSO catches email collision, because a second
        // concurrent registration could have taken the email in the meantime.
        const retrySlug = await generateUniqueSlug(
          `${businessName || name}-${Date.now()}`
        );
        try {
          user = await User.create(buildUserPayload(retrySlug));
        } catch (err2) {
          if (err2?.code === 11000 && err2?.keyPattern?.email) {
            return res.status(400).json({ message: "User already exists" });
          }
          if (err2?.code === 11000 && err2?.keyPattern?.slug) {
            // Slug still collided (extremely rare) — one final fallback
            const lastSlug = await generateUniqueSlug(
              `${businessName || name}-${Date.now()}-${Math.random()
                .toString(36)
                .slice(2, 8)}`
            );
            user = await User.create(buildUserPayload(lastSlug));
          } else {
            throw err2;
          }
        }
      } else if (err?.code === 11000 && err?.keyPattern?.email) {
        return res.status(400).json({ message: "User already exists" });
      } else {
        throw err;
      }
    }

    return res.status(201).json({
      message: "Registered Successfully",
      token: createToken(user._id),
      user: toSelfResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: serverErrorMessage(error) });
  }
};

// ------------------------------------------------------------------
// POST /api/auth/login
// ------------------------------------------------------------------
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const normalizedEmail = normalizeEmail(email);
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    return res.status(200).json({
      message: "Logged in successfully",
      token: createToken(user._id),
      user: toSelfResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: serverErrorMessage(error) });
  }
};

// ------------------------------------------------------------------
// GET /api/auth/me   (protected)
// ------------------------------------------------------------------
export const getMe = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "User fetched successfully",
      user: toSelfResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: serverErrorMessage(error) });
  }
};

// ------------------------------------------------------------------
// PUT /api/auth/profile   (protected)
// ------------------------------------------------------------------
export const updateProfile = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const {
      businessName,
      businessDescription,
      timezone,
      brandTheme,
      brandAccent,
    } = req.body || {};

    // ---- Explicit type + length checks (no silent coercion) ----
    if (businessName !== undefined) {
      if (typeof businessName !== "string") {
        return res
          .status(400)
          .json({ message: "businessName must be a string" });
      }
      if (businessName.trim().length > BUSINESS_NAME_MAX_LENGTH) {
        return res
          .status(400)
          .json({
            message: `businessName must be ≤ ${BUSINESS_NAME_MAX_LENGTH} characters`,
          });
      }
    }
    if (businessDescription !== undefined) {
      if (typeof businessDescription !== "string") {
        return res
          .status(400)
          .json({ message: "businessDescription must be a string" });
      }
      if (businessDescription.trim().length > BUSINESS_DESCRIPTION_MAX_LENGTH) {
        return res
          .status(400)
          .json({
            message: `businessDescription must be ≤ ${BUSINESS_DESCRIPTION_MAX_LENGTH} characters`,
          });
      }
    }
    if (timezone !== undefined) {
      if (!isValidTimezone(timezone)) {
        return res.status(400).json({ message: "Invalid timezone" });
      }
    }
    if (brandTheme !== undefined && !BRAND_THEMES.includes(brandTheme)) {
      return res.status(400).json({
        message: `Invalid brandTheme. Allowed: ${BRAND_THEMES.join(", ")}`,
      });
    }
    if (brandAccent !== undefined && !HEX_COLOR_REGEX.test(brandAccent)) {
      return res.status(400).json({
        message: "Invalid brandAccent. Expected hex color like #047857",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const businessNameChanged =
      businessName !== undefined && businessName.trim() !== user.businessName;

    if (businessName !== undefined) {
      user.businessName = businessName.trim();
    }
    if (businessDescription !== undefined) {
      user.businessDescription = businessDescription.trim();
    }
    if (timezone !== undefined) user.timezone = timezone.trim();
    if (brandTheme !== undefined) user.brandTheme = brandTheme;
    if (brandAccent !== undefined) user.brandAccent = brandAccent;

    if (businessNameChanged) {
      // Preserve the old slug so existing links don't break.
      const previousSlug = user.slug;
      try {
        const newSlug = await generateUniqueSlug(
          user.businessName || user.name,
          user._id
        );

        // Push the old slug into history (dedup, keep last 10)
        if (previousSlug && previousSlug !== newSlug) {
          const history = Array.isArray(user.slugHistory)
            ? [...user.slugHistory]
            : [];
          if (!history.includes(previousSlug)) {
            history.push(previousSlug);
            if (history.length > 10) history.shift();
          }
          user.slugHistory = history;
        }

        user.slug = newSlug;
      } catch (err) {
        if (err?.code === 11000) {
          const fallbackSlug = await generateUniqueSlug(
            `${user.businessName || user.name}-${Date.now()}`,
            user._id
          );
          if (previousSlug && previousSlug !== fallbackSlug) {
            const history = Array.isArray(user.slugHistory)
              ? [...user.slugHistory]
              : [];
            if (!history.includes(previousSlug)) {
              history.push(previousSlug);
              if (history.length > 10) history.shift();
            }
            user.slugHistory = history;
          }
          user.slug = fallbackSlug;
        } else {
          throw err;
        }
      }
    }

    await user.save();

    return res.json({
      message: "Profile updated successfully",
      user: toSelfResponse(user),
    });
  } catch (error) {
    if (error?.name === "ValidationError") {
      const first = Object.values(error.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid input" });
    }
    if (error?.code === 11000) {
      return res
        .status(409)
        .json({ message: "Conflict: duplicate value (slug or email)" });
    }
    return res.status(500).json({ message: serverErrorMessage(error) });
  }
};


export { toSelfResponse, toPublicResponse };