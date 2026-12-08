const statusStyle: Record<string, string> = {
  Open: "bg-blue-100 text-blue-800",
  "In Progress": "bg-brand-soft text-brand-dark",
  Pending: "bg-amber-100 text-amber-800",
  Resolved: "bg-green-100 text-green-800",
  Closed: "bg-slate-200 text-slate-700",
};

const priorityStyle: Record<string, string> = {
  Critical: "bg-red-100 text-red-800",
  High: "bg-orange-100 text-orange-800",
  Medium: "bg-yellow-100 text-yellow-800",
  Low: "bg-slate-200 text-slate-700",
};

const pill = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold";

export function StatusBadge({ value }: { value: string }) {
  return <span className={`${pill} ${statusStyle[value] ?? "bg-slate-200"}`}>{value}</span>;
}

export function PriorityBadge({ value }: { value: string }) {
  return <span className={`${pill} ${priorityStyle[value] ?? "bg-slate-200"}`}>{value}</span>;
}