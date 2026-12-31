import { Router } from "express";
import { listPublicServices, getPublicService } from "../controllers/publicServiceController.js";
import { listPublicCategories } from "../controllers/publicCategoryController.js";

const router = Router();
router.get("/categories", listPublicCategories);
router.get("/services", listPublicServices);
router.get("/services/:id", getPublicService);
export default router;
