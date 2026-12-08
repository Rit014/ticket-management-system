import { z } from "zod";
import Ticket, { CATEGORIES, PRIORITIES, STATUSES } from "./ticket.model.js";
import TicketHistory from "./ticketHistory.model.js";
import Counter from "./counter.model.js";
import Department from "../departments/department.model.js";
import TicketComment from "./ticketComment.model.js";

const createSchema = z.object({
  subject: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(CATEGORIES),
  department: z.string().regex(/^[a-f\d]{24}$/i, "Invalid department"),
  priority: z.enum(PRIORITIES).optional(),
});

const nextTicketNumber = async () => {
  const c = await Counter.findOneAndUpdate(
    { _id: "ticket" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `TKT-${String(c.seq).padStart(6, "0")}`;
};

// Which tickets this user is allowed to see (decided on the server)
const accessFilter = (user) => {
  if (user.role === "admin") return {};
  if (user.role === "agent") return { $or: [{ assignedTo: user.id }, { createdBy: user.id }] };
  return { createdBy: user.id };
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const populateTicket = (q) =>
  q
    .populate("department", "name")
    .populate("createdBy", "fullName email")
    .populate("assignedTo", "fullName email");

export const createTicket = async (req, res) => {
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

  const dept = await Department.findOne({ _id: parsed.data.department, status: "active" });
  if (!dept) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: [{ field: "department", message: "Department not found" }],
    });
  }

  const ticket = await Ticket.create({
    ...parsed.data,
    ticketNumber: await nextTicketNumber(),
    status: "Open",
    createdBy: req.user.id, // from the token, never from the request body
  });

  await TicketHistory.create({
    ticket: ticket._id,
    action: "created",
    to: "Open",
    actor: req.user.id,
  });

  res.status(201).json({ success: true, data: ticket });
};

export const listTickets = async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const filter = { ...accessFilter(req.user) };
  const and = [];

  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (PRIORITIES.includes(req.query.priority)) filter.priority = req.query.priority;
  if (/^[a-f\d]{24}$/i.test(req.query.department || "")) filter.department = req.query.department;

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).slice(0, 60)), "i");
    and.push({ $or: [{ subject: rx }, { ticketNumber: rx }] });
  }
  if (and.length) filter.$and = and;

  const [items, total] = await Promise.all([
    populateTicket(
      Ticket.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
    ),
    Ticket.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
};

export const getTicket = async (req, res) => {
  const ticket = await populateTicket(
    Ticket.findOne({ _id: req.params.id, ...accessFilter(req.user) })
  );
  // Same answer for "does not exist" and "not yours", so ids can't be guessed
  if (!ticket) {
    return res.status(404).json({ success: false, message: "Ticket not found" });
  }
  res.json({ success: true, data: ticket });
};

const commentSchema = z.object({
  message: z.string().trim().min(1, "Write a message").max(2000),
  visibility: z.enum(["public", "internal"]).default("public"),
});

const findAccessibleTicket = (req) =>
  Ticket.findOne({ _id: req.params.id, ...accessFilter(req.user) });

export const listComments = async (req, res) => {
  const ticket = await findAccessibleTicket(req);
  if (!ticket) {
    return res.status(404).json({ success: false, message: "Ticket not found" });
  }

  const filter = { ticket: ticket._id };
  if (req.user.role === "customer") filter.visibility = "public";

  const items = await TicketComment.find(filter)
    .sort({ createdAt: 1 })
    .populate("author", "fullName role");

  res.json({ success: true, data: items });
};

export const addComment = async (req, res) => {
  const parsed = commentSchema.safeParse(req.body);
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

  const ticket = await findAccessibleTicket(req);
  if (!ticket) {
    return res.status(404).json({ success: false, message: "Ticket not found" });
  }

  if (parsed.data.visibility === "internal" && req.user.role === "customer") {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  const comment = await TicketComment.create({
    ticket: ticket._id,
    author: req.user.id, // from the token, never from the request body
    message: parsed.data.message,
    visibility: parsed.data.visibility,
  });
  await comment.populate("author", "fullName role");

  res.status(201).json({ success: true, data: comment });
};