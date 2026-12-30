import { Router } from "express";
import auth from "../middleware/auth.js";
import {
  getPaymentOverview,
  updatePayoutDetails,
  requestWithdrawal,
  cancelWithdrawal,
} from "../controllers/paymentController.js";

const router = Router();

router.use(auth);

router.get("/overview", getPaymentOverview);
router.put("/payout-details", updatePayoutDetails);
router.post("/withdrawals", requestWithdrawal);
router.post("/withdrawals/:id/cancel", cancelWithdrawal);

export default router;