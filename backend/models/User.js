import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters long"],
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      lowercase: true,
    },
    slugHistory: {
      type: [String],
      default: [],
      index: true,
    },
    businessName: {
      type: String,
      default: "",
      trim: true,
    },
    businessDescription: {
      type: String,
      default: "",
      trim: true,
    },
    brandTheme: {
      type: String,
      enum: ["emerald", "indigo", "rose", "amber", "slate"],
      default: "emerald",
    },
    brandAccent: {
      type: String,
      default: "#047857",
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
    googleRefreshToken: {
      type: String,
      default: "",
      select: false, // Excluded from default queries for security
    },
    googleCalendarConnected: {
      type: Boolean,
      default: false,
    },
    googleCalendarId: {
      type: String,
      default: "primary",
    },
    payoutDetails: {
      accountHolderName: {
        type: String,
        default: "",
        trim: true,
      },
      bankName: {
        type: String,
        default: "",
        trim: true,
      },
      accountLast4: {
        type: String,
        default: "",
      },
      ifsc: {
        type: String,
        default: "",
        trim: true,
        uppercase: true,
      },
      upiId: {
        type: String,
        default: "",
        trim: true,
      },
      isComplete: {
        type: Boolean,
        default: false,
      },
      updatedAt: {
        type: Date,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Prevent model re-compilation in hot-reloading environments (e.g., Next.js / dev servers)
const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;