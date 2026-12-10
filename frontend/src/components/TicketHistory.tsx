import { useGetHistoryQuery } from "../features/tickets/ticketApi";

const label: Record<string, string> = {
  created: "Ticket created",
  updated: "Ticket edited",
  status_changed: "Status changed",
  priority_changed: "Priority changed",
  assigned: "Assigned",
  reassigned: "Reassigned",
  archived: "Archived",
};

export default function TicketHistory({ ticketId }: { ticketId: string }) {
  const { data, isLoading, isError } = useGetHistoryQuery(ticketId);
  const items = data?.data ?? [];

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="mb-3 text-sm font-semibold text-slate-900">History</h2>
      {isLoading && <p className="text-sm text-slate-600">Loading history...</p>}
      {isError && (
        <p role="alert" className="text-sm text-red-800">
          Could not load history.
        </p>
      )}
      <ol className="space-y-3 border-l-2 border-stone-200 pl-4">
        {items.map((h) => (
          <li key={h._id} className="text-sm">
            <p className="font-semibold text-slate-900">
              {label[h.action] ?? h.action}
              {h.from || h.to ? (
                <span className="font-normal text-slate-700">
                  {": "}
                  {h.from ? `${h.from} → ` : ""}
                  {h.to}
                </span>
              ) : null}
            </p>
            {h.reason && <p className="text-slate-600">Reason: {h.reason}</p>}
            <p className="text-xs text-slate-500">
              {h.actor?.fullName ?? "System"} · {new Date(h.createdAt).toLocaleString()}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}