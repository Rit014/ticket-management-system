import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/modules/users/user.model.js";

const email = process.argv[2];
if (!email) {
  console.log("Usage: node scripts/verifyMobile.js <email>");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOne({ email: email.toLowerCase() });
if (!user) {
  console.log("No user found with that email");
} else {
  user.isMobileVerified = true;
  if (user.isEmailVerified) user.status = "active"; // active only when both channels are verified
  await user.save();
  console.log(`Mobile verified for ${user.email} (email verified: ${user.isEmailVerified}, status: ${user.status})`);
}
await mongoose.disconnect();
