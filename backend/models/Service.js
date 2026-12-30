
import mongoose from "mongoose";

/**
 * @typedef {'draft'|'active'|'paused'|'archived'} ServiceStatus
 * @typedef {'RWF'|'INR'|'USD'|'EUR'|'KES'|'UGX'|'TZS'} SupportedCurrency
 */

/**
 * @typedef {Object} ServicePricing
 * @property {number} amount   Minor units (e.g. 500000 = 5,000.00 RWF). Integer.
 * @property {SupportedCurrency} currency
 * @property {boolean} isFrom  true → display "from 5,000" (variants may cost more)
 *
 * @typedef {Object} ServiceTiming
 * @property {number} durationMinutes      Active service time. Integer, ≥5.
 * @property {number} bufferBeforeMinutes  Blocked before the appointment. Default 0.
 * @property {number} bufferAfterMinutes   Blocked after the appointment. Default 0.
 * @property {number} maxBookingsPerSlot   How many customers at same start time. Default 1.
 */

const serviceCategorySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: [true, "Category slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, "Slug can only contain a-z, 0-9, and dashes"],
    },
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      maxlength: [80, "Category name must be ≤ 80 chars"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description must be ≤ 500 chars"],
    },
    icon: {
      // e.g. "C1.png" — matches your existing convention
      type: String,
      default: "C1.png",
    },
    sortOrder: {
      // Lower = appears first in lists
      type: Number,
      default: 100,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

serviceCategorySchema.index({ isActive: 1, sortOrder: 1 });

export const ServiceCategory =
  mongoose.models.ServiceCategory ||
  mongoose.model("ServiceCategory", serviceCategorySchema);

/**
 * @typedef {'image'|'video'} MediaKind
 */

const serviceMediaSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    ownerId: {
      // Denormalized for fast permission checks — must equal Service.owner
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    kind: {
      /** @type {MediaKind} */
      type: String,
      enum: ["image", "video"],
      default: "image",
    },
    url: {
      type: String,
      required: [true, "Media URL is required"],
      trim: true,
    },
    thumbnailUrl: {
      type: String,
      default: "",
      trim: true,
    },
    altText: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Alt text must be ≤ 200 chars"],
    },
    width: { type: Number, default: 0, min: 0 },
    height: { type: Number, default: 0, min: 0 },
    sizeBytes: { type: Number, default: 0, min: 0 },
    sortOrder: { type: Number, default: 100 },
    isCover: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

serviceMediaSchema.index({ serviceId: 1, isActive: 1, sortOrder: 1 });
serviceMediaSchema.index({ serviceId: 1, isCover: 1 });

export const ServiceMedia =
  mongoose.models.ServiceMedia ||
  mongoose.model("ServiceMedia", serviceMediaSchema);

const serviceSchema = new mongoose.Schema(
  {
    // ---- Ownership (immutable after creation — see pre-save hook) ----------
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Service owner is required"],
      index: true,
      immutable: true, // ✅ prevents owner-reassignment bugs
    },

    // ---- Classification ----------------------------------------------------
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: [true, "Service category is required"],
      index: true,
    },

    // ---- Identity ----------------------------------------------------------
    name: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
      minlength: [2, "Name must be ≥ 2 chars"],
      maxlength: [120, "Name must be ≤ 120 chars"],
    },
    slug: {
      // Per-owner unique slug, e.g. "jane-beauty/haircut"
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9-]+$/, "Slug can only contain a-z, 0-9, and dashes"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Description must be ≤ 2000 chars"],
    },
    icon: {
      type: String,
      default: "C1.png",
    },

    // ---- Pricing (money is integers in minor units — NEVER floats) ---------
    pricing: {
      /**
       * @type {ServicePricing}
       */
      amount: {
        type: Number,
        required: [true, "Price amount is required"],
        min: [0, "Price cannot be negative"],
        validate: {
          validator: (v) => Number.isInteger(v),
          message: "Price must be an integer (minor units)",
        },
      },
      currency: {
        /** @type {SupportedCurrency} */
        type: String,
        required: [true, "Currency is required"],
        uppercase: true,
        trim: true,
        match: [/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code"],
        default: "RWF",
      },
      isFrom: {
        // true → "from X" display (variants can cost more)
        type: Boolean,
        default: false,
      },
    },

    // ---- Timing (minutes, integers — avoids "1h30" parsing bugs) -----------
    timing: {
      /**
       * @type {ServiceTiming}
       */
      durationMinutes: {
        type: Number,
        required: [true, "Duration is required"],
        min: [5, "Duration must be ≥ 5 minutes"],
        max: [24 * 60, "Duration must be ≤ 24 hours"],
        validate: {
          validator: (v) => Number.isInteger(v),
          message: "Duration must be an integer (minutes)",
        },
      },
      bufferBeforeMinutes: {
        type: Number,
        default: 0,
        min: [0, "Buffer cannot be negative"],
        validate: {
          validator: (v) => Number.isInteger(v),
          message: "Buffer must be an integer (minutes)",
        },
      },
      bufferAfterMinutes: {
        type: Number,
        default: 0,
        min: [0, "Buffer cannot be negative"],
        validate: {
          validator: (v) => Number.isInteger(v),
          message: "Buffer must be an integer (minutes)",
        },
      },
      maxBookingsPerSlot: {
        type: Number,
        default: 1,
        min: [1, "At least one booking per slot"],
        validate: {
          validator: (v) => Number.isInteger(v),
          message: "maxBookingsPerSlot must be an integer",
        },
      },
    },

    media: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ServiceMedia",
      },
    ],

    status: {
      /** @type {ServiceStatus} */
      type: String,
      enum: ["draft", "active", "paused", "archived"],
      default: "draft",
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    archivedAt: {
      type: Date,
      default: null,
    },

    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

serviceSchema.index({ owner: 1, slug: 1 }, { unique: true, sparse: true });

serviceSchema.index({ owner: 1, status: 1, category: 1, createdAt: -1 });

serviceSchema.index({ status: 1, category: 1, createdAt: -1 });

serviceSchema.pre("save", function () {
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 60);
  }

  if (this.status === "archived" && !this.archivedAt) {
    this.archivedAt = new Date();
  }
});

serviceSchema.pre("save", function () {
  if (!this.isNew && this.isModified("owner")) {
    throw new Error("Service.owner is immutable");
  }
});

export const Service =
  mongoose.models.Service || mongoose.model("Service", serviceSchema);

export default Service;