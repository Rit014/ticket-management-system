import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    visibility: { type: String, enum: ["public", "internal"], default: "public" },
  },
  { timestamps: true }
);

commentSchema.index({ ticket: 1, createdAt: 1 });

export default mongoose.model("TicketComment", commentSchema);