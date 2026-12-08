import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
  createTicket,
  listTickets,
  getTicket,
  listComments,
  addComment,
} from "./ticket.controller.js";

const router = express.Router();

router.use(protect);
router.post("/", createTicket);
router.get("/", listTickets);
router.get("/:id", getTicket);
router.get("/:id/comments", listComments);
router.post("/:id/comments", addComment);

export default router;