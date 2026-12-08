import mongoose from "mongoose";

const historySchema = new mongoose.Schema(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true },
    action: {
      type: String,
      enum: ["created", "status_changed", "assigned", "priority_changed"],
      required: true,
    },
    from: { type: String, default: null },
    to: { type: String, default: null },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, default: "" },
  },
  { timestamps: true }
);

historySchema.index({ ticket: 1, createdAt: 1 });

export default mongoose.model("TicketHistory", historySchema);