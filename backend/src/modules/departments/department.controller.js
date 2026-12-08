import { z } from "zod";
import Department from "./department.model.js";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
});

// Everyone logged in can list. Customers see only active departments.
export const listDepartments = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { status: "active" };
  const items = await Department.find(filter).sort({ name: 1 });
  res.json({ success: true, data: items });
};

// Admin only (the route checks this)
export const createDepartment = async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }
  const dept = await Department.create(parsed.data);
  res.status(201).json({ success: true, data: dept });
};