import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { seedDepartments } from "./modules/departments/department.seed.js";
import { initSocket } from "./socket.js";

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await seedDepartments();
  const server = http.createServer(app);
  initSocket(server);
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});