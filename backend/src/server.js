import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { seedDepartments } from "./modules/departments/department.seed.js";

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await seedDepartments();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
