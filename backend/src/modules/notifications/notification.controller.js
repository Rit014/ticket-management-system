import mongoose from "mongoose";
import Notification from "./notification.model.js";

export const listNotifications = async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const filter = { recipient: req.user.id };
  if (req.query.unread === "true") filter.isRead = false;

  const [data, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("ticket", "ticketNumber subject")
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user.id, isRead: false }),
  ]);

  res.json({
    success: true,
    data,
    unreadCount,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

export const markRead = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid id" });
  }
  // recipient in the filter = users can only touch their own notifications
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id },
    { isRead: true },
    { new: true }
  );
  if (!n) return res.status(404).json({ success: false, message: "Notification not found" });
  res.json({ success: true, data: n });
};

export const markAllRead = async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
  res.json({ success: true, message: "All notifications marked as read" });
};