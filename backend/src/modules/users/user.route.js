import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { listAgents, listUsers, updateUser } from "./user.controller.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/agents", listAgents);
router.get("/", listUsers);
router.patch("/:id", updateUser);

export default router;