import Notification from "./notification.model.js";
import User from "../users/user.model.js";

export const getAdminIds = () => User.find({ role: "admin", status: "active" }).distinct("_id");

// Never lets a notification failure break the main request.
export const notify = async (recipients, { type, title, message, ticket }, { exclude = [] } = {}) => {
  try {
    const skip = new Set(exclude.filter(Boolean).map(String));
    const ids = [...new Set(recipients.filter(Boolean).map(String))].filter((id) => !skip.has(id));
    if (!ids.length) return;
    await Notification.insertMany(ids.map((recipient) => ({ recipient, type, title, message, ticket })));
  } catch (err) {
    console.error("Notification failed:", err.message);
  }
};