import crypto from "crypto";
import OTPChallenge from "./otpChallenge.model.js";
import { sendEmail } from "../../services/email.service.js";
import { sendSms } from "../../services/sms.service.js";

const cfg = () => ({
  expiresMin: Number(process.env.OTP_EXPIRES_MIN || 5),
  cooldown: Number(process.env.OTP_RESEND_COOLDOWN_SEC || 60),
  maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  maxResends: Number(process.env.OTP_MAX_RESENDS || 3),
});

const hashOtp = (userId, channel, purpose, code) =>
  crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${userId}:${channel}:${purpose}:${code}`)
    .digest("hex");

// Creates or renews a challenge and returns the plain code. It does not send anything.
const createChallenge = async (user, channel, purpose) => {
  const c = cfg();
  const now = Date.now();
  const existing = await OTPChallenge.findOne({ user: user._id, channel, purpose });

  if (existing) {
    const wait = Math.ceil((existing.lastSentAt.getTime() + c.cooldown * 1000 - now) / 1000);
    if (wait > 0) {
      return { ok: false, status: 429, message: `Please wait ${wait}s before requesting a new code` };
    }
    if (existing.resendCount >= c.maxResends) {
      return { ok: false, status: 429, message: "Resend limit reached. Try again later." };
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const doc = existing ?? new OTPChallenge({ user: user._id, channel, purpose });
  if (existing) doc.resendCount += 1;
  doc.otpHash = hashOtp(user._id, channel, purpose, code);
  doc.expiresAt = new Date(now + c.expiresMin * 60 * 1000);
  doc.lastSentAt = new Date(now);
  doc.attempts = 0;
  await doc.save();

  return { ok: true, code, expiresMin: c.expiresMin };
};

// One channel, one message (email by email, mobile by SMS)
export const sendOtp = async (user, channel, purpose = "verify") => {
  const made = await createChallenge(user, channel, purpose);
  if (!made.ok) return made;

  const text = `Your code is ${made.code}. It expires in ${made.expiresMin} minutes. If you did not request it, ignore this message.`;
  if (channel === "email") {
    await sendEmail({ to: user.email, subject: "Your verification code", text });
  } else {
    await sendSms({ to: user.mobile, text });
  }
  return { ok: true };
};

// Several channels, ONE email. Used while there is no SMS provider.
export const sendOtpsByEmail = async (user, channels = ["email", "mobile"]) => {
  const lines = [];
  let expiresMin = cfg().expiresMin;

  for (const channel of channels) {
    const made = await createChallenge(user, channel, "verify");
    if (!made.ok) return made;
    expiresMin = made.expiresMin;
    lines.push(`${channel === "email" ? "Email code: " : "Mobile code:"} ${made.code}`);
  }

  await sendEmail({
    to: user.email,
    subject: "Your verification codes",
    text:
      `Hi ${user.fullName},\n\n` +
      `Your verification codes (valid for ${expiresMin} minutes):\n\n` +
      `${lines.join("\n")}\n\n` +
      `Enter each code in its own box on the verification page.\n` +
      `If you did not register, ignore this email.`,
  });
  return { ok: true };
};

export const verifyOtp = async (user, channel, purpose, code) => {
  const c = cfg();
  const doc = await OTPChallenge.findOne({ user: user._id, channel, purpose });

  if (!doc || doc.expiresAt < new Date()) {
    return { ok: false, status: 400, message: "Invalid or expired code" };
  }
  if (doc.attempts >= c.maxAttempts) {
    return { ok: false, status: 429, message: "Too many wrong attempts. Request a new code." };
  }

  const expected = Buffer.from(hashOtp(user._id, channel, purpose, code));
  const actual = Buffer.from(doc.otpHash);
  const match = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!match) {
    doc.attempts += 1;
    await doc.save();
    return {
      ok: false,
      status: 400,
      message: "Invalid or expired code",
      attemptsLeft: Math.max(c.maxAttempts - doc.attempts, 0),
    };
  }

  await doc.deleteOne(); // a used code can never be used again
  return { ok: true };
};