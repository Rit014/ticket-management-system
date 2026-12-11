import Notification from "./notification.model.js";
import User from "../users/user.model.js";
import { emitToUser } from "../../socket.js";
import { sendEmail } from "../../services/email.service.js";

export const getAdminIds = () => User.find({ role: "admin", status: "active" }).distinct("_id");

const emailRecipients = async (ids, { type, title, message, ticket }) => {
  try {
    const users = await User.find({
      _id: { $in: ids },
      status: "active",
      isEmailVerified: true,
      ...(type === "ticket_created" ? {} : { role: { $ne: "admin" } }),
    })
      .select("email fullName")
      .lean();

    console.log(`Email: ${users.length} of ${ids.length} recipients eligible`);

    const link = ticket ? `${process.env.CLIENT_URL}/tickets/${ticket}` : process.env.CLIENT_URL;

    await Promise.allSettled(
      users.map((u) =>
        sendEmail({
          to: u.email,
          subject: `Smart Tickets: ${title}`,
          text: `Hi ${u.fullName},\n\n${message}\n\nOpen the ticket: ${link}\n\n- Smart Tickets`,
        }).catch((err) => console.error("Email failed:", err.message))
      )
    );
  } catch (err) {
    console.error("Email notification failed:", err.message);
  }
};

// Never lets a notification failure break the main request.
export const notify = async (recipients, { type, title, message, ticket }, { exclude = [] } = {}) => {
  try {
    const skip = new Set(exclude.filter(Boolean).map(String));
    const ids = [...new Set(recipients.filter(Boolean).map(String))].filter((id) => !skip.has(id));
    if (!ids.length) return;

    const docs = await Notification.insertMany(
      ids.map((recipient) => ({ recipient, type, title, message, ticket }))
    );

    // live push to the browser
    docs.forEach((d) =>
      emitToUser(d.recipient, "notification:new", {
        _id: d._id,
        type: d.type,
        title: d.title,
        message: d.message,
        ticket: d.ticket,
        createdAt: d.createdAt,
      })
    );

    // email, in the background so the API response is not delayed
    void emailRecipients(ids, { type, title, message, ticket });
  } catch (err) {
    console.error("Notification failed:", err.message);
  }
};