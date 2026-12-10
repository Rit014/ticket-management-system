import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/modules/users/user.model.js";

const email = process.argv[2];
if (!email) {
  console.log("Usage: node scripts/makeAdmin.js user@example.com");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { role: "admin" },
  { returnDocument: "after" }
);
console.log(user ? `${user.email} is now ${user.role}` : "User not found");
await mongoose.disconnect();