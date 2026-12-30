// import express from 'express';
// import { 
//     getMe, 
//     loginUser, 
//     registerUser, 
//     requestRegistrationOTP, 
//     updateProfile, 
//     verifyRegistrationOTP 
// } from '../controllers/authController.js';
// import auth from '../middleware/auth.js';

// const router = express.Router();

// router.post('/register', registerUser);
// router.post('/register/request-otp', requestRegistrationOTP);
// router.post('/register/verify-otp', verifyRegistrationOTP);
// router.post('/login', loginUser);
// router.post('/me', auth, getMe);
// router.post('/profile', auth, updateProfile);

// export default router;
import express from "express";
import {
  getMe,
  loginUser,
  registerUser,
  requestRegistrationOTP,
  updateProfile,
  verifyRegistrationOTP,
} from "../controllers/authController.js";
import auth from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = express.Router();

// ------------------------------------------------------------------
// Rate-limit helpers — per email + per IP
// ------------------------------------------------------------------
const OTP_RATE_LIMIT = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => {
    const email = String(req.body?.email || "").toLowerCase().trim();
    return `otp:${email}:${req.ip}`;
  },
});

const LOGIN_RATE_LIMIT = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => {
    const email = String(req.body?.email || "").toLowerCase().trim();
    return `login:${email}:${req.ip}`;
  },
});

// ------------------------------------------------------------------
// Public routes (no auth)
// ------------------------------------------------------------------
router.post("/register", registerUser);
router.post("/register/request-otp", OTP_RATE_LIMIT, requestRegistrationOTP);
router.post("/register/verify-otp", verifyRegistrationOTP);
router.post("/login", LOGIN_RATE_LIMIT, loginUser);

// ------------------------------------------------------------------
// Protected routes
// ------------------------------------------------------------------
// ✅ GET for reads (was POST — mismatched convention)
router.get("/me", auth, getMe);
// ✅ PUT to match frontend `client.put("/auth/profile")`
router.put("/profile", auth, updateProfile);

export default router;