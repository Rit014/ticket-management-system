import { z } from "zod";
import { STATUSES, PRIORITIES, CATEGORIES } from "./ticket.constant.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

// strictObject rejects unknown keys, so a client cannot sneak in
// createdBy, status, assignedTo, ticketNumber, etc.
export const createTicketSchema = z.strictObject({
  subject: z.string().trim().min(3, "Subject is too short").max(150),
  description: z.string().trim().min(10, "Please describe the issue").max(5000),
  category: z.enum(CATEGORIES),
  department: objectId,
  priority: z.enum(PRIORITIES).default("Medium"),
});

export const updateTicketSchema = z
  .strictObject({
    subject: z.string().trim().min(3).max(150),
    description: z.string().trim().min(10).max(5000),
    category: z.enum(CATEGORIES),
    priority: z.enum(PRIORITIES),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const changeStatusSchema = z.strictObject({
  status: z.enum(STATUSES),
  reason: z.string().trim().max(500).optional(),
});

export const assignSchema = z.strictObject({
  assigneeId: objectId,
  reason: z.string().trim().max(500).optional(),
});

export const listTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  category: z.enum(CATEGORIES).optional(),
  department: objectId.optional(),
  assignedTo: objectId.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sort: z.enum(["newest", "oldest", "priority", "updated"]).default("newest"),
});

export const ticketIdParamSchema = z.object({ id: objectId });