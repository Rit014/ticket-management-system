import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../src/modules/users/user.model.js";

const { MONGO_URI, ADMIN_EMAIL, ADMIN_MOBILE, ADMIN_PASSWORD } = process.env;

if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_MOBILE || !ADMIN_PASSWORD) {
  throw new Error("Set MONGO_URI, ADMIN_EMAIL, ADMIN_MOBILE and ADMIN_PASSWORD in .env");
}

await mongoose.connect(MONGO_URI);

const email = ADMIN_EMAIL.toLowerCase();
const existing = await User.findOne({ email });

if (existing) {
  existing.passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  existing.role = "admin";
  existing.status = "active";
  existing.isEmailVerified = true;
  existing.isMobileVerified = true;
  await existing.save();
  console.log("Admin updated (password reset)");
} else{
  await User.create({
    fullName: "System Admin",
    email,
    mobile: ADMIN_MOBILE, // format: +919876543210
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
    role: "admin",
    status: "active",
    isEmailVerified: true,
    isMobileVerified: true,
  });
  console.log("Admin created");
}

await mongoose.disconnect();