import mongoose from "mongoose";

export const CATEGORIES = ["Technical", "Billing", "Account", "General"];
export const PRIORITIES = ["Low", "Medium", "High", "Critical"];
export const STATUSES = ["Open", "In Progress", "Pending", "Resolved", "Closed"];

// Which status can move to which (checked on the server)
export const STATUS_TRANSITIONS = {
  Open: ["In Progress", "Pending", "Resolved", "Closed"],
  "In Progress": ["Pending", "Resolved"],
  Pending: ["In Progress", "Resolved"],
  Resolved: ["Closed", "Open", "In Progress"],
  Closed: ["Open"],
};

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: CATEGORIES, required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    priority: { type: String, enum: PRIORITIES, default: "Medium" },
    status: { type: String, enum: STATUSES, default: "Open" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

ticketSchema.index({ createdBy: 1, createdAt: -1 });
ticketSchema.index({ assignedTo: 1, status: 1 });
ticketSchema.index({ status: 1, priority: 1 });
ticketSchema.index({ isArchived: 1, createdAt: -1 });

export default mongoose.model("Ticket", ticketSchema);