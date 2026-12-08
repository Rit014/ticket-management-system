export const STATUSES = ["Open", "In Progress", "Pending", "Resolved", "Closed"];
export const PRIORITIES = ["Low", "Medium", "High", "Critical"];
export const CATEGORIES = ["Technical", "Billing", "Account", "Feature Request", "General"];

export const STATUS_TRANSITIONS = {
  Open: ["In Progress", "Pending", "Closed"],
  "In Progress": ["Pending", "Resolved", "Open"],
  Pending: ["In Progress", "Resolved", "Closed"],
  Resolved: ["Closed", "In Progress"],
  Closed: ["Open"],
};

export const HISTORY_ACTIONS = [
  "CREATED",
  "STATUS_CHANGED",
  "PRIORITY_CHANGED",
  "ASSIGNED",
  "REASSIGNED",
  "UPDATED",
  "ARCHIVED",
];