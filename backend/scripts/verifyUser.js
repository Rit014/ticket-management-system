import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/modules/users/user.model.js";

const email = process.argv[2];
if (!email) {
  console.log("Usage: node scripts/verifyUser.js <email>");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { isEmailVerified: true, isMobileVerified: true, status: "active" },
  { returnDocument: "after" }
);
console.log(user ? `Verified: ${user.email} (${user.status})` : "No user found with that email");
await mongoose.disconnect();
