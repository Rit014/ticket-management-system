import mongoose from "mongoose";
import { z } from "zod";
import Ticket, { STATUSES, PRIORITIES, CATEGORIES } from "../tickets/ticket.model.js";

const oid = (id) => new mongoose.Types.ObjectId(id);

const rangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

// Same visibility rules as the ticket list, written for aggregation
// (aggregate() does not auto-cast ids, so they are cast here).
const scopeMatch = (user, range) => {
  const match = { isArchived: { $ne: true } };
  if (user.role === "agent") {
    match.$or = [{ assignedTo: oid(user.id) }, { createdBy: oid(user.id) }];
  } else if (user.role === "customer") {
    match.createdBy = oid(user.id);
  }
  if (range.from || range.to) {
    match.createdAt = {};
    if (range.from) match.createdAt.$gte = range.from;
    if (range.to) {
      const end = new Date(range.to);
      end.setUTCHours(23, 59, 59, 999); // include the whole "to" day
      match.createdAt.$lte = end;
    }
  }
  return match;
};

const parseRange = (req, res) => {
  const parsed = rangeSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: "Invalid date range" });
    return null;
  }
  return parsed.data;
};

const groupCounts = async (match, field, allKeys) => {
  const rows = await Ticket.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const out = Object.fromEntries(allKeys.map((k) => [k, 0]));
  rows.forEach((r) => {
    out[r._id] = r.count;
  });
  return out;
};

const RECENT_FIELDS = "ticketNumber subject status priority createdAt updatedAt";

export const getStatistics = async (req, res) => {
  const range = parseRange(req, res);
  if (!range) return;
  const match = scopeMatch(req.user, range);

  const [byStatus, recentTickets, recentlyUpdated] = await Promise.all([
    groupCounts(match, "status", STATUSES),
    Ticket.find(match).sort({ createdAt: -1 }).limit(5).select(RECENT_FIELDS).populate("department", "name"),
    Ticket.find(match).sort({ updatedAt: -1 }).limit(5).select(RECENT_FIELDS).populate("department", "name"),
  ]);

  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  res.json({ success: true, data: { total, byStatus, recentTickets, recentlyUpdated } });
};

// Admin: full reports. Agent: same reports, limited to their own tickets.
export const getAnalytics = async (req, res) => {
  const range = parseRange(req, res);
  if (!range) return;
  const match = scopeMatch(req.user, range);

  const [byPriority, byCategory, byDepartment, resolution] = await Promise.all([
    groupCounts(match, "priority", PRIORITIES),
    groupCounts(match, "category", CATEGORIES),
    Ticket.aggregate([
      { $match: match },
      { $group: { _id: "$department", count: { $sum: 1 } } },
      { $lookup: { from: "departments", localField: "_id", foreignField: "_id", as: "dept" } },
      { $project: { _id: 0, name: { $arrayElemAt: ["$dept.name", 0] }, count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Ticket.aggregate([
      { $match: { ...match, resolvedAt: { $ne: null } } },
      {
        $group: {
          _id: null,
          avgHours: { $avg: { $divide: [{ $subtract: ["$resolvedAt", "$createdAt"] }, 3600000] } },
          resolvedCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  let agentWorkload = [];
  if (req.user.role === "admin") {
    agentWorkload = await Ticket.aggregate([
      { $match: { ...match, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: "$assignedTo",
          active: { $sum: { $cond: [{ $in: ["$status", ["Open", "In Progress", "Pending"]] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $in: ["$status", ["Resolved", "Closed"]] }, 1, 0] } },
        },
      },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      // only the name is projected, so no other user fields can leak
      { $project: { _id: 1, active: 1, resolved: 1, name: { $arrayElemAt: ["$user.fullName", 0] } } },
      { $sort: { active: -1 } },
      { $limit: 10 },
    ]);
  }

  res.json({
    success: true,
    data: {
      byPriority,
      byCategory,
      byDepartment,
      avgResolutionHours: resolution[0] ? Math.round(resolution[0].avgHours * 10) / 10 : null,
      resolvedCount: resolution[0]?.resolvedCount ?? 0,
      agentWorkload,
    },
  });
};

// CSV export (no extra library). Leading = + - @ are escaped to block CSV formula injection.
const cell = (v) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export const exportTickets = async (req, res) => {
  const range = parseRange(req, res);
  if (!range) return;

  const tickets = await Ticket.find(scopeMatch(req.user, range))
    .sort({ createdAt: -1 })
    .limit(10000)
    .populate("department", "name")
    .populate("createdBy", "fullName")
    .populate("assignedTo", "fullName")
    .lean();

  const header = ["Ticket Number", "Subject", "Category", "Department", "Priority", "Status", "Created By", "Assigned To", "Created At", "Resolved At"];
  const rows = tickets.map((t) => [
    t.ticketNumber, t.subject, t.category, t.department?.name, t.priority, t.status,
    t.createdBy?.fullName, t.assignedTo?.fullName,
    t.createdAt?.toISOString(), t.resolvedAt?.toISOString(),
  ]);

  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="tickets.csv"');
  res.send(csv);
};