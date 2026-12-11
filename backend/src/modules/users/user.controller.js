import User from "./user.model.js";

const ROLES = ["admin", "agent", "customer"];
const USER_STATUSES = ["pending", "active", "blocked"];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listAgents = async (req, res) => {
  const agents = await User.find({ role: "agent", status: "active" }, "fullName email").sort({
    fullName: 1,
  });
  res.json({ success: true, data: agents });
};

export const listUsers = async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
  const { role, status, q } = req.query;

  const filter = {};
  if (ROLES.includes(role)) filter.role = role;
  if (USER_STATUSES.includes(status)) filter.status = status;
  if (typeof q === "string" && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 60)), "i");
    filter.$or = [{ fullName: rx }, { email: rx }, { mobile: rx }];
  }

  const [data, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ success: false, message: "Invalid id" });
  }
  if (id === req.user.id) {
    return res.status(400).json({ success: false, message: "You cannot change your own role or status" });
  }

  const update = {};
  if (req.body.role !== undefined) {
    if (!ROLES.includes(req.body.role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }
    update.role = req.body.role;
  }
  if (req.body.status !== undefined) {
    if (!USER_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    update.status = req.body.status;
  }
  if (!Object.keys(update).length) {
    return res.status(400).json({ success: false, message: "Nothing to update" });
  }

  const user = await User.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, data: user });
};