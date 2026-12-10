import User from "./user.model.js";

export const listAgents = async (req, res) => {
  const agents = await User.find({ role: "agent", status: "active" }, "fullName email").sort({
    fullName: 1,
  });
  res.json({ success: true, data: agents });
};