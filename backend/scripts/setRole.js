import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/modules/users/user.model.js";

const [email, role] = process.argv.slice(2);
if (!email || !["admin", "agent", "customer"].includes(role)) {
  console.log("Usage: node scripts/setRole.js user@example.com admin|agent|customer");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { role },
  { returnDocument: "after" }
);
console.log(user ? `${user.email} is now ${user.role}` : "User not found");
await mongoose.disconnect();