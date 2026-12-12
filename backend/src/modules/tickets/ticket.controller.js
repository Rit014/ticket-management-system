import { z } from "zod";
import Ticket, { CATEGORIES, PRIORITIES, STATUSES, STATUS_TRANSITIONS } from "./ticket.model.js";
import TicketHistory from "./ticketHistory.model.js";
import TicketComment from "./ticketComment.model.js";
import Counter from "./counter.model.js";
import Department from "../departments/department.model.js";
import User from "../users/user.model.js";
import { notify, getAdminIds } from "../notifications/notification.service.js";

const objectId = (msg = "Invalid id") => z.string().regex(/^[a-f\d]{24}$/i, msg);
const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v || ""));

/* ---------------------------- SCHEMAS ---------------------------- */

const createSchema = z.object({
  subject: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(CATEGORIES),
  department: objectId("Invalid department"),
  priority: z.enum(PRIORITIES).optional(),
});

const updateSchema = z
  .object({
    subject: z.string().trim().min(3).max(150),
    description: z.string().trim().min(10).max(5000),
    category: z.enum(CATEGORIES),
    department: objectId("Invalid department"),
    priority: z.enum(PRIORITIES),
  })
  .partial();

const statusSchema = z.object({
  status: z.enum(STATUSES),
  reason: z.string().trim().max(500).optional(),
});

const assignSchema = z.object({
  assignedTo: objectId("Invalid agent"),
  reason: z.string().trim().max(500).optional(),
});

const commentSchema = z.object({
  message: z.string().trim().min(1, "Write a message").max(2000),
  visibility: z.enum(["public", "internal"]).default("public"),
});

/* ---------------------------- HELPERS ---------------------------- */

const validationError = (res, parsed) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })),
  });

const notFound = (res) =>
  res.status(404).json({ success: false, message: "Ticket not found" });

const forbidden = (res, message = "Forbidden") =>
  res.status(403).json({ success: false, message });

// A failed notification must never make the main action look like it failed
const safeNotify = async (recipients, payload, options) => {
  try {
    const list = recipients.filter(Boolean);
    if (!list.length) return;
    await notify(list, payload, options);
  } catch (err) {
    console.error("Notification failed:", err.message);
  }
};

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
  const base = { isArchived: { $ne: true } };
  if (user.role === "admin") return base;
  if (user.role === "agent") {
    return { ...base, $or: [{ assignedTo: user.id }, { createdBy: user.id }] };
  }
  return { ...base, createdBy: user.id };
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const populateTicket = (q) =>
  q
    .populate("department", "name")
    .populate("createdBy", "fullName email")
    .populate("assignedTo", "fullName email");

const findAccessibleTicket = async (req) => {
  if (!isObjectId(req.params.id)) return null;
  return Ticket.findOne({ _id: req.params.id, ...accessFilter(req.user) });
};

const isOwner = (ticket, user) => String(ticket.createdBy) === user.id;
const isAssignee = (ticket, user) =>
  Boolean(ticket.assignedTo) && String(ticket.assignedTo) === user.id;

/* ---------------------------- CREATE ---------------------------- */

export const createTicket = async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);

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

  // Notifications run in the background so the reply is fast
  (async () => {
    await safeNotify([ticket.createdBy], {
      type: "ticket_created",
      title: "Ticket created",
      message: `Your ticket ${ticket.ticketNumber} has been created.`,
      ticket: ticket._id,
    });
    await safeNotify(
      await getAdminIds(),
      {
        type: "ticket_created",
        title: "New ticket",
        message: `${ticket.ticketNumber}: ${ticket.subject}`,
        ticket: ticket._id,
      },
      { exclude: [req.user.id] }
    );
  })().catch((err) => console.error("Notification failed:", err.message));

  res.status(201).json({ success: true, data: ticket });
};

/* ----------------------------- READ ----------------------------- */

export const listTickets = async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const filter = { ...accessFilter(req.user) };
  const and = [];

  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (PRIORITIES.includes(req.query.priority)) filter.priority = req.query.priority;
  if (isObjectId(req.query.department)) filter.department = req.query.department;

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
  if (!isObjectId(req.params.id)) return notFound(res);
  const ticket = await populateTicket(
    Ticket.findOne({ _id: req.params.id, ...accessFilter(req.user) })
  );
  // Same answer for "does not exist" and "not yours", so ids can't be guessed
  if (!ticket) return notFound(res);
  res.json({ success: true, data: ticket });
};

/* ---------------------------- UPDATE ---------------------------- */

// Which fields each role may edit
const EDITABLE = {
  admin: ["subject", "description", "category", "department", "priority"],
  agent: ["priority", "category"],
  customer: ["subject", "description", "category"],
};

export const updateTicket = async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);

  const changes = parsed.data;
  if (!Object.keys(changes).length) {
    return res.status(400).json({ success: false, message: "Nothing to update" });
  }

  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  // Resource-level permission checks
  const { role } = req.user;
  if (role === "agent") {
    if (!isAssignee(ticket, req.user)) return forbidden(res);
    if (["Resolved", "Closed"].includes(ticket.status)) {
      return forbidden(res, "This ticket is locked. It must be reopened first");
    }
  }
  if (role === "customer") {
    if (!isOwner(ticket, req.user)) return forbidden(res);
    if (ticket.status !== "Open") {
      return forbidden(res, "Ticket can only be edited while it is Open");
    }
  }

  const blocked = Object.keys(changes).filter((k) => !EDITABLE[role].includes(k));
  if (blocked.length) {
    return forbidden(res, `You cannot change: ${blocked.join(", ")}`);
  }

  if (changes.department) {
    const dept = await Department.findOne({ _id: changes.department, status: "active" });
    if (!dept) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: [{ field: "department", message: "Department not found" }],
      });
    }
  }

  const oldPriority = ticket.priority;
  Object.assign(ticket, changes);
  await ticket.save();

  if (changes.priority && changes.priority !== oldPriority) {
    await TicketHistory.create({
      ticket: ticket._id,
      action: "priority_changed",
      from: oldPriority,
      to: changes.priority,
      actor: req.user.id,
    });
  }
  const otherFields = Object.keys(changes).filter((k) => k !== "priority");
  if (otherFields.length) {
    await TicketHistory.create({
      ticket: ticket._id,
      action: "updated",
      reason: `Edited: ${otherFields.join(", ")}`,
      actor: req.user.id,
    });
  }

  const fresh = await populateTicket(Ticket.findById(ticket._id));
  res.json({ success: true, data: fresh });
};

/* ---------------------------- STATUS ---------------------------- */

export const changeStatus = async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);

  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  const { status: next, reason } = parsed.data;
  const prev = ticket.status;
  const { role } = req.user;

  // Who may change status
  if (role === "agent" && !isAssignee(ticket, req.user)) {
    return forbidden(res, "Only the assigned agent can change status");
  }
  if (role === "customer") {
    const ownReopenOrClose =
      isOwner(ticket, req.user) &&
      ((next === "Open" && (prev === "Resolved" || prev === "Closed")) ||
        (next === "Closed" && prev === "Resolved"));
    if (!ownReopenOrClose) {
      return forbidden(res, "Customers can only reopen or close their own resolved tickets");
    }
  }

  // Valid transition?
  if (next === prev) {
    return res.status(400).json({ success: false, message: `Ticket is already ${prev}` });
  }
  if (!STATUS_TRANSITIONS[prev]?.includes(next)) {
    return res.status(400).json({
      success: false,
      message: `Cannot change status from ${prev} to ${next}`,
    });
  }

  ticket.status = next;
  if (next === "Resolved") ticket.resolvedAt = new Date();
  if (["Open", "In Progress", "Pending"].includes(next)) ticket.resolvedAt = null; // reopened
  await ticket.save();

  await TicketHistory.create({
    ticket: ticket._id,
    action: "status_changed",
    from: prev,
    to: next,
    actor: req.user.id,
    reason,
  });

  await safeNotify(
    [ticket.createdBy, ticket.assignedTo],
    {
      type: "status_changed",
      title: "Status updated",
      message: `${ticket.ticketNumber} is now ${next}`,
      ticket: ticket._id,
    },
    { exclude: [req.user.id] }
  );

  const fresh = await populateTicket(Ticket.findById(ticket._id));
  res.json({ success: true, data: fresh });
};

/* ---------------------------- ASSIGN ---------------------------- */
// Route is already admin-only (authorize("admin")).

export const assignTicket = async (req, res) => {
  const parsed = assignSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);

  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  if (ticket.status === "Closed") {
    return res.status(400).json({
      success: false,
      message: "Reopen the ticket before assigning it",
    });
  }

  const agent = await User.findOne({
    _id: parsed.data.assignedTo,
    role: "agent",
    status: "active",
  });
  if (!agent) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: [{ field: "assignedTo", message: "Active agent not found" }],
    });
  }

  if (String(ticket.assignedTo) === String(agent._id)) {
    return res
      .status(400)
      .json({ success: false, message: "Ticket is already assigned to this agent" });
  }

  const previous = ticket.assignedTo
    ? await User.findById(ticket.assignedTo).select("fullName")
    : null;

  ticket.assignedTo = agent._id;
  await ticket.save();

  await TicketHistory.create({
    ticket: ticket._id,
    action: previous ? "reassigned" : "assigned",
    from: previous ? previous.fullName : "Unassigned",
    to: agent.fullName,
    actor: req.user.id,
    reason: parsed.data.reason,
  });

  await safeNotify([agent._id], {
    type: "ticket_assigned",
    title: "Ticket assigned to you",
    message: `${ticket.ticketNumber}: ${ticket.subject}`,
    ticket: ticket._id,
  });

  const fresh = await populateTicket(Ticket.findById(ticket._id));
  res.json({ success: true, data: fresh });
};

/* ---------------------------- ARCHIVE --------------------------- */
// Soft delete only: the ticket and its history stay in the database for audit.
// Route is already admin-only.

export const archiveTicket = async (req, res) => {
  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  ticket.isArchived = true;
  ticket.archivedAt = new Date();
  ticket.archivedBy = req.user.id;
  await ticket.save();

  await TicketHistory.create({
    ticket: ticket._id,
    action: "archived",
    actor: req.user.id,
  });

  res.json({ success: true, message: "Ticket archived" });
};

/* ---------------------------- HISTORY --------------------------- */

export const getHistory = async (req, res) => {
  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  const items = await TicketHistory.find({ ticket: ticket._id })
    .sort({ createdAt: 1 })
    .populate("actor", "fullName role");

  res.json({ success: true, data: items });
};

/* ---------------------------- COMMENTS -------------------------- */

export const listComments = async (req, res) => {
  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  const filter = { ticket: ticket._id };
  if (req.user.role === "customer") filter.visibility = "public";

  const items = await TicketComment.find(filter)
    .sort({ createdAt: 1 })
    .populate("author", "fullName role");

  res.json({ success: true, data: items });
};

export const addComment = async (req, res) => {
  const parsed = commentSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed);

  const ticket = await findAccessibleTicket(req);
  if (!ticket) return notFound(res);

  if (parsed.data.visibility === "internal" && req.user.role === "customer") {
    return forbidden(res);
  }

  const comment = await TicketComment.create({
    ticket: ticket._id,
    author: req.user.id,
    message: parsed.data.message,
    visibility: parsed.data.visibility,
  });
  await comment.populate("author", "fullName role");

  // Internal notes must never reach the customer
  const isInternal = comment.visibility === "internal";
  const recipients = isInternal
    ? [ticket.assignedTo, ...(await getAdminIds())]
    : [ticket.createdBy, ticket.assignedTo, ...(ticket.assignedTo ? [] : adminIds)];

  await safeNotify(
    recipients,
    {
      type: "comment_added",
      title: isInternal ? "New internal note" : "New comment",
      message: `${ticket.ticketNumber}: ${isInternal ? "internal note" : "comment"} from ${comment.author.fullName}`,
      ticket: ticket._id,
    },
    { exclude: [req.user.id] }
  );

  res.status(201).json({ success: true, data: comment });
};