import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/modules/users/user.model.js";

const [fullName, email, mobile, role, password] = process.argv.slice(2);

if (!fullName || !email || !mobile || !role || !password) {
  console.log('Usage: node scripts/createTestUser.js "Full Name" email +91XXXXXXXXXX <admin|agent|customer> Password');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.create({
  fullName,
  email: email.toLowerCase(),
  mobile,
  passwordHash: await bcrypt.hash(password, 12),
  role,
  isEmailVerified: true,
  isMobileVerified: true,
  status: "active",
});
console.log(`Created: ${user.email} (${user.role})`);
await mongoose.disconnect();
