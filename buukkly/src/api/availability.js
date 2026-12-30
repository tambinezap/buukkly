// import client from "./client";

// /** GET /services/:id/availability — fetch weekly availability for a service. */
// export const getServiceAvailability = (serviceId) =>
//   client.get(`/services/${serviceId}/availability`);

// /** PUT /services/:id/availability — save weekly availability for a service. */
// export const updateServiceAvailability = (serviceId, payload) =>
//   client.put(`/services/${serviceId}/availability`, payload);
import client from "./client";

/* ============================================================
 * Availability API — matches backend routes/availabilityRoutes.js
 *
 * All routes require `auth`. Endpoints:
 *   GET    /api/availability
 *   GET    /api/services/:id/availability
 *   PUT    /api/services/:id/availability
 *   GET    /api/services/:id/availability/overrides
 *   POST   /api/services/:id/availability/overrides
 *   DELETE /api/services/:id/availability/overrides/:dateKey
 * ============================================================ */

/** GET /api/availability — list all availability docs for the provider. */
export const listAvailability = () => client.get("/availability");

/** GET /api/services/:id/availability — fetch weekly availability for one service. */
export const getServiceAvailability = (serviceId) =>
  client.get(`/services/${serviceId}/availability`);


export const updateServiceAvailability = (serviceId, payload) =>
  client.put(`/services/${serviceId}/availability`, payload);

/* ---- Per-date overrides ---- */

/** GET /api/services/:id/availability/overrides — list override dates. */
export const listAvailabilityOverrides = (serviceId) =>
  client.get(`/services/${serviceId}/availability/overrides`);


export const upsertAvailabilityOverride = (serviceId, payload) =>
  client.post(`/services/${serviceId}/availability/overrides`, payload);

/** DELETE /api/services/:id/availability/overrides/:dateKey — remove an override. */
export const deleteAvailabilityOverride = (serviceId, dateKey) =>
  client.delete(`/services/${serviceId}/availability/overrides/${dateKey}`);