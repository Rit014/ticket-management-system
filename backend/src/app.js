import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import authRoutes from "./modules/auth/auth.routes.js";
import { notFound, errorHandler } from "./modules/middleware/error.middleware.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use(morgan("dev"));
app.use(notFound);
app.use(errorHandler);

// Health check
app.get("/api/v1/health", (req, res) => {
  res.json({ success: true, message: "API is running" });
});

// Auth routes
app.use("/api/v1/auth", authRoutes);

export default app;