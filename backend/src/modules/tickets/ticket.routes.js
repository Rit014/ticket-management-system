import express from "express";
import rateLimit from "express-rate-limit";
import { protect, authorize } from "../middleware/auth.middleware.js";
import {
  createTicket,
  listTickets,
  getTicket,
  updateTicket,
  archiveTicket,
  changeStatus,
  assignTicket,
  getHistory,
  listComments,
  addComment,
} from "./ticket.controller.js";
import { uploadAttachment, listAttachments, downloadAttachment } from "./attachment.controller.js";

const router = express.Router();

const ticketLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: { success: false, message: "Too many requests. Try again later." },
});

router.use(protect, ticketLimiter);

router.post("/", createTicket);
router.get("/", listTickets);
router.get("/:id", getTicket);
router.patch("/:id", updateTicket);
router.delete("/:id", authorize("admin"), archiveTicket);
router.patch("/:id/status", changeStatus);
router.patch("/:id/assign", authorize("admin"), assignTicket);
router.get("/:id/history", getHistory);
router.get("/:id/comments", listComments);
router.post("/:id/comments", addComment);
router.get("/:id/attachments", listAttachments);
router.post("/:id/attachments", uploadAttachment);
router.get("/:id/attachments/:attId/download", downloadAttachment);

export default router;