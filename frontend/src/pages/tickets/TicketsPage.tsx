import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useListTicketsQuery, STATUSES, PRIORITIES } from "../../features/tickets/ticketApi";
import { StatusBadge, PriorityBadge } from "../../components/Badges";

const fieldClass =
  "rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export default function TicketsPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");

  const { data, isLoading, isFetching, isError } = useListTicketsQuery(
    {
      page,
      limit: 10,
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
    },
    { refetchOnMountOrArgChange: true }
  );

  const tickets = data?.data ?? [];
  const pages = data?.pagination.pages ?? 1;

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Tickets</h1>
        <Link
          to="/tickets/new"
          className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          + New ticket
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <form onSubmit={onSearch} className="flex flex-1 gap-2">
          <input
            aria-label="Search tickets"
            placeholder="Search by ticket number or subject"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className={`${fieldClass} min-w-0 flex-1`}
          />
          <button
            type="submit"
            className="rounded-xl border border-brand px-4 text-sm font-semibold text-brand"
          >
            Search
          </button>
        </form>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={fieldClass}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className={fieldClass}
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-600">Loading tickets...</p>
        ) : isError ? (
          <p role="alert" className="p-6 text-sm text-red-800">
            Could not load tickets. Refresh the page and try again.
          </p>
        ) : tickets.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No tickets found.{" "}
            <Link to="/tickets/new" className="font-semibold text-brand">
              Create one
            </Link>
          </p>
        ) : (
          <table className={`w-full text-left text-sm ${isFetching ? "opacity-60" : ""}`}>
            <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t._id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-semibold">
                    <Link to={`/tickets/${t._id}`} className="text-brand">
                      {t.ticketNumber}
                    </Link>
                  </td>
                  <td className="max-w-xs truncate px-4 py-3">{t.subject}</td>
                  <td className="px-4 py-3">{t.department?.name ?? "-"}</td>
                  <td className="px-4 py-3">
                    <PriorityBadge value={t.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={t.status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {tickets.length > 0 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-slate-600">
            Page {page} of {pages} ({data?.pagination.total} tickets)
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1}
              className="rounded-xl border border-stone-300 px-4 py-2 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pages}
              className="rounded-xl border border-stone-300 px-4 py-2 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}