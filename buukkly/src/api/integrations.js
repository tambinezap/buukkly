import client from "./client";


export const getGoogleConnectUrl = () =>
  client.get("/integrations/google/connect");


export const getGoogleCalendarStatus = () =>
  client.get("/integrations/google/status");


export const disconnectGoogleCalendar = () =>
  client.post("/integrations/google/disconnect");

/**
 * GET /api/integrations/google/events
 * Preview the next N events on the provider's calendar.
 *
 * @param {number} [maxResults=10]  — clamped to 1–50 server-side
 */
export const getGoogleCalendarEvents = (maxResults = 10) =>
  client.get("/integrations/google/events", { params: { maxResults } });