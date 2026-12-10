import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { listNotifications, markRead, markAllRead } from "./notification.controller.js";

const router = express.Router();
router.use(protect);
router.get("/", listNotifications);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);
export default router;