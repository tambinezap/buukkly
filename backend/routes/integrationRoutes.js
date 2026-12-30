import { Router } from "express";
import auth from "../middleware/auth.js";
import {
  getGoogleConnectUrl,
  handleGoogleCallback,
  disconnectGoogleCalendar,
  getGoogleCalendarStatus,
  getGoogleCalendarEvents,
} from "../controllers/integrationController.js";

const router = Router();

// ---- OAuth flow ----
// Start requires auth so we know WHO to attach the token to.
router.get("/google/connect", auth, getGoogleConnectUrl);


router.get("/google/callback", handleGoogleCallback);

// ---- Connection management (auth) ----
router.get("/google/status", auth, getGoogleCalendarStatus);
router.post("/google/disconnect", auth, disconnectGoogleCalendar);

// ---- Preview (auth) ----
router.get("/google/events", auth, getGoogleCalendarEvents);

export default router;