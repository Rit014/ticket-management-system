import { z } from "zod";
import Department from "./department.model.js";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
});

const updateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(300),
    status: z.enum(["active", "inactive"]),
  })
  .partial();

const validationError = (res, parsed) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })),
  });

// Everyone logged in can list. Only admins see inactive departments.
export const listDepartments = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { status: "active" };
  const items = await Department.find(filter).sort({ name: 1 });
  res.json({ success: true, data: items });
};

// Admin only (the route checks this)
export const createDepartment = async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);
  const dept = await Department.create(parsed.data);
  res.status(201).json({ success: true, data: dept });
};

// Admin only (the route checks this)
export const updateDepartment = async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);
  if (!Object.keys(parsed.data).length) {
    return res.status(400).json({ success: false, message: "Nothing to update" });
  }
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(404).json({ success: false, message: "Department not found" });
  }

  const dept = await Department.findByIdAndUpdate(req.params.id, parsed.data, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!dept) {
    return res.status(404).json({ success: false, message: "Department not found" });
  }
  res.json({ success: true, data: dept });
};