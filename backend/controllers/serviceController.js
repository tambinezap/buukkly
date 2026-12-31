// import mongoose from "mongoose";
// import mongoose from "mongoose";
import Service, { ServiceCategory, ServiceMedia } from "../models/Service.js";

// // ------------------------------------------------------------------
// // Constants
// // ------------------------------------------------------------------
// const IS_PROD = process.env.NODE_ENV === "production";
// const DEFAULT_CURRENCY = process.env.DEFAULT_CURRENCY || "RWF";
// const MAX_MEDIA_PER_SERVICE = 10;

// const serverErrorMessage = (error) =>
//   IS_PROD ? "Server error" : error?.message || "Server error";

// const getUserId = (req) => req.user?.id || req.user?.userId;

// const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

// // ------------------------------------------------------------------
// // Helpers — shape incoming payloads into the Service schema
// // ------------------------------------------------------------------

// /**
//  * Validate and normalize the fields a client may send when creating/updating
//  * a service. Anything not in this allowlist is DROPPED — prevents a caller
//  * from injecting owner, createdBy, status, etc.
//  *
//  * @param {object} body
//  * @param {{ requireCore?: boolean, defaultStatus?: string }} opts
//  * @returns {{ value: object, error?: string }}
//  */
// const buildServicePayload = (body, opts = {}) => {
//   const { requireCore = true } = opts;
//   const value = {};

//   // ---- name ------------------------------------------------------------
//   if (body.name !== undefined) {
//     if (typeof body.name !== "string" || body.name.trim().length < 2) {
//       return { error: "name must be a string of at least 2 characters" };
//     }
//     value.name = body.name.trim();
//   } else if (requireCore) {
//     return { error: "name is required" };
//   }

//   // ---- description -----------------------------------------------------
//   if (body.description !== undefined) {
//     if (typeof body.description !== "string") {
//       return { error: "description must be a string" };
//     }
//     value.description = body.description.trim();
//   }

//   // ---- icon ------------------------------------------------------------
//   if (body.icon !== undefined) {
//     if (typeof body.icon !== "string") {
//       return { error: "icon must be a string" };
//     }
//     value.icon = body.icon;
//   }

//   // ---- category --------------------------------------------------------
//   if (body.category !== undefined) {
//     if (!isObjectId(body.category)) {
//       return { error: "category must be a valid ObjectId" };
//     }
//     value.category = body.category;
//   } else if (requireCore) {
//     return { error: "category is required" };
//   }

//   // ---- pricing ---------------------------------------------------------
//   if (body.pricing !== undefined) {
//     if (typeof body.pricing !== "object" || body.pricing === null) {
//       return { error: "pricing must be an object" };
//     }
//     const p = {};

//     if (body.pricing.amount !== undefined) {
//       if (!Number.isInteger(body.pricing.amount) || body.pricing.amount < 0) {
//         return { error: "pricing.amount must be a non-negative integer" };
//       }
//       p.amount = body.pricing.amount;
//     }
//     if (body.pricing.currency !== undefined) {
//       if (
//         typeof body.pricing.currency !== "string" ||
//         !/^[A-Za-z]{3}$/.test(body.pricing.currency)
//       ) {
//         return { error: "pricing.currency must be a 3-letter ISO code" };
//       }
//       p.currency = body.pricing.currency.toUpperCase();
//     }
//     if (body.pricing.isFrom !== undefined) {
//       p.isFrom = Boolean(body.pricing.isFrom);
//     }

//     value.pricing = p;
//   } else if (requireCore) {
//     return { error: "pricing is required" };
//   }

//   // ---- timing ----------------------------------------------------------
//   if (body.timing !== undefined) {
//     if (typeof body.timing !== "object" || body.timing === null) {
//       return { error: "timing must be an object" };
//     }
//     const t = {};

//     if (body.timing.durationMinutes !== undefined) {
//       if (
//         !Number.isInteger(body.timing.durationMinutes) ||
//         body.timing.durationMinutes < 5
//       ) {
//         return { error: "timing.durationMinutes must be an integer ≥ 5" };
//       }
//       t.durationMinutes = body.timing.durationMinutes;
//     }
//     if (body.timing.bufferBeforeMinutes !== undefined) {
//       if (
//         !Number.isInteger(body.timing.bufferBeforeMinutes) ||
//         body.timing.bufferBeforeMinutes < 0
//       ) {
//         return { error: "timing.bufferBeforeMinutes must be a non-negative integer" };
//       }
//       t.bufferBeforeMinutes = body.timing.bufferBeforeMinutes;
//     }
//     if (body.timing.bufferAfterMinutes !== undefined) {
//       if (
//         !Number.isInteger(body.timing.bufferAfterMinutes) ||
//         body.timing.bufferAfterMinutes < 0
//       ) {
//         return { error: "timing.bufferAfterMinutes must be a non-negative integer" };
//       }
//       t.bufferAfterMinutes = body.timing.bufferAfterMinutes;
//     }
//     if (body.timing.maxBookingsPerSlot !== undefined) {
//       if (
//         !Number.isInteger(body.timing.maxBookingsPerSlot) ||
//         body.timing.maxBookingsPerSlot < 1
//       ) {
//         return { error: "timing.maxBookingsPerSlot must be an integer ≥ 1" };
//       }
//       t.maxBookingsPerSlot = body.timing.maxBookingsPerSlot;
//     }

//     value.timing = t;
//   } else if (requireCore) {
//     return { error: "timing is required" };
//   }

//   // ---- status ----------------------------------------------------------
//   // Clients may set status only via explicit transitions handled below,
//   // never directly through update. For create, allow draft/active only.
//   if (body.status !== undefined) {
//     if (!["draft", "active"].includes(body.status)) {
//       return { error: "status can only be 'draft' or 'active' on this endpoint" };
//     }
//     value.status = body.status;
//   }

//   return { value };
// };

// // ------------------------------------------------------------------
// // POST /api/services   (protected — provider only)
// // Create a new service for the authenticated user
// // ------------------------------------------------------------------
// export const createService = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     const { value, error } = buildServicePayload(req.body || {});
//     if (error) return res.status(400).json({ message: error });

//     // Category must exist and be active
//     const category = await ServiceCategory.findById(value.category);
//     if (!category || !category.isActive) {
//       return res.status(400).json({ message: "Invalid or inactive category" });
//     }

//     const service = await Service.create({
//       owner: userId,
//       createdBy: userId,
//       status: value.status || "draft",
//       ...value,
//       pricing: {
//         currency: DEFAULT_CURRENCY,
//         isFrom: false,
//         ...value.pricing,
//       },
//       timing: {
//         bufferBeforeMinutes: 0,
//         bufferAfterMinutes: 0,
//         maxBookingsPerSlot: 1,
//         ...value.timing,
//       },
//     });

//     return res.status(201).json({ message: "Service created", service });
//   } catch (err) {
//     if (err?.name === "ValidationError") {
//       const first = Object.values(err.errors)[0];
//       return res
//         .status(400)
//         .json({ message: first?.message || "Invalid service data" });
//     }
//     if (err?.code === 11000) {
//       return res
//         .status(409)
//         .json({ message: "A service with this slug already exists for you" });
//     }
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // GET /api/services   (protected — provider only)
// // List the authenticated user's services (excludes archived by default)
// // ------------------------------------------------------------------
// export const listServices = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     // ?includeArchived=true to see everything
//     const includeArchived =
//       String(req.query.includeArchived).toLowerCase() === "true";

//     const filter = { owner: userId };
//     if (!includeArchived) filter.status = { $ne: "archived" };

//     const services = await Service.find(filter)
//       .populate("category", "slug name icon")
//       .populate("media", "url thumbnailUrl isCover sortOrder")
//       .sort({ status: 1, createdAt: -1 });

//     return res.json({ services });
//   } catch (err) {
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // GET /api/services/:id   (protected — owner only)
// // Fetch a single service owned by the caller
// // ------------------------------------------------------------------
// export const getService = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     if (!isObjectId(req.params.id)) {
//       return res.status(400).json({ message: "Invalid service id" });
//     }

//     const service = await Service.findOne({
//       _id: req.params.id,
//       owner: userId,
//     })
//       .populate("category", "slug name icon")
//       .populate("media", "url thumbnailUrl isCover sortOrder isActive");

//     if (!service) return res.status(404).json({ message: "Service not found" });

//     return res.json({ service });
//   } catch (err) {
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // PUT /api/services/:id   (protected — owner only)
// // Update own service. Cannot change owner, createdBy, or bypass status rules.
// // ------------------------------------------------------------------
// export const updateService = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     if (!isObjectId(req.params.id)) {
//       return res.status(400).json({ message: "Invalid service id" });
//     }

//     const { value, error } = buildServicePayload(req.body || {}, {
//       requireCore: false,
//     });
//     if (error) return res.status(400).json({ message: error });

//     if (Object.keys(value).length === 0) {
//       return res.status(400).json({ message: "No updatable fields provided" });
//     }

//     // If category is being changed, validate it exists and is active
//     if (value.category) {
//       const category = await ServiceCategory.findById(value.category);
//       if (!category || !category.isActive) {
//         return res.status(400).json({ message: "Invalid or inactive category" });
//       }
//     }

//     // Flatten nested pricing/timing into dotted paths so we don't wipe
//     // existing values when the client only sends a partial update.
//     const $set = { updatedBy: userId };
//     for (const [k, v] of Object.entries(value)) {
//       if (k === "pricing" || k === "timing") {
//         for (const [subK, subV] of Object.entries(v)) {
//           $set[`${k}.${subK}`] = subV;
//         }
//       } else {
//         $set[k] = v;
//       }
//     }

//     // Owner-scoped filter → a user CANNOT update another user's service
//     const service = await Service.findOneAndUpdate(
//       { _id: req.params.id, owner: userId, status: { $ne: "archived" } },
//       { $set },
//       { new: true, runValidators: true }
//     );

//     if (!service) {
//       return res
//         .status(404)
//         .json({ message: "Service not found or not owned by you" });
//     }

//     return res.json({ message: "Service updated", service });
//   } catch (err) {
//     if (err?.name === "ValidationError") {
//       const first = Object.values(err.errors)[0];
//       return res
//         .status(400)
//         .json({ message: first?.message || "Invalid service data" });
//     }
//     if (err?.code === 11000) {
//       return res
//         .status(409)
//         .json({ message: "A service with this slug already exists for you" });
//     }
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // PATCH /api/services/:id/status   (protected — owner only)
// // Controlled status transitions:
// //   draft  → active
// //   active → paused | archived
// //   paused → active | archived
// //   archived → (terminal — cannot be reactivated)
// // ------------------------------------------------------------------
// export const updateServiceStatus = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     if (!isObjectId(req.params.id)) {
//       return res.status(400).json({ message: "Invalid service id" });
//     }

//     const { status } = req.body || {};
//     if (!["draft", "active", "paused", "archived"].includes(status)) {
//       return res.status(400).json({ message: "Invalid status value" });
//     }

//     const service = await Service.findOne({
//       _id: req.params.id,
//       owner: userId,
//     });
//     if (!service) {
//       return res.status(404).json({ message: "Service not found" });
//     }

//     const allowed = {
//       draft: ["active", "archived"],
//       active: ["paused", "archived"],
//       paused: ["active", "archived"],
//       archived: [],
//     };
//     if (!allowed[service.status]?.includes(status)) {
//       return res.status(400).json({
//         message: `Cannot transition from '${service.status}' to '${status}'`,
//       });
//     }

//     service.status = status;
//     service.updatedBy = userId;
//     if (status === "archived") service.archivedAt = new Date();
//     await service.save();

//     return res.json({ message: `Service ${status}`, service });
//   } catch (err) {
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // DELETE /api/services/:id   (protected — owner only)
// // Soft-delete: marks status='archived'. Keeps bookings/media intact.
// // ------------------------------------------------------------------
// export const archiveService = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     if (!isObjectId(req.params.id)) {
//       return res.status(400).json({ message: "Invalid service id" });
//     }

//     const service = await Service.findOneAndUpdate(
//       { _id: req.params.id, owner: userId, status: { $ne: "archived" } },
//       {
//         $set: {
//           status: "archived",
//           archivedAt: new Date(),
//           updatedBy: userId,
//         },
//       },
//       { new: true }
//     );

//     if (!service) {
//       return res
//         .status(404)
//         .json({ message: "Service not found or already archived" });
//     }

//     return res.json({ message: "Service archived", service });
//   } catch (err) {
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // POST /api/services/:id/media   (protected — owner only)
// // Attach an image to a service. Enforces owner and MAX_MEDIA_PER_SERVICE.
// // ------------------------------------------------------------------
// export const addServiceMedia = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     if (!isObjectId(req.params.id)) {
//       return res.status(400).json({ message: "Invalid service id" });
//     }

//     const { url, thumbnailUrl, altText, isCover, sortOrder } = req.body || {};
//     if (typeof url !== "string" || !url.trim()) {
//       return res.status(400).json({ message: "url is required" });
//     }

//     // Confirm ownership before allowing media attach
//     const service = await Service.findOne({
//       _id: req.params.id,
//       owner: userId,
//       status: { $ne: "archived" },
//     });
//     if (!service) {
//       return res.status(404).json({ message: "Service not found" });
//     }

//     if (service.media.length >= MAX_MEDIA_PER_SERVICE) {
//       return res.status(400).json({
//         message: `You can attach up to ${MAX_MEDIA_PER_SERVICE} media per service`,
//       });
//     }

//     // If marking cover, unset previous cover
//     if (isCover) {
//       await ServiceMedia.updateMany(
//         { serviceId: service._id, isCover: true },
//         { $set: { isCover: false } }
//       );
//     }

//     const media = await ServiceMedia.create({
//       serviceId: service._id,
//       ownerId: userId,
//       url: url.trim(),
//       thumbnailUrl: (thumbnailUrl || "").trim(),
//       altText: (altText || "").trim(),
//       isCover: Boolean(isCover),
//       sortOrder: Number.isInteger(sortOrder) ? sortOrder : 100,
//     });

//     service.media.push(media._id);
//     service.updatedBy = userId;
//     await service.save();

//     return res.status(201).json({ message: "Media added", media, service });
//   } catch (err) {
//     if (err?.name === "ValidationError") {
//       const first = Object.values(err.errors)[0];
//       return res
//         .status(400)
//         .json({ message: first?.message || "Invalid media data" });
//     }
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

// // ------------------------------------------------------------------
// // DELETE /api/services/:id/media/:mediaId   (protected — owner only)
// // Soft-delete a media item, remove reference from service
// // ------------------------------------------------------------------
// export const removeServiceMedia = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     if (!userId) return res.status(401).json({ message: "Not authorized" });

//     const { id, mediaId } = req.params;
//     if (!isObjectId(id) || !isObjectId(mediaId)) {
//       return res.status(400).json({ message: "Invalid id(s)" });
//     }

//     const service = await Service.findOne({ _id: id, owner: userId });
//     if (!service) return res.status(404).json({ message: "Service not found" });

//     const media = await ServiceMedia.findOneAndUpdate(
//       { _id: mediaId, serviceId: service._id, ownerId: userId, isActive: true },
//       { $set: { isActive: false } },
//       { new: true }
//     );
//     if (!media) {
//       return res.status(404).json({ message: "Media not found" });
//     }

//     service.media = service.media.filter(
//       (m) => String(m) !== String(mediaId)
//     );
//     service.updatedBy = userId;
//     await service.save();

//     return res.json({ message: "Media removed", service });
//   } catch (err) {
//     return res.status(500).json({ message: serverErrorMessage(err) });
//   }
// };

import mongoose from "mongoose";
import Service, { ServiceCategory, ServiceMedia } from "../models/Service.js";

// ------------------------------------------------------------------
// Constants
// ------------------------------------------------------------------
const IS_PROD = process.env.NODE_ENV === "production";
const DEFAULT_CURRENCY = process.env.DEFAULT_CURRENCY || "RWF";
const MAX_MEDIA_PER_SERVICE = 10;

const serverErrorMessage = (error) =>
  IS_PROD ? "Server error" : error?.message || "Server error";

const getUserId = (req) => req.user?.id || req.user?.userId;

const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

// ------------------------------------------------------------------
// Helpers — shape incoming payloads into the Service schema
// ------------------------------------------------------------------

const buildServicePayload = (body, opts = {}) => {
  const { requireCore = true } = opts;
  const value = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length < 2) {
      return { error: "name must be a string of at least 2 characters" };
    }
    value.name = body.name.trim();
  } else if (requireCore) {
    return { error: "name is required" };
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      return { error: "description must be a string" };
    }
    value.description = body.description.trim();
  }

  if (body.icon !== undefined) {
    if (typeof body.icon !== "string") {
      return { error: "icon must be a string" };
    }
    value.icon = body.icon;
  }

  if (body.category !== undefined) {
    if (!isObjectId(body.category)) {
      return { error: "category must be a valid ObjectId" };
    }
    value.category = body.category;
  } else if (requireCore) {
    return { error: "category is required" };
  }

  if (body.pricing !== undefined) {
    if (typeof body.pricing !== "object" || body.pricing === null) {
      return { error: "pricing must be an object" };
    }
    const p = {};
    if (body.pricing.amount !== undefined) {
      if (!Number.isInteger(body.pricing.amount) || body.pricing.amount < 0) {
        return { error: "pricing.amount must be a non-negative integer" };
      }
      p.amount = body.pricing.amount;
    }
    if (body.pricing.currency !== undefined) {
      if (
        typeof body.pricing.currency !== "string" ||
        !/^[A-Za-z]{3}$/.test(body.pricing.currency)
      ) {
        return { error: "pricing.currency must be a 3-letter ISO code" };
      }
      p.currency = body.pricing.currency.toUpperCase();
    }
    if (body.pricing.isFrom !== undefined) {
      p.isFrom = Boolean(body.pricing.isFrom);
    }
    value.pricing = p;
  } else if (requireCore) {
    return { error: "pricing is required" };
  }

  if (body.timing !== undefined) {
    if (typeof body.timing !== "object" || body.timing === null) {
      return { error: "timing must be an object" };
    }
    const t = {};
    if (body.timing.durationMinutes !== undefined) {
      if (
        !Number.isInteger(body.timing.durationMinutes) ||
        body.timing.durationMinutes < 5
      ) {
        return { error: "timing.durationMinutes must be an integer ≥ 5" };
      }
      t.durationMinutes = body.timing.durationMinutes;
    }
    if (body.timing.bufferBeforeMinutes !== undefined) {
      if (
        !Number.isInteger(body.timing.bufferBeforeMinutes) ||
        body.timing.bufferBeforeMinutes < 0
      ) {
        return { error: "timing.bufferBeforeMinutes must be a non-negative integer" };
      }
      t.bufferBeforeMinutes = body.timing.bufferBeforeMinutes;
    }
    if (body.timing.bufferAfterMinutes !== undefined) {
      if (
        !Number.isInteger(body.timing.bufferAfterMinutes) ||
        body.timing.bufferAfterMinutes < 0
      ) {
        return { error: "timing.bufferAfterMinutes must be a non-negative integer" };
      }
      t.bufferAfterMinutes = body.timing.bufferAfterMinutes;
    }
    if (body.timing.maxBookingsPerSlot !== undefined) {
      if (
        !Number.isInteger(body.timing.maxBookingsPerSlot) ||
        body.timing.maxBookingsPerSlot < 1
      ) {
        return { error: "timing.maxBookingsPerSlot must be an integer ≥ 1" };
      }
      t.maxBookingsPerSlot = body.timing.maxBookingsPerSlot;
    }
    value.timing = t;
  } else if (requireCore) {
    return { error: "timing is required" };
  }

  if (body.status !== undefined) {
    if (!["draft", "active"].includes(body.status)) {
      return { error: "status can only be 'draft' or 'active' on this endpoint" };
    }
    value.status = body.status;
  }

  return { value };
};

// ------------------------------------------------------------------
// POST /api/services
// ------------------------------------------------------------------
export const createService = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const { value, error } = buildServicePayload(req.body || {});
    if (error) return res.status(400).json({ message: error });

    const category = await ServiceCategory.findById(value.category);
    if (!category || !category.isActive) {
      return res.status(400).json({ message: "Invalid or inactive category" });
    }

    const service = await Service.create({
      owner: userId,
      createdBy: userId,
      status: value.status || "draft",
      ...value,
      pricing: {
        currency: DEFAULT_CURRENCY,
        isFrom: false,
        ...value.pricing,
      },
      timing: {
        bufferBeforeMinutes: 0,
        bufferAfterMinutes: 0,
        maxBookingsPerSlot: 1,
        ...value.timing,
      },
    });

    return res.status(201).json({ message: "Service created", service });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid service data" });
    }
    if (err?.code === 11000) {
      return res
        .status(409)
        .json({ message: "A service with this slug already exists for you" });
    }
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

// ------------------------------------------------------------------
// GET /api/services
// ------------------------------------------------------------------
export const listServices = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const includeArchived =
      String(req.query.includeArchived).toLowerCase() === "true";

    const filter = { owner: userId };
    if (!includeArchived) filter.status = { $ne: "archived" };

    const services = await Service.find(filter)
      .populate("category", "slug name icon")
      .populate("media", "url thumbnailUrl isCover sortOrder")
      .sort({ status: 1, createdAt: -1 });

    return res.json({ services });
  } catch (err) {
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

// ------------------------------------------------------------------
// GET /api/services/:id
// ------------------------------------------------------------------
export const getService = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
    })
      .populate("category", "slug name icon")
      .populate("media", "url thumbnailUrl isCover sortOrder isActive");

    if (!service) return res.status(404).json({ message: "Service not found" });

    return res.json({ service });
  } catch (err) {
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

// ------------------------------------------------------------------
// PUT /api/services/:id
// ------------------------------------------------------------------
export const updateService = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const { value, error } = buildServicePayload(req.body || {}, {
      requireCore: false,
    });
    if (error) return res.status(400).json({ message: error });

    if (Object.keys(value).length === 0) {
      return res.status(400).json({ message: "No updatable fields provided" });
    }

    if (value.category) {
      const category = await ServiceCategory.findById(value.category);
      if (!category || !category.isActive) {
        return res.status(400).json({ message: "Invalid or inactive category" });
      }
    }

    const $set = { updatedBy: userId };
    for (const [k, v] of Object.entries(value)) {
      if (k === "pricing" || k === "timing") {
        for (const [subK, subV] of Object.entries(v)) {
          $set[`${k}.${subK}`] = subV;
        }
      } else {
        $set[k] = v;
      }
    }

    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, owner: userId, status: { $ne: "archived" } },
      { $set },
      { new: true, runValidators: true }
    );

    if (!service) {
      return res
        .status(404)
        .json({ message: "Service not found or not owned by you" });
    }

    return res.json({ message: "Service updated", service });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid service data" });
    }
    if (err?.code === 11000) {
      return res
        .status(409)
        .json({ message: "A service with this slug already exists for you" });
    }
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

// ------------------------------------------------------------------
// PATCH /api/services/:id/status
// ------------------------------------------------------------------
export const updateServiceStatus = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const { status } = req.body || {};
    if (!["draft", "active", "paused", "archived"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
    });
    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    const allowed = {
      draft: ["active", "archived"],
      active: ["paused", "archived"],
      paused: ["active", "archived"],
      archived: [],
    };
    if (!allowed[service.status]?.includes(status)) {
      return res.status(400).json({
        message: `Cannot transition from '${service.status}' to '${status}'`,
      });
    }

    service.status = status;
    service.updatedBy = userId;
    if (status === "archived") service.archivedAt = new Date();
    await service.save();

    return res.json({ message: `Service ${status}`, service });
  } catch (err) {
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

export const deleteService = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    // ---- 1) Ownership check ----
    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
    });
    if (!service) {
      return res
        .status(404)
        .json({ message: "Service not found or not owned by you" });
    }

    // ---- 2) Booking guard (safe even before Booking model exists) ----
    // If a `Booking` model is registered, refuse to delete a service that has
    // any non-terminal bookings. Once you add Booking.js, this "just works".
    if (mongoose.models.Booking) {
      const Booking = mongoose.models.Booking;
      const activeStatuses = ["pending", "confirmed"];
      const activeCount = await Booking.countDocuments({
        service: service._id,
        status: { $in: activeStatuses },
      });
      if (activeCount > 0) {
        return res.status(409).json({
          message:
            "Cannot delete: this service has active bookings. Cancel or complete them first, or pause the service instead.",
          activeBookings: activeCount,
        });
      }
    }

    // ---- 3) Audit log (server-side only; not persisted if you don't want it) ----
    console.log(
      `[service.delete] id=${service._id} owner=${userId} name="${service.name}" at=${new Date().toISOString()}`
    );

    // ---- 4) Delete related media ----
    const mediaResult = await ServiceMedia.deleteMany({
      serviceId: service._id,
    });

    // ---- 5) Delete the service ----
    const deleteResult = await Service.deleteOne({ _id: service._id });

    return res.json({
      message: "Service deleted permanently",
      serviceId: service._id,
      deleted: {
        service: deleteResult.deletedCount === 1,
        mediaCount: mediaResult.deletedCount,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

// ------------------------------------------------------------------
// POST /api/services/:id/media
// ------------------------------------------------------------------
export const addServiceMedia = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const { url, thumbnailUrl, altText, isCover, sortOrder } = req.body || {};
    if (typeof url !== "string" || !url.trim()) return res.status(400).json({ message: "An image file is required" });
    const imageData = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(url);
    const secureUrl = /^https:\/\/[^\s]+$/i.test(url);
    if (!imageData && !secureUrl) return res.status(400).json({ message: "Upload a PNG, JPG or WebP image" });
    if (imageData && url.length > 4200000) return res.status(413).json({ message: "Each image must be 3 MB or smaller" });

    const service = await Service.findOne({
      _id: req.params.id,
      owner: userId,
      status: { $ne: "archived" },
    });
    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    if (service.media.length >= MAX_MEDIA_PER_SERVICE) {
      return res.status(400).json({
        message: `You can attach up to ${MAX_MEDIA_PER_SERVICE} media per service`,
      });
    }

    if (isCover) {
      await ServiceMedia.updateMany(
        { serviceId: service._id, isCover: true },
        { $set: { isCover: false } }
      );
    }

    const media = await ServiceMedia.create({
      serviceId: service._id,
      ownerId: userId,
      url: url.trim(),
      thumbnailUrl: (thumbnailUrl || "").trim(),
      altText: (altText || "").trim(),
      isCover: Boolean(isCover),
      sortOrder: Number.isInteger(sortOrder) ? sortOrder : 100,
    });

    service.media.push(media._id);
    service.updatedBy = userId;
    await service.save();

    return res.status(201).json({ message: "Media added", media, service });
  } catch (err) {
    if (err?.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid media data" });
    }
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};

// ------------------------------------------------------------------
// DELETE /api/services/:id/media/:mediaId
// ------------------------------------------------------------------
export const removeServiceMedia = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Not authorized" });

    const { id, mediaId } = req.params;
    if (!isObjectId(id) || !isObjectId(mediaId)) {
      return res.status(400).json({ message: "Invalid id(s)" });
    }

    const service = await Service.findOne({ _id: id, owner: userId });
    if (!service) return res.status(404).json({ message: "Service not found" });

    const media = await ServiceMedia.findOneAndUpdate(
      { _id: mediaId, serviceId: service._id, ownerId: userId, isActive: true },
      { $set: { isActive: false } },
      { new: true }
    );
    if (!media) {
      return res.status(404).json({ message: "Media not found" });
    }

    service.media = service.media.filter((m) => String(m) !== String(mediaId));
    service.updatedBy = userId;
    await service.save();

    return res.json({ message: "Media removed", service });
  } catch (err) {
    return res.status(500).json({ message: serverErrorMessage(err) });
  }
};