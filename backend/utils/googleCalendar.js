// import { google } from "googleapis";
// import {
//   buildCustomerCalendarUrl,
//   toGoogleDateTime,
// } from "./calendarLink.js";

// // ---------------------------------------------------------------------------
// // OAuth client
// // ---------------------------------------------------------------------------

// const getOAuthClient = () =>
//   new google.auth.OAuth2(
//     process.env.GOOGLE_CLIENT_ID,
//     process.env.GOOGLE_CLIENT_SECRET,
//     process.env.GOOGLE_REDIRECT_URI
//   );

// /** Generate OAuth URL for a provider to connect their calendar. */
// export const getGoogleAuthUrl = (userId) => {
//   const oauth2Client = getOAuthClient();
//   return oauth2Client.generateAuthUrl({
//     access_type: "offline",
//     prompt: "consent",
//     scope: ["https://www.googleapis.com/auth/calendar.events"],
//     state: String(userId),
//   });
// };

// /** Exchange the OAuth callback code for tokens. */
// export const exchangeCodeForTokens = async (code) => {
//   const oauth2Client = getOAuthClient();
//   const { tokens } = await oauth2Client.getToken(code);
//   return tokens; // { refresh_token?, access_token?, expiry_date?, ... }
// };

// // ---------------------------------------------------------------------------
// // Build an authorized calendar client that refreshes the access token.
// // Throws on revoked/invalid refresh tokens so callers can surface the issue.
// // ---------------------------------------------------------------------------

// const getCalendarForBusiness = async (business) => {
//   if (!business?.googleCalendarConnected || !business?.googleRefreshToken) {
//     return null;
//   }

//   const oauth2Client = getOAuthClient();
//   oauth2Client.setCredentials({ refresh_token: business.googleRefreshToken });

//   // Force a refresh — otherwise insert/update/delete uses a stale access token
//   try {
//     await oauth2Client.getAccessToken();
//   } catch (err) {
//     const msg = String(err?.message || "").toLowerCase();
//     if (
//       msg.includes("invalid_grant") ||
//       msg.includes("invalid credentials") ||
//       msg.includes("revoked")
//     ) {
//       const e = new Error(
//         "Google Calendar refresh token is invalid or revoked. Ask the provider to reconnect their calendar."
//       );
//       e.code = "GOOGLE_AUTH_REVOKED";
//       throw e;
//     }
//     throw err;
//   }

//   return google.calendar({ version: "v3", auth: oauth2Client });
// };

// // ---------------------------------------------------------------------------
// // Build the event body — same shape for create and update.
// // ---------------------------------------------------------------------------

// const buildEventBody = ({ business, service, booking }) => {
//   const dateKey = booking.date || booking.dateKey;
//   const startMinute = Number.isInteger(booking.startMinute)
//     ? booking.startMinute
//     : null;
//   const endMinute = Number.isInteger(booking.endMinute) ? booking.endMinute : null;
//   const timezone =
//     business?.timezone || booking.timezone || "Africa/Kigali";

//   if (!dateKey || startMinute === null || endMinute === null) {
//     throw new Error(
//       "Cannot build calendar event without dateKey and start/end minutes"
//     );
//   }

//   const startIso = toGoogleDateTime(dateKey, startMinute, timezone);
//   const endIso = toGoogleDateTime(dateKey, endMinute, timezone);
//   if (!startIso || !endIso) {
//     throw new Error("Failed to compute ISO times for calendar event");
//   }

//   const description = [
//     `Customer: ${booking.customerName}`,
//     `Email: ${booking.customerEmail}`,
//     booking.customerPhone ? `Phone: ${booking.customerPhone}` : "",
//     booking.notes ? `Notes: ${booking.notes}` : "",
//   ]
//     .filter(Boolean)
//     .join("\n");

//   return {
//     summary: `${service?.name || booking.serviceName} - ${
//       booking.customerName
//     }`,
//     description,
//     location: business?.address || business?.businessAddress || undefined,
//     start: {
//       dateTime: startIso,
//       timeZone: timezone,
//     },
//     end: {
//       dateTime: endIso,
//       timeZone: timezone,
//     },
//     attendees: [
//       { email: booking.customerEmail, displayName: booking.customerName },
//     ],
//     reminders: {
//       useDefault: false,
//       overrides: [
//         { method: "email", minutes: 24 * 60 },
//         { method: "popup", minutes: 30 },
//       ],
//     },
//   };
// };

// // ---------------------------------------------------------------------------
// // Create a calendar event. Idempotent-ish: if booking.googleEventId is set,
// // re-fetch that event and return it instead of creating a duplicate.
// // ---------------------------------------------------------------------------

// export const createBookingCalendarEvent = async ({
//   business,
//   service,
//   booking,
// }) => {
//   const customerCalendarUrl = buildCustomerCalendarUrl({
//     business,
//     service,
//     booking,
//   });

//   // If already created (e.g. retry), don't create a duplicate
//   if (booking.googleEventId) {
//     return {
//       googleEventId: booking.googleEventId,
//       customerCalendarUrl,
//       providerCalendarUrl: customerCalendarUrl,
//       error: null,
//     };
//   }

//   const calendar = await getCalendarForBusiness(business);
//   if (!calendar) {
//     // Not connected — just return the customer-side link, no error
//     return {
//       googleEventId: "",
//       customerCalendarUrl,
//       providerCalendarUrl: customerCalendarUrl,
//       error: null,
//     };
//   }

//   try {
//     const eventBody = buildEventBody({ business, service, booking });
//     const { data } = await calendar.events.insert({
//       calendarId: business.googleCalendarId || "primary",
//       requestBody: eventBody,
//       sendUpdates: "all",
//     });

//     return {
//       googleEventId: data.id || "",
//       customerCalendarUrl,
//       providerCalendarUrl: data.htmlLink || customerCalendarUrl,
//       error: null,
//     };
//   } catch (err) {
//     return {
//       googleEventId: booking.googleEventId || "",
//       customerCalendarUrl,
//       providerCalendarUrl: "",
//       error: err?.message || String(err),
//     };
//   }
// };

// // ---------------------------------------------------------------------------
// // Update an existing event. If the event no longer exists on Google's side,
// // re-create it (handles the "user deleted event manually" case).
// // ---------------------------------------------------------------------------

// export const updateBookingCalendarEvent = async ({
//   business,
//   service,
//   booking,
// }) => {
//   const customerCalendarUrl = buildCustomerCalendarUrl({
//     business,
//     service,
//     booking,
//   });

//   const calendar = await getCalendarForBusiness(business);
//   if (!calendar) {
//     return {
//       googleEventId: booking.googleEventId || "",
//       customerCalendarUrl,
//       providerCalendarUrl: customerCalendarUrl,
//       error: null,
//     };
//   }

//   if (!booking.googleEventId) {
//     return createBookingCalendarEvent({ business, service, booking });
//   }

//   try {
//     const eventBody = buildEventBody({ business, service, booking });
//     const { data } = await calendar.events.update({
//       calendarId: business.googleCalendarId || "primary",
//       eventId: booking.googleEventId,
//       requestBody: eventBody,
//       sendUpdates: "all",
//     });

//     return {
//       googleEventId: data.id || booking.googleEventId,
//       customerCalendarUrl,
//       providerCalendarUrl: data.htmlLink || customerCalendarUrl,
//       error: null,
//     };
//   } catch (err) {
//     const msg = String(err?.message || "").toLowerCase();
//     // Event deleted manually by provider → re-create
//     if (err?.code === 404 || msg.includes("not found")) {
//       return createBookingCalendarEvent({
//         business,
//         service,
//         booking: { ...booking, googleEventId: "" },
//       });
//     }
//     return {
//       googleEventId: booking.googleEventId || "",
//       customerCalendarUrl,
//       providerCalendarUrl: "",
//       error: err?.message || String(err),
//     };
//   }
// };

// // ---------------------------------------------------------------------------
// // Cancel an existing event. Never throws; returns a structured result.
// // ---------------------------------------------------------------------------

// export const cancelBookingCalendarEvent = async ({ business, booking }) => {
//   if (
//     !business?.googleCalendarConnected ||
//     !business?.googleRefreshToken ||
//     !booking?.googleEventId
//   ) {
//     return { cancelled: false, error: null, reason: "not_connected_or_no_event" };
//   }

//   const calendar = await getCalendarForBusiness(business);
//   if (!calendar) {
//     return { cancelled: false, error: null, reason: "not_connected" };
//   }

//   try {
//     await calendar.events.patch({
//       calendarId: business.googleCalendarId || "primary",
//       eventId: booking.googleEventId,
//       requestBody: { status: "cancelled" },
//       sendUpdates: "all",
//     });
//     return { cancelled: true, error: null };
//   } catch (err) {
//     const msg = String(err?.message || "").toLowerCase();
//     if (err?.code === 404 || msg.includes("not found")) {
//       return { cancelled: false, error: null, reason: "event_not_found" };
//     }
//     return { cancelled: false, error: err?.message || String(err) };
//   }
// };
import { google } from "googleapis";
import {
  buildCustomerCalendarUrl,
  toGoogleDateTime,
} from "./calendarLink.js";

// ---------------------------------------------------------------------------
// OAuth client
// ---------------------------------------------------------------------------

const getOAuthClient = () =>
  new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

/**
 * Build the OAuth URL. The `state` argument is opaque to us — the caller
 * (integrationController) passes a signed JWT. We just embed it verbatim.
 */
export const getGoogleAuthUrl = (state) => {
  const oauth2Client = getOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/calendar.events"],
    state: String(state),
  });
};

/**
 * Exchange the OAuth callback code for tokens.
 * Returns: { access_token?, refresh_token?, expiry_date?, ... }
 */
export const getGoogleTokens = async (code) => {
  const oauth2Client = getOAuthClient();
  const { tokens } = await oauth2Client.getToken(String(code));
  return tokens;
};

/**
 * Alias for backward compatibility — any file that imports
 * `exchangeCodeForTokens` keeps working.
 */
export const exchangeCodeForTokens = getGoogleTokens;

// ---------------------------------------------------------------------------
// Build an authorized calendar client that refreshes the access token.
// Returns null if the business hasn't connected a calendar.
// Throws GoogleAuthRevokedError if the refresh token is dead.
// ---------------------------------------------------------------------------

const getCalendarForBusiness = async (business) => {
  if (!business?.googleCalendarConnected || !business?.googleRefreshToken) {
    return null;
  }

  const oauth2Client = getOAuthClient();
  oauth2Client.setCredentials({ refresh_token: business.googleRefreshToken });

  try {
    await oauth2Client.getAccessToken();
  } catch (err) {
    const msg = String(err?.message || "").toLowerCase();
    if (
      msg.includes("invalid_grant") ||
      msg.includes("invalid credentials") ||
      msg.includes("revoked")
    ) {
      const e = new Error(
        "Google Calendar refresh token is invalid or revoked. Ask the provider to reconnect their calendar."
      );
      e.code = "GOOGLE_AUTH_REVOKED";
      throw e;
    }
    throw err;
  }

  return google.calendar({ version: "v3", auth: oauth2Client });
};

// ---------------------------------------------------------------------------
// Build the event body — same shape for create and update.
// ---------------------------------------------------------------------------

const buildEventBody = ({ business, service, booking }) => {
  const dateKey = booking.date || booking.dateKey;
  const startMinute = Number.isInteger(booking.startMinute)
    ? booking.startMinute
    : null;
  const endMinute = Number.isInteger(booking.endMinute)
    ? booking.endMinute
    : null;
  const timezone = business?.timezone || booking.timezone || "Africa/Kigali";

  if (!dateKey || startMinute === null || endMinute === null) {
    throw new Error(
      "Cannot build calendar event without dateKey and start/end minutes"
    );
  }

  const startIso = toGoogleDateTime(dateKey, startMinute, timezone);
  const endIso = toGoogleDateTime(dateKey, endMinute, timezone);
  if (!startIso || !endIso) {
    throw new Error("Failed to compute ISO times for calendar event");
  }

  const description = [
    `Customer: ${booking.customerName}`,
    `Email: ${booking.customerEmail}`,
    booking.customerPhone ? `Phone: ${booking.customerPhone}` : "",
    booking.notes ? `Notes: ${booking.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    summary: `${service?.name || booking.serviceName} - ${
      booking.customerName
    }`,
    description,
    location: business?.address || business?.businessAddress || undefined,
    start: { dateTime: startIso, timeZone: timezone },
    end: { dateTime: endIso, timeZone: timezone },
    attendees: [
      { email: booking.customerEmail, displayName: booking.customerName },
    ],
    reminders: {
      useDefault: false,
      overrides: [
        { method: "email", minutes: 24 * 60 },
        { method: "popup", minutes: 30 },
      ],
    },
  };
};

// ---------------------------------------------------------------------------
// CREATE
// Idempotent: if booking.googleEventId is already set, do nothing.
// Returns { googleEventId, customerCalendarUrl, providerCalendarUrl, error }
// ---------------------------------------------------------------------------

export const createBookingCalendarEvent = async ({
  business,
  service,
  booking,
}) => {
  const customerCalendarUrl = buildCustomerCalendarUrl({
    business,
    service,
    booking,
  });

  if (booking.googleEventId) {
    return {
      googleEventId: booking.googleEventId,
      customerCalendarUrl,
      providerCalendarUrl: customerCalendarUrl,
      error: null,
    };
  }

  let calendar;
  try {
    calendar = await getCalendarForBusiness(business);
  } catch (err) {
    // Refresh-token revoked → return the customer URL but no event
    return {
      googleEventId: "",
      customerCalendarUrl,
      providerCalendarUrl: "",
      error: err?.message || String(err),
    };
  }

  if (!calendar) {
    return {
      googleEventId: "",
      customerCalendarUrl,
      providerCalendarUrl: customerCalendarUrl,
      error: null,
    };
  }

  try {
    const eventBody = buildEventBody({ business, service, booking });
    const { data } = await calendar.events.insert({
      calendarId: business.googleCalendarId || "primary",
      requestBody: eventBody,
      sendUpdates: "all",
    });

    return {
      googleEventId: data.id || "",
      customerCalendarUrl,
      providerCalendarUrl: data.htmlLink || customerCalendarUrl,
      error: null,
    };
  } catch (err) {
    return {
      googleEventId: "",
      customerCalendarUrl,
      providerCalendarUrl: "",
      error: err?.message || String(err),
    };
  }
};

// ---------------------------------------------------------------------------
// UPDATE
// If the event is gone on Google's side → recreate.
// If booking.googleEventId is empty → create.
// Returns same shape as create.
// ---------------------------------------------------------------------------

export const updateBookingCalendarEvent = async ({
  business,
  service,
  booking,
}) => {
  const customerCalendarUrl = buildCustomerCalendarUrl({
    business,
    service,
    booking,
  });

  let calendar;
  try {
    calendar = await getCalendarForBusiness(business);
  } catch (err) {
    return {
      googleEventId: booking.googleEventId || "",
      customerCalendarUrl,
      providerCalendarUrl: "",
      error: err?.message || String(err),
    };
  }

  if (!calendar) {
    return {
      googleEventId: booking.googleEventId || "",
      customerCalendarUrl,
      providerCalendarUrl: customerCalendarUrl,
      error: null,
    };
  }

  if (!booking.googleEventId) {
    return createBookingCalendarEvent({ business, service, booking });
  }

  try {
    const eventBody = buildEventBody({ business, service, booking });
    const { data } = await calendar.events.update({
      calendarId: business.googleCalendarId || "primary",
      eventId: booking.googleEventId,
      requestBody: eventBody,
      sendUpdates: "all",
    });

    return {
      googleEventId: data.id || booking.googleEventId,
      customerCalendarUrl,
      providerCalendarUrl: data.htmlLink || customerCalendarUrl,
      error: null,
    };
  } catch (err) {
    const msg = String(err?.message || "").toLowerCase();
    if (err?.code === 404 || msg.includes("not found")) {
      return createBookingCalendarEvent({
        business,
        service,
        booking: { ...booking, googleEventId: "" },
      });
    }
    return {
      googleEventId: booking.googleEventId || "",
      customerCalendarUrl,
      providerCalendarUrl: "",
      error: err?.message || String(err),
    };
  }
};

// ---------------------------------------------------------------------------
// CANCEL
// Never throws. Returns { cancelled, error, reason? }
// ---------------------------------------------------------------------------

export const cancelBookingCalendarEvent = async ({ business, booking }) => {
  if (
    !business?.googleCalendarConnected ||
    !business?.googleRefreshToken ||
    !booking?.googleEventId
  ) {
    return {
      cancelled: false,
      error: null,
      reason: "not_connected_or_no_event",
    };
  }

  let calendar;
  try {
    calendar = await getCalendarForBusiness(business);
  } catch (err) {
    return { cancelled: false, error: err?.message || String(err) };
  }

  if (!calendar) {
    return { cancelled: false, error: null, reason: "not_connected" };
  }

  try {
    await calendar.events.patch({
      calendarId: business.googleCalendarId || "primary",
      eventId: booking.googleEventId,
      requestBody: { status: "cancelled" },
      sendUpdates: "all",
    });
    return { cancelled: true, error: null };
  } catch (err) {
    const msg = String(err?.message || "").toLowerCase();
    if (err?.code === 404 || msg.includes("not found")) {
      return { cancelled: false, error: null, reason: "event_not_found" };
    }
    return { cancelled: false, error: err?.message || String(err) };
  }
};