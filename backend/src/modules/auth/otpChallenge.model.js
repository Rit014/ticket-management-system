import mongoose from "mongoose";

const otpChallengeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    channel: { type: String, enum: ["email", "mobile"], required: true },
    purpose: { type: String, enum: ["verify", "reset"], default: "verify" },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    resendCount: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// One active challenge per user + channel + purpose
otpChallengeSchema.index({ user: 1, channel: 1, purpose: 1 }, { unique: true });

// MongoDB deletes expired challenges automatically
otpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("OTPChallenge", otpChallengeSchema);