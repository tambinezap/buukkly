import { Router } from "express";
import { adminAuth } from "../middleware/adminAuth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import {
  adminLogin,
  getAdminDashboard,
  getAdminSummaryOnly,
  listAdminWithdrawals,
  updateWithdrawalStatus,
} from "../controllers/adminController.js";

const router = Router();

// Public login, IP-rate-limited: 10 attempts / 15 min
router.post(
  "/login",
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }),
  adminLogin
);

// Everything below requires an admin JWT
router.use(adminAuth);

router.get("/dashboard", getAdminDashboard);
router.get("/summary", getAdminSummaryOnly);
router.get("/withdrawals", listAdminWithdrawals);
router.patch("/withdrawals/:id", updateWithdrawalStatus);

export default router;