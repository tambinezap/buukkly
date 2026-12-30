import { Router } from "express";
import {
  listPublicServices,
  getPublicService,
} from "../controllers/publicServiceController.js";

const router = Router();

// Public — no auth. Browse all active services across all providers.
router.get("/services", listPublicServices);

// Public — no auth. View one service by id (no provider slug needed).
router.get("/services/:id", getPublicService);

export default router;