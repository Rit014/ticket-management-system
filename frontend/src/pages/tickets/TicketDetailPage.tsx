import { Link, useParams } from "react-router-dom";
import { useGetTicketQuery } from "../../features/tickets/ticketApi";
import { StatusBadge, PriorityBadge } from "../../components/Badges";
import TicketComments from "../../components/TicketComments";
import TicketActions from "../../components/TicketActions";
import TicketHistory from "../../components/TicketHistory";
import TicketAttachments from "../../components/TicketAttachments";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{value}</dd>
    </div>
  );
}

export default function TicketDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, error } = useGetTicketQuery(id ?? "", { skip: !id });
  const ticket = data?.data;

  const notFound =
    isError &&
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 404;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link to="/tickets" className="text-sm font-semibold text-brand">
        &larr; Back to tickets
      </Link>

      {isLoading && <p className="text-sm text-slate-600">Loading ticket...</p>}
      {notFound && <p role="alert" className="text-sm text-red-800">Ticket not found.</p>}
      {isError && !notFound && (
        <p role="alert" className="text-sm text-red-800">
          Could not load the ticket. Refresh the page and try again.
        </p>
      )}

      {ticket && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
              <p className="text-sm font-semibold text-slate-500">{ticket.ticketNumber}</p>
              <h1 className="text-2xl font-bold text-slate-900">{ticket.subject}</h1>
              <div className="flex gap-2">
                <StatusBadge value={ticket.status} />
                <PriorityBadge value={ticket.priority} />
              </div>
              <p className="whitespace-pre-wrap pt-2 text-sm text-slate-800">{ticket.description}</p>
            </section>

            <TicketComments ticketId={ticket._id} />
            <TicketAttachments ticketId={ticket._id} />
          </div>

          <div className="space-y-4">
            <aside className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Details</h2>
              <dl className="space-y-3">
                <Row label="Category" value={ticket.category} />
                <Row label="Department" value={ticket.department?.name ?? "-"} />
                <Row label="Created by" value={ticket.createdBy?.fullName ?? "-"} />
                <Row label="Assigned to" value={ticket.assignedTo?.fullName ?? "Not assigned yet"} />
                <Row label="Created" value={new Date(ticket.createdAt).toLocaleString()} />
                <Row label="Last updated" value={new Date(ticket.updatedAt).toLocaleString()} />
              </dl>
            </aside>

            <TicketActions ticket={ticket} />
            <TicketHistory ticketId={ticket._id} />
          </div>
        </div>
      )}
    </div>
  );
}