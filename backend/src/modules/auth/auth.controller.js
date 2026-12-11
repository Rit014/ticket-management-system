import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../users/user.model.js";
import RefreshToken from "./refreshTokenModel.js";
import {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "./auth.validation.js";
import { sendOtp, sendOtpsByEmail, verifyOtp } from "./otp.service.js";

const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");
const DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 7);

// Mobile verification is required unless REQUIRE_MOBILE_VERIFICATION=false.
// Turn it off only while no SMS provider is connected.
const needsMobile = () => process.env.REQUIRE_MOBILE_VERIFICATION !== "false";

// While there is no SMS provider, the mobile code can travel in the same email.
const mobileByEmail = () => process.env.MOBILE_OTP_VIA_EMAIL === "true";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
};

const createSession = async (user, req, res) => {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRES || "15m" },
  );

  const refreshToken = crypto.randomBytes(48).toString("hex");
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + DAYS * 24 * 60 * 60 * 1000),
    userAgent: req.get("user-agent"),
    ip: req.ip,
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: DAYS * 24 * 60 * 60 * 1000,
  });

  return accessToken;
};

const publicUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
});

export const register = async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }

  const { fullName, email, mobile, password } = parsed.data;

  const existing = await User.findOne({ $or: [{ email }, { mobile }] });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: "Email or mobile already registered",
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ fullName, email, mobile, passwordHash });

  // Sent in the background so the reply is fast
  if (needsMobile() && mobileByEmail()) {
    // One email that carries both codes
    sendOtpsByEmail(user, ["email", "mobile"]).catch((err) =>
      console.error("OTP email failed:", err.message)
    );
  } else {
    sendOtp(user, "email", "verify").catch((err) =>
      console.error("Email OTP failed:", err.message)
    );
    if (needsMobile()) {
      sendOtp(user, "mobile", "verify").catch((err) =>
        console.error("Mobile OTP failed:", err.message)
      );
    }
  }

  res.status(201).json({
    success: true,
    message: !needsMobile()
      ? "Registered. A verification code is being sent to your email."
      : mobileByEmail()
        ? "Registered. Both verification codes are being sent to your email."
        : "Registered. Verification codes are being sent to your email and mobile.",
    data: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      status: user.status,
    },
  });
};

export const verifyEmailOtp = async (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ success: false, message: "Validation failed" });
  }
  const { email, otp } = parsed.data;

  const user = await User.findOne({ email });
  if (!user) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid or expired code" });
  }
  if (user.isEmailVerified) {
    return res.json({ success: true, message: "Email already verified" });
  }

  const result = await verifyOtp(user, "email", "verify", otp);
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.message,
      attemptsLeft: result.attemptsLeft,
    });
  }

  user.isEmailVerified = true;
  if ((!needsMobile() || user.isMobileVerified) && user.status === "pending") {
    user.status = "active";
  }
  await user.save();

  res.json({
    success: true,
    message: "Email verified",
    data: {
      isEmailVerified: user.isEmailVerified,
      isMobileVerified: user.isMobileVerified,
      status: user.status,
    },
  });
};

export const resendOtp = async (req, res) => {
  const parsed = resendOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ success: false, message: "Validation failed" });
  }
  const { email, channel } = parsed.data;

  const generic = {
    success: true,
    message: "If the account needs it, a new code was sent.",
  };

  const user = await User.findOne({ email });
  const already =
    user && (channel === "email" ? user.isEmailVerified : user.isMobileVerified);
  if (!user || already) return res.json(generic);

  if (channel === "mobile" && !needsMobile()) return res.json(generic);

  let result;
  try {
    if (needsMobile() && mobileByEmail()) {
      // Send every code the user still needs, in one email
      const channels = [];
      if (!user.isEmailVerified) channels.push("email");
      if (!user.isMobileVerified) channels.push("mobile");
      result = await sendOtpsByEmail(user, channels);
    } else {
      result = await sendOtp(user, channel, "verify");
    }
  } catch (err) {
    console.error("Resend OTP failed:", err.message);
    return res.status(503).json({
      success: false,
      message: "Could not send the code right now. Please try again in a minute.",
    });
  }

  if (!result.ok) {
    return res
      .status(result.status)
      .json({ success: false, message: result.message });
  }
  res.json(generic);
};

export const login = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ success: false, message: "Validation failed" });
  }
  const { identifier, password } = parsed.data;

  const query = identifier.includes("@")
    ? { email: identifier.toLowerCase() }
    : { mobile: identifier };

  const user = await User.findOne(query).select("+passwordHash");
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid credentials" });
  }
  if (user.status === "blocked") {
    return res
      .status(403)
      .json({ success: false, message: "Account is blocked" });
  }

  if (!user.isEmailVerified || (needsMobile() && !user.isMobileVerified)) {
    return res.status(403).json({
      success: false,
      code: "NOT_VERIFIED",
      email: user.email,
      message: needsMobile()
        ? "Please verify your email and mobile number first"
        : "Please verify your email first",
    });
  }

  const accessToken = await createSession(user, req, res);
  res.json({ success: true, data: { accessToken, user: publicUser(user) } });
};

export const refresh = async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No refresh token" });
  }

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(token) });
  if (!stored) {
    return res.status(401).json({ success: false, message: "Invalid session" });
  }

  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { user: stored.user, revokedAt: null },
      { revokedAt: new Date() },
    );
    return res.status(401).json({ success: false, message: "Session revoked" });
  }

  if (stored.expiresAt < new Date()) {
    return res.status(401).json({ success: false, message: "Session expired" });
  }

  const user = await User.findById(stored.user);
  if (!user || user.status === "blocked") {
    return res.status(401).json({ success: false, message: "Invalid session" });
  }

  stored.revokedAt = new Date();
  await stored.save();

  const accessToken = await createSession(user, req, res);
  res.json({ success: true, data: { accessToken, user: publicUser(user) } });
};

export const logout = async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    await RefreshToken.updateOne(
      { tokenHash: hashToken(token), revokedAt: null },
      { revokedAt: new Date() },
    );
  }
  res.clearCookie("refreshToken", cookieOptions);
  res.json({ success: true, message: "Logged out" });
};

export const me = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }
  res.json({ success: true, data: publicUser(user) });
};

export const forgotPassword = async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Validation failed" });
  }

  const user = await User.findOne({ email: parsed.data.email });
  if (user && user.status !== "blocked") {
    // sent in the background so the reply is fast
    sendOtp(user, "email", "reset").catch((err) =>
      console.error("Reset OTP failed:", err.message)
    );
  }

  // Same reply whether or not the email exists
  res.json({
    success: true,
    message: "If this email is registered, a reset code has been sent.",
  });
};

export const resetPassword = async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }
  const { email, otp, password } = parsed.data;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ success: false, message: "Invalid or expired code" });
  }

  const result = await verifyOtp(user, "email", "reset", otp);
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.message,
      attemptsLeft: result.attemptsLeft,
    });
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  await user.save();

  // Log the user out everywhere
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { revokedAt: new Date() }
  );

  res.json({ success: true, message: "Password updated. Please log in." });
};

export const verifyMobileOtp = async (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Validation failed" });
  }
  const { email, otp } = parsed.data;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ success: false, message: "Invalid or expired code" });
  }
  if (user.isMobileVerified) {
    return res.json({ success: true, message: "Mobile already verified" });
  }

  const result = await verifyOtp(user, "mobile", "verify", otp);
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.message,
      attemptsLeft: result.attemptsLeft,
    });
  }

  user.isMobileVerified = true;
  if (user.isEmailVerified && user.status === "pending") user.status = "active";
  await user.save();

  res.json({
    success: true,
    message: "Mobile verified",
    data: {
      isEmailVerified: user.isEmailVerified,
      isMobileVerified: user.isMobileVerified,
      status: user.status,
    },
  });
};