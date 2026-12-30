import mongoose from "mongoose";
import Service from "../models/Service.js";
import User from "../models/User.js";
import { toPublicBusiness } from "../utils/slotHelpers.js";

const IS_PROD = process.env.NODE_ENV === "production";
const safeErr = (e) => (IS_PROD ? "Server error" : e?.message || "Server error");
const isOid = (v) => mongoose.Types.ObjectId.isValid(String(v));

/* ============================================================
 * Public service catalog
 *
 * Only `status: "active"` services are visible. `draft`/`paused`/`archived`
 * services never appear — a provider hasn't published them yet.
 *
 * Every response includes the provider's public fields (name, businessName,
 * slug, brandTheme, brandAccent, timezone) so the customer can see who
 * offers the service without a second API call.
 * ============================================================ */

const PUBLIC_PROVIDER_FIELDS =
  "name slug businessName businessDescription brandTheme brandAccent timezone";

const PUBLIC_SERVICE_FIELDS =
  "name slug description icon pricing timing media category status createdAt";

const publicServiceProjection = (service) => {
  if (!service) return null;
  const s = service.toObject ? service.toObject() : service;
  return {
    _id: s._id,
    name: s.name,
    slug: s.slug,
    description: s.description || "",
    icon: s.icon || "C1.png",
    pricing: s.pricing
      ? {
          amount: Number(s.pricing.amount || 0),
          currency: (s.pricing.currency || "RWF").toUpperCase(),
          isFrom: Boolean(s.pricing.isFrom),
        }
      : { amount: 0, currency: "RWF", isFrom: false },
    timing: s.timing
      ? {
          durationMinutes: Number(s.timing.durationMinutes || 0),
          bufferBeforeMinutes: Number(s.timing.bufferBeforeMinutes || 0),
          bufferAfterMinutes: Number(s.timing.bufferAfterMinutes || 0),
          maxBookingsPerSlot: Number(s.timing.maxBookingsPerSlot || 1),
        }
      : null,
    category: s.category
      ? {
          _id: s.category._id,
          slug: s.category.slug,
          name: s.category.name,
          icon: s.category.icon || "C1.png",
        }
      : null,
    media: Array.isArray(s.media)
      ? s.media.map((m) => ({
          _id: m._id,
          url: m.url,
          thumbnailUrl: m.thumbnailUrl || "",
          sortOrder: Number(m.sortOrder || 0),
          isCover: Boolean(m.isCover),
        }))
      : [],
    status: s.status,
    createdAt: s.createdAt,
  };
};

/* ============================================================
 * GET /api/public/services
 *
 * Public list of ALL active services across all providers.
 * Supports filtering:
 *   ?category=skincare          — filter by category slug
 *   ?provider=<slug>            — filter to one provider
 *   ?q=<search term>            — case-insensitive name/description match
 *   ?minPrice=, ?maxPrice=      — price range in minor units
 *   ?sort=recent|price_asc|price_desc|name
 *   ?limit=20                   — 1..100 (default 20)
 *   ?page=1                     — 1-indexed (default 1)
 *
 * Response:
 *   {
 *     services: [...publicServiceProjection + provider: publicBusiness...],
 *     pagination: { total, page, limit, pages, hasMore },
 *     filters: { category, provider, q, minPrice, maxPrice, sort }
 *   }
 * ============================================================ */
export const listPublicServices = async (req, res) => {
  try {
    const {
      category,
      provider,
      q,
      minPrice,
      maxPrice,
      sort,
      page: pageRaw,
      limit: limitRaw,
    } = req.query || {};

    const page = Math.max(1, Number(pageRaw) || 1);
    const limit = Math.min(100, Math.max(1, Number(limitRaw) || 20));
    const skip = (page - 1) * limit;

    // ---- Build filter ----
    const filter = { status: "active" };

    if (category) {
      // category is a slug — resolve to _id
      const cat = await mongoose
        .model("ServiceCategory")
        .findOne({ slug: String(category).toLowerCase().trim() })
        .select("_id");
      if (!cat) {
        return res.json({
          services: [],
          pagination: { total: 0, page, limit, pages: 0, hasMore: false },
          filters: { category, provider, q, minPrice, maxPrice, sort },
        });
      }
      filter.category = cat._id;
    }

    // provider slug → provider _id
    let providerId = null;
    if (provider) {
      const normalizedSlug = String(provider).toLowerCase().trim();
      const providerUser = await User.findOne({
        $or: [{ slug: normalizedSlug }, { slugHistory: normalizedSlug }],
      }).select("_id");
      if (!providerUser) {
        return res.json({
          services: [],
          pagination: { total: 0, page, limit, pages: 0, hasMore: false },
          filters: { category, provider, q, minPrice, maxPrice, sort },
        });
      }
      providerId = providerUser._id;
      filter.owner = providerId;
    }

    if (q && String(q).trim()) {
      const term = String(q).trim().slice(0, 100);
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter = {};
      if (minPrice !== undefined && Number.isFinite(Number(minPrice))) {
        priceFilter.$gte = Math.max(0, Math.floor(Number(minPrice)));
      }
      if (maxPrice !== undefined && Number.isFinite(Number(maxPrice))) {
        priceFilter.$lte = Math.max(0, Math.floor(Number(maxPrice)));
      }
      if (Object.keys(priceFilter).length > 0) {
        filter["pricing.amount"] = priceFilter;
      }
    }

    // ---- Sort ----
    let sortSpec = { createdAt: -1 };
    switch (String(sort || "").toLowerCase()) {
      case "price_asc":
        sortSpec = { "pricing.amount": 1 };
        break;
      case "price_desc":
        sortSpec = { "pricing.amount": -1 };
        break;
      case "name":
        sortSpec = { name: 1 };
        break;
      case "recent":
      default:
        sortSpec = { createdAt: -1 };
    }

    // ---- Query services ----
    const [total, services] = await Promise.all([
      Service.countDocuments(filter),
      Service.find(filter)
        .select(PUBLIC_SERVICE_FIELDS)
        .populate("category", "slug name icon")
        .populate("media", "url thumbnailUrl isCover sortOrder")
        .populate("owner", PUBLIC_PROVIDER_FIELDS)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    // ---- Shape response ----
    const shaped = services.map((s) => {
      const { owner, ...rest } = s;
      return {
        ...publicServiceProjection(rest),
        // owner is the provider — never expose email/payouts/google fields
        provider: owner ? toPublicBusiness(owner) : null,
      };
    });

    return res.json({
      services: shaped,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
        hasMore: skip + shaped.length < total,
      },
      filters: {
        category: category || null,
        provider: provider || null,
        q: q || null,
        minPrice: minPrice ? Number(minPrice) : null,
        maxPrice: maxPrice ? Number(maxPrice) : null,
        sort: sort || "recent",
      },
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

/* ============================================================
 * GET /api/public/services/:id
 *
 * Public single-service view. Returns the service + its provider +
 * the provider's *other* active services (useful for "other services
 * by this provider" section on the booking page).
 *
 * Does NOT require the provider slug — works with just the service id.
 *
 * Response:
 *   {
 *     service: { ...publicServiceProjection, provider: publicBusiness },
 *     otherServices: [...same shape, from the same provider],
 *   }
 * ============================================================ */
export const getPublicService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isOid(id)) {
      return res.status(400).json({ message: "Invalid service id" });
    }

    const service = await Service.findOne({ _id: id, status: "active" })
      .select(PUBLIC_SERVICE_FIELDS)
      .populate("category", "slug name icon")
      .populate("media", "url thumbnailUrl isCover sortOrder")
      .populate("owner", PUBLIC_PROVIDER_FIELDS)
      .lean();

    if (!service) {
      // Important — if the service exists but is draft/paused/archived,
      // still return 404 (do not leak existence to the public).
      return res.status(404).json({ message: "Service not found" });
    }

    const { owner, ...rest } = service;

    const shaped = {
      ...publicServiceProjection(rest),
      provider: owner ? toPublicBusiness(owner) : null,
    };

    // ---- Provider's other active services (max 6) ----
    let otherServices = [];
    if (owner?._id) {
      otherServices = await Service.find({
        owner: owner._id,
        status: "active",
        _id: { $ne: service._id },
      })
        .select(PUBLIC_SERVICE_FIELDS)
        .populate("category", "slug name icon")
        .populate("media", "url thumbnailUrl isCover sortOrder")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean();

      otherServices = otherServices.map((s) => publicServiceProjection(s));
    }

    return res.json({
      service: shaped,
      otherServices,
    });
  } catch (error) {
    return res.status(500).json({ message: safeErr(error) });
  }
};

/* ============================================================
 * GET /api/public/services/:id/slots?date=YYYY-MM-DD
 *
 * Optional — proxy to your existing slot computation. If you already
 * have GET /api/services/:id/slots in bookingRoutes.js, this is a
 * duplicate. Use only ONE of them. I'm including it here only so the
 * public service endpoint is fully self-contained for discovery pages.
 *
 * If you already have the bookingRoutes slot endpoint, DELETE this
 * function and route — the customer will hit the existing one.
 * ============================================================ */