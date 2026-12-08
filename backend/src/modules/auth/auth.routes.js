import express from "express";
import rateLimit from "express-rate-limit";
import {
  register,
  login,
  refresh,
  logout,
  me,
  verifyEmailOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  verifyMobileOtp
} from "./auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { success: false, message: "Too many attempts. Try again later." },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: { success: false, message: "Too many OTP requests. Try again later." },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/forgot-password", otpLimiter, forgotPassword);
router.post("/reset-password", otpLimiter, resetPassword);
router.post("/verify-email-otp", otpLimiter, verifyEmailOtp);
router.post("/verify-mobile-otp", otpLimiter, verifyMobileOtp);
router.post("/resend-otp", otpLimiter, resendOtp);
router.post("/refresh-token", refresh);
router.post("/logout", logout);
router.get("/me", protect, me);

export default router;