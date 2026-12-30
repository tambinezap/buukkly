// import mongoose from "mongoose";
// import "dotenv/config";
// import { ServiceCategory } from "../models/Service.js";

// await mongoose.connect(process.env.MONGO_URL);

// const categories = [
//   { slug: "hair",       name: "Hair",        sortOrder: 10 },
//   { slug: "skincare",   name: "Skincare",    sortOrder: 20 },
//   { slug: "massage",    name: "Massage",     sortOrder: 30 },
//   { slug: "nails",      name: "Nails",       sortOrder: 40 },
//   { slug: "other",      name: "Other",       sortOrder: 99 },
// ];

// for (const c of categories) {
//   await ServiceCategory.updateOne(
//     { slug: c.slug },
//     { $setOnInsert: c },
//     { upsert: true }
//   );
// }
// console.log("✅ Categories seeded");
// await mongoose.disconnect();
// =============================================================================
// Seed default service categories.
//
// Usage (from backend/):
//   node scripts/seedCategories.js
//
// Behavior:
//   • Loads .env from the backend root, regardless of cwd
//   • Falls back to mongodb://localhost:27017/booking_platform if no env var
//   • Idempotent — re-running never duplicates or overwrites existing docs
//   • Prints per-category result and exits with code 0 (ok) or 1 (fail)
// =============================================================================

import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";

// ---- Resolve paths so .env is always found from the backend root ----
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, ".."); // …/backend

// Load .env from backend root, no matter where node is invoked
dotenv.config({ path: path.join(backendRoot, ".env") });

// Import AFTER dotenv so any model config sees env vars
const { ServiceCategory } = await import("../models/Service.js");

// ---- Resolve Mongo URI ----
// Accept common names so this works regardless of what your .env uses.
const MONGO_URL =
  process.env.MONGO_URL ||
  process.env.MONGODB_URI ||
  process.env.MONGO_URL ||
  process.env.DATABASE_URL ||
  "mongodb://localhost:27017/booking_platform";

if (typeof MONGO_URL !== "string" || !MONGO_URL.trim()) {
  console.error(
    "❌ No MongoDB URI found. Add one of MONGO_URL / MONGODB_URI / MONGO_URL / DATABASE_URL to backend/.env"
  );
  process.exit(1);
}

// ---- Categories to seed ----
// Safe to add more later — existing ones will not be modified.
const categories = [
  { slug: "hair",       name: "Hair",        description: "Cuts, styling, coloring",       icon: "C1.png", sortOrder: 10 },
  { slug: "skincare",   name: "Skincare",    description: "Facials, exfoliation, treatments", icon: "C2.png", sortOrder: 20 },
  { slug: "massage",    name: "Massage",     description: "Relaxation and therapeutic massage", icon: "C3.png", sortOrder: 30 },
  { slug: "nails",      name: "Nails",       description: "Manicure, pedicure, nail art",  icon: "C4.png", sortOrder: 40 },
  { slug: "makeup",     name: "Makeup",      description: "Bridal and event makeup",       icon: "C5.png", sortOrder: 50 },
  { slug: "other",      name: "Other",       description: "Other self-care services",       icon: "C6.png", sortOrder: 99 },
];

async function main() {
  console.log("🌱 Seeding service categories…");
  console.log(`   • Project root: ${backendRoot}`);
  console.log(`   • MongoDB URI : ${maskUri(MONGO_URL)}`);
  console.log("");

  let conn;
  try {
    await mongoose.connect(MONGO_URL, {
      serverSelectionTimeoutMS: 8000,
    });
    conn = mongoose.connection;
    console.log(`✅ Connected to "${conn.name}" on ${conn.host}:${conn.port}`);
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    console.error(
      "   • Is MongoDB running? (try: mongosh --eval 'db.runCommand({ping:1})')"
    );
    console.error(
      "   • Is your MONGO_URL correct? Check backend/.env."
    );
    process.exit(1);
  }

  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const c of categories) {
    try {
      const existing = await ServiceCategory.findOne({ slug: c.slug });

      if (existing) {
        skipped += 1;
        console.log(`⏭  skipped "${c.slug}" — already exists (_id=${existing._id})`);
        continue;
      }

      const doc = await ServiceCategory.create(c);
      created += 1;
      console.log(`✅ created "${c.slug}" — ${c.name} (_id=${doc._id})`);
    } catch (err) {
      failed += 1;
      console.error(`❌ failed  "${c.slug}": ${err.message}`);
    }
  }

  // ---- Summary ----
  console.log("");
  console.log("📊 Summary");
  console.log(`   • Created: ${created}`);
  console.log(`   • Skipped: ${skipped}`);
  console.log(`   • Failed : ${failed}`);

  // ---- Print final state so you can copy IDs for service tests ----
  try {
    const all = await ServiceCategory.find(
      { isActive: true },
      { slug: 1, name: 1, sortOrder: 1 }
    ).sort({ sortOrder: 1 });

    console.log("");
    console.log("📋 Current active categories (use these _ids for service creation):");
    for (const c of all) {
      console.log(`   • ${c._id}  ${c.slug.padEnd(10)} ${c.name}`);
    }
  } catch (err) {
    console.error("⚠️  Could not list categories:", err.message);
  }

  await mongoose.disconnect();
  console.log("");
  console.log("🔌 Disconnected");

  if (failed > 0) process.exit(1);
  process.exit(0);
}

// ---- Small helper to hide credentials in logs ----
function maskUri(uri) {
  try {
    const u = new URL(uri);
    if (u.password) u.password = "***";
    return u.toString();
  } catch {
    return uri;
  }
}

// ---- Run ----
main().catch(async (err) => {
  console.error("💥 Fatal:", err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});