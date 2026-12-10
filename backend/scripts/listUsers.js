import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/modules/users/user.model.js";

await mongoose.connect(process.env.MONGO_URI);
const users = await User.find({}, "email role isEmailVerified isMobileVerified status").lean();
for (const u of users) {
  console.log(
    `${u.email} | ${u.role} | email:${u.isEmailVerified} mobile:${u.isMobileVerified} | ${u.status}`
  );
}
await mongoose.disconnect();
