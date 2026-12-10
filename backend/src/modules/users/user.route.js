import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { listAgents } from "./user.controller.js";

const router = express.Router();

router.get("/agents", protect, authorize("admin"), listAgents);

export default router;