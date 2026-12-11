import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { getStatistics, getAnalytics, exportTickets } from "./dashboard.controller.js";

const router = express.Router();

router.use(protect);
router.get("/statistics", getStatistics); 
router.get("/analytics", authorize("admin", "agent"), getAnalytics); 
router.get("/export", authorize("admin", "agent"), exportTickets);

export default router;