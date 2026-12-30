
// import client from "./client";


// export const getServices = () => client.get("/services");

// /** GET /api/services/:id — fetch one service. */
// export const getService = (serviceId) => client.get(`/services/${serviceId}`);

// /** POST /api/services — create a service. */
// export const createService = (payload) => client.post("/services", payload);

// /** PUT /api/services/:id — update a service (full update). */
// export const updateService = (serviceId, payload) =>
//   client.put(`/services/${serviceId}`, payload);


// export const deleteService = (serviceId) =>
//   client.delete(`/services/${serviceId}`);

// /**
//  * PATCH /api/services/:id/status — change service status.
//  * Allowed statuses: draft | active | paused | archived
//  *
//  * @param {string} serviceId
//  * @param {"draft"|"active"|"paused"|"archived"} status
//  */
// export const updateServiceStatus = (serviceId, status) =>
//   client.patch(`/services/${serviceId}/status`, { status });

// export const addServiceMedia = (serviceId, payload) =>
//   client.post(`/services/${serviceId}/media`, payload);

// /** DELETE /api/services/:id/media/:mediaId — remove one media item. */
// export const removeServiceMedia = (serviceId, mediaId) =>
//   client.delete(`/services/${serviceId}/media/${mediaId}`);
// export const listPublicServices = (params = {}) =>
//   client.get("/public/services", { params });
// export const getPublicService = (serviceId) =>
//   client.get(`/public/services/${encodeURIComponent(serviceId)}`);
import client from "./client";

const encodeSegment = (value) =>
  encodeURIComponent(String(value ?? "").trim());

/** GET /api/services — list provider's services. */
export const getServices = (params = {}) => client.get("/services", { params });

/** Alias for callers expecting listServices(). */
export const listServices = getServices;

/** GET /api/services/:id — fetch one service. */
export const getService = (serviceId) =>
  client.get(`/services/${encodeSegment(serviceId)}`);

/** POST /api/services — create a service. */
export const createService = (payload) => client.post("/services", payload);

/** PUT /api/services/:id — update a service (full update). */
export const updateService = (serviceId, payload) =>
  client.put(`/services/${encodeSegment(serviceId)}`, payload);

/** DELETE /api/services/:id — delete a service. */
export const deleteService = (serviceId) =>
  client.delete(`/services/${encodeSegment(serviceId)}`);

/**
 * PATCH /api/services/:id/status — change service status.
 * Allowed statuses: draft | active | paused | archived
 */
export const updateServiceStatus = (serviceId, status) =>
  client.patch(`/services/${encodeSegment(serviceId)}/status`, { status });

/** POST /api/services/:id/media — attach media to a service. */
export const addServiceMedia = (serviceId, payload) =>
  client.post(`/services/${encodeSegment(serviceId)}/media`, payload);

/** DELETE /api/services/:id/media/:mediaId — remove one media item. */
export const removeServiceMedia = (serviceId, mediaId) =>
  client.delete(
    `/services/${encodeSegment(serviceId)}/media/${encodeSegment(mediaId)}`
  );

/** GET /api/public/services — browse active services publicly. */
export const listPublicServices = (params = {}) =>
  client.get("/public/services", { params });

/** GET /api/public/services/:id — view one active service publicly. */
export const getPublicService = (serviceId) =>
  client.get(`/public/services/${encodeSegment(serviceId)}`);