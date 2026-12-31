import { Router } from "express";
import auth from "../middleware/auth.js";
import {
  listAvailability,
  getServiceAvailability,
  saveAvailability,
  upsertOverride,
  listOverrides,
  deleteOverride,
  createAvailabilityReservation,
  deleteAvailabilityReservation,
} from "../controllers/availabilityController.js";

const router = Router();

// Provider's own availability docs
router.get("/availability", auth, listAvailability);

// Per-service availability (owner-scoped)
router.get("/services/:id/availability", auth, getServiceAvailability);
router.put("/services/:id/availability", auth, saveAvailability);

// Per-date overrides
router.get("/services/:id/availability/overrides", auth, listOverrides);
router.post("/services/:id/availability/overrides", auth, upsertOverride);
router.delete(
  "/services/:id/availability/overrides/:dateKey",
  auth,
  deleteOverride
);

router.post("/services/:id/availability/reservations", auth, createAvailabilityReservation);
router.delete("/services/:id/availability/reservations", auth, deleteAvailabilityReservation);

export default router;