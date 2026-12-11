import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import {
  listDepartments,
  createDepartment,
  updateDepartment,
} from "./department.controller.js";

const router = express.Router();

router.get("/", protect, listDepartments);
router.post("/", protect, authorize("admin"), createDepartment);
router.patch("/:id", protect, authorize("admin"), updateDepartment);

export default router;