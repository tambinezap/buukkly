import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import {
  getGoogleAuthUrl,
  getGoogleTokens,
} from "../utils/googleCalendar.js";

// ---------------------------------------------------------------------------
// Env + small helpers
// ---------------------------------------------------------------------------
const IS_PROD = process.env.NODE_ENV === "production";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const STATE_EXPIRES_IN = "10m";

const errMsg = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");
const getUserId = (req) => req.user?.id || req.user?.userId;
const isOid = (v) => mongoose.Types.ObjectId.isValid(String(v));

// Safe redirector: encodes a short message but never leaks internals in prod
const redirectError = (res, message) => {
  const safe = IS_PROD ? "calendar_error" : String(message || "error");
  return res.redirect(
    `${CLIENT_URL}/profile?calendar=error&message=${encodeURIComponent(safe)}`
  );
};

const redirectSuccess = (res) =>
  res.redirect(`${CLIENT_URL}/profile?calendar=success`);

// Sign a state JWT so the callback can trust `state` came from us.
const signOAuthState = (userId) =>
  jwt.sign(
    { userId: String(userId), purpose: "google_oauth" },
    process.env.JWT_SECRET,
    { expiresIn: STATE_EXPIRES_IN }
  );

const verifyOAuthState = (state) => {
  const decoded = jwt.verify(String(state), process.env.JWT_SECRET);
  if (!decoded || decoded.purpose !== "google_oauth" || !decoded.userId) {
    throw new Error("invalid_state");
  }
  return decoded;
};

// ---------------------------------------------------------------------------
// GET /api/integrations/google/connect   (auth)
// Return the Google OAuth URL the client should navigate to.
// ---------------------------------------------------------------------------
export const getGoogleConnectUrl = async (req, res) => {
  try {
    if (
      !process.env.GOOGLE_CLIENT_ID ||
      !process.env.GOOGLE_CLIENT_SECRET ||
      !process.env.GOOGLE_REDIRECT_URI
    ) {
      return res
        .status(500)
        .json({ message: "Google OAuth environment variables are missing" });
    }
    if (!process.env.JWT_SECRET) {
      return res
        .status(500)
        .json({ message: "JWT_SECRET is not configured" });
    }

    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    // Confirm the user exists — avoids starting OAuth for a ghost id
    const user = await User.findById(userId).select(
      "_id googleCalendarConnected"
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    const signedState = signOAuthState(userId);
    const authUrl = getGoogleAuthUrl(signedState);

    return res.status(200).json({
      url: authUrl,
      alreadyConnected: Boolean(user.googleCalendarConnected),
    });
  } catch (error) {
    return res.status(500).json({ message: errMsg(error) });
  }
};

// ---------------------------------------------------------------------------
// GET /api/integrations/google/callback   (public — hit by Google)
// Verify signed state → exchange code → save refresh_token → redirect to client.
// ---------------------------------------------------------------------------
export const handleGoogleCallback = async (req, res) => {
  try {
    const { code, state, error: oauthError } = req.query;

    // Google sends ?error=access_denied if the user cancelled consent
    if (oauthError) {
      return redirectError(res, String(oauthError));
    }

    if (!code || !state) {
      return redirectError(res, "missing_params");
    }

    // ✅ Verify the signed state
    let decoded;
    try {
      decoded = verifyOAuthState(state);
    } catch (err) {
      return redirectError(res, err.message || "invalid_state");
    }

    const userId = decoded.userId;
    if (!isOid(userId)) return redirectError(res, "invalid_user_id");

    // ✅ Exchange code for tokens
    let tokens;
    try {
      tokens = await getGoogleTokens(String(code));
    } catch (err) {
      // Google's exchange errors are usually clear — but we still wrap them
      return redirectError(res, err?.message || "token_exchange_failed");
    }

    if (!tokens?.refresh_token) {
      // Happens if the user previously authorized without `prompt: consent`.
      // getGoogleAuthUrl() sets prompt: 'consent' so this shouldn't occur —
      // but we refuse to save a connection that will expire in 1 hour.
      return redirectError(res, "no_refresh_token");
    }

    // ✅ Persist tokens on the user
    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          googleRefreshToken: tokens.refresh_token,
          googleCalendarConnected: true,
          googleCalendarId: "primary",
        },
      },
      { new: true }
    ).select("_id googleCalendarConnected");

    if (!updated) {
      return redirectError(res, "user_not_found");
    }

    return redirectSuccess(res);
  } catch (error) {
    return redirectError(res, error?.message || "callback_error");
  }
};

// ---------------------------------------------------------------------------
// POST /api/integrations/google/disconnect   (auth)
// ---------------------------------------------------------------------------
export const disconnectGoogleCalendar = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          googleRefreshToken: "",
          googleCalendarConnected: false,
        },
      },
      { new: true }
    ).select("_id googleCalendarConnected");

    if (!updated) return res.status(404).json({ message: "User not found" });

    return res.json({
      message: "Google Calendar disconnected",
      connected: false,
    });
  } catch (error) {
    return res.status(500).json({ message: errMsg(error) });
  }
};

// ---------------------------------------------------------------------------
// GET /api/integrations/google/status   (auth)
// ---------------------------------------------------------------------------
export const getGoogleCalendarStatus = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const user = await User.findById(userId).select(
      "googleCalendarConnected googleCalendarId googleRefreshToken"
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json({
      connected: Boolean(user.googleCalendarConnected),
      hasToken: Boolean(user.googleRefreshToken),
      calendarId: user.googleCalendarId || "primary",
    });
  } catch (error) {
    return res.status(500).json({ message: errMsg(error) });
  }
};

// ---------------------------------------------------------------------------
// GET /api/integrations/google/events?maxResults=10   (auth)
// Preview the next N events on the provider's Google Calendar.
// Useful for a "Connection verified — here's what we see" settings screen.
// ---------------------------------------------------------------------------
export const getGoogleCalendarEvents = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    // Lazy import so a broken googleapis install doesn't break the whole app
    const { google } = await import("googleapis");

    const user = await User.findById(userId).select(
      "googleCalendarConnected googleRefreshToken googleCalendarId"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!user.googleCalendarConnected || !user.googleRefreshToken) {
      return res
        .status(400)
        .json({ message: "Google Calendar is not connected" });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
    oauth2Client.setCredentials({
      refresh_token: user.googleRefreshToken,
    });

    try {
      await oauth2Client.getAccessToken();
    } catch (err) {
      return res.status(401).json({
        message:
          "Google Calendar refresh token is invalid or revoked. Reconnect required.",
        code: "GOOGLE_AUTH_REVOKED",
      });
    }

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });
    const maxResults = Math.min(
      50,
      Math.max(1, Number(req.query.maxResults || 10))
    );

    const { data } = await calendar.events.list({
      calendarId: user.googleCalendarId || "primary",
      timeMin: new Date().toISOString(),
      maxResults,
      singleEvents: true,
      orderBy: "startTime",
    });

    const events = (data.items || []).map((e) => ({
      id: e.id,
      summary: e.summary,
      start: e.start?.dateTime || e.start?.date,
      end: e.end?.dateTime || e.end?.date,
      htmlLink: e.htmlLink,
      status: e.status,
    }));

    return res.json({ events, count: events.length });
  } catch (error) {
    return res.status(500).json({ message: errMsg(error) });
  }
};