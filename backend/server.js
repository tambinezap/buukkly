
import express from "express";
import cors from "cors";
import "dotenv/config";
import http from "http";

import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import availabilityRoutes from "./routes/availabilityRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import integrationRoutes from "./routes/integrationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import publicServiceRoutes from "./routes/publicServiceRoutes.js";
import publicBookingRoutes from "./routes/publicBookingRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const PORT = process.env.PORT || 5000;
const app = express();

// MIDDLEWARES
app.use(cors());
app.use(express.json({ limit: "8mb" }));

// DB CONNECTION
connectDB();

// ROOT
app.get("/", (req, res) => {
  res.send("API WORKING");
});

// ================================================================
// ROUTE ORDER MATTERS — most specific first, broad `/api` last
// ================================================================

// Specific prefixes — must come BEFORE the catch-all `/api` mounts
app.use("/api/auth", authRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/integrations", integrationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/public", publicBookingRoutes);
app.use("/api/public", publicServiceRoutes);


// Broad prefixes — mounted at /api, so they come LAST
app.use("/api", availabilityRoutes);
app.use("/api", bookingRoutes);

// 404 handler — MUST be last (after all routes)
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// ================================================================
// SERVER
// ================================================================
const server = http.createServer(app);

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }
  throw error;
});

server.listen(PORT, () => {
  console.log(`Server Started on http://localhost:${PORT}`);
});