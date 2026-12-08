import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { listDepartments, createDepartment } from "./department.controller.js";

const router = express.Router();

router.get("/", protect, listDepartments);
router.post("/", protect, authorize("admin"), createDepartment);

export default router;