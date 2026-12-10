import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useChangeStatusMutation,
  useAssignTicketMutation,
  useArchiveTicketMutation,
} from "../features/tickets/ticketApi";
import type { Ticket } from "../features/tickets/ticketApi";
import { useListAgentsQuery } from "../features/users/userAPi";
import type { RootState } from "../app/store";

// Mirrors the rules on the server. The server still checks everything.
const TRANSITIONS: Record<string, string[]> = {
  Open: ["In Progress", "Pending", "Resolved", "Closed"],
  "In Progress": ["Pending", "Resolved"],
  Pending: ["In Progress", "Resolved"],
  Resolved: ["Closed", "Open", "In Progress"],
  Closed: ["Open"],
};

const field =
  "rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const message = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } }).data?.message ?? fallback;

export default function TicketActions({ ticket }: { ticket: Ticket }) {
  const navigate = useNavigate();
  const user = useSelector((s: RootState) => s.auth.user);
  const isAdmin = user?.role === "admin";
  const isOwner = ticket.createdBy?._id === user?.id;
  const isAssignee = ticket.assignedTo?._id === user?.id;

  let nextStatuses: string[] = [];
  if (isAdmin || (user?.role === "agent" && isAssignee)) {
    nextStatuses = TRANSITIONS[ticket.status] ?? [];
  } else if (user?.role === "customer" && isOwner) {
    if (ticket.status === "Resolved") nextStatuses = ["Open", "Closed"];
    if (ticket.status === "Closed") nextStatuses = ["Open"];
  }

  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [agentId, setAgentId] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const [changeStatus, { isLoading: changing }] = useChangeStatusMutation();
  const [assignTicket, { isLoading: assigning }] = useAssignTicketMutation();
  const [archiveTicket, { isLoading: archiving }] = useArchiveTicketMutation();
  const { data: agentData } = useListAgentsQuery(undefined, { skip: !isAdmin });
  const agents = agentData?.data ?? [];

  if (!isAdmin && nextStatuses.length === 0) return null;

  const onStatus = async () => {
    setError("");
    setNote("");
    try {
      await changeStatus({ id: ticket._id, status, reason: reason.trim() || undefined }).unwrap();
      setStatus("");
      setReason("");
      setNote("Status updated.");
    } catch (err) {
      setError(message(err, "Could not change the status."));
    }
  };

  const onAssign = async () => {
    setError("");
    setNote("");
    try {
      await assignTicket({ id: ticket._id, assignedTo: agentId }).unwrap();
      setAgentId("");
      setNote("Ticket assigned.");
    } catch (err) {
      setError(message(err, "Could not assign the ticket."));
    }
  };

  const onArchive = async () => {
    if (!window.confirm("Archive this ticket? It will disappear from the lists.")) return;
    setError("");
    try {
      await archiveTicket(ticket._id).unwrap();
      navigate("/tickets");
    } catch (err) {
      setError(message(err, "Could not archive the ticket."));
    }
  };

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="text-sm font-semibold text-slate-900">Actions</h2>

      {error && (
        <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
          {error}
        </p>
      )}
      {note && (
        <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-900">
          {note}
        </p>
      )}

      {nextStatuses.length > 0 && (
        <div className="space-y-2">
          <label htmlFor="status" className="block text-sm font-semibold">
            Change status
          </label>
          <select id="status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${field} w-full`}>
            <option value="">Select new status...</option>
            {nextStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            aria-label="Reason (optional)"
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            className={`${field} w-full`}
          />
          <button
            onClick={onStatus}
            disabled={!status || changing}
            className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {changing ? "Updating..." : "Update status"}
          </button>
        </div>
      )}

      {isAdmin && (
        <div className="space-y-2">
          <label htmlFor="agent" className="block text-sm font-semibold">
            {ticket.assignedTo ? "Reassign to" : "Assign to"}
          </label>
          <select id="agent" value={agentId} onChange={(e) => setAgentId(e.target.value)} className={`${field} w-full`}>
            <option value="">{agents.length ? "Select an agent..." : "No agents available"}</option>
            {agents.map((a) => (
              <option key={a._id} value={a._id}>
                {a.fullName}
              </option>
            ))}
          </select>
          <button
            onClick={onAssign}
            disabled={!agentId || assigning}
            className="w-full rounded-xl border border-brand px-4 py-2.5 text-sm font-semibold text-brand disabled:opacity-60"
          >
            {assigning ? "Assigning..." : ticket.assignedTo ? "Reassign" : "Assign"}
          </button>
        </div>
      )}

      {isAdmin && (
        <button
          onClick={onArchive}
          disabled={archiving}
          className="w-full rounded-xl border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-60"
        >
          {archiving ? "Archiving..." : "Archive ticket"}
        </button>
      )}
    </section>
  );
}