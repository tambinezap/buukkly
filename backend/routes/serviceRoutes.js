import { Router } from "express";
import auth from "../middleware/auth.js";
// import { protect } from "../middleware/auth.js";
import {
  createService,
  listServices,
  getService,
  updateService,
  updateServiceStatus,
  deleteService,
  addServiceMedia,
  removeServiceMedia,
} from "../controllers/serviceController.js";

const router = Router();

router.use(auth);

// ------------------------------------------------------------------
// Service CRUD
// ------------------------------------------------------------------
router
  .route("/")
  .get(listServices)         // GET    /api/services
  .post(createService);      // POST   /api/services

router
  .route("/:id")
  .get(getService)           // GET    /api/services/:id
  .put(updateService)        // PUT    /api/services/:id
  .delete(deleteService);    // DELETE /api/services/:id   (hard delete)


// ------------------------------------------------------------------
router.patch("/:id/status", updateServiceStatus);  // PATCH /api/services/:id/status

router.post("/:id/media", addServiceMedia);                 // POST   /api/services/:id/media
router.delete("/:id/media/:mediaId", removeServiceMedia);   // DELETE /api/services/:id/media/:mediaId

export default router;