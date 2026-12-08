import { useState } from "react";
import type { FormEvent } from "react";
import { useSelector } from "react-redux";
import { useListCommentsQuery, useAddCommentMutation } from "../features/tickets/ticketApi";
import type { RootState } from "../app/store";

export default function TicketComments({ ticketId }: { ticketId: string }) {
  const role = useSelector((s: RootState) => s.auth.user?.role);
  const isStaff = role === "admin" || role === "agent";

  const { data, isLoading, isError, refetch } = useListCommentsQuery(ticketId);
  const [addComment, { isLoading: sending }] = useAddCommentMutation();

  const [message, setMessage] = useState("");
  const [visibility, setVisibility] = useState<"public" | "internal">("public");
  const [error, setError] = useState("");

  const comments = data?.data ?? [];

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = message.trim();
    if (!text) return;
    setError("");
    try {
      await addComment({ id: ticketId, message: text, visibility }).unwrap();
      setMessage("");
      refetch();
    } catch (err) {
      const d = (err as { data?: { message?: string } }).data;
      setError(d?.message ?? "Could not send. Try again.");
    }
  };

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="text-sm font-semibold text-slate-900">Conversation</h2>

      {isLoading && <p className="text-sm text-slate-600">Loading comments...</p>}
      {isError && (
        <p role="alert" className="text-sm text-red-800">
          Could not load comments.
        </p>
      )}
      {!isLoading && !isError && comments.length === 0 && (
        <p className="text-sm text-slate-600">No comments yet.</p>
      )}

      <ul className="space-y-3">
        {comments.map((c) => (
          <li
            key={c._id}
            className={`rounded-xl p-3 ${
              c.visibility === "internal" ? "bg-amber-50 ring-1 ring-amber-200" : "bg-stone-50"
            }`}
          >
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-slate-900">{c.author?.fullName ?? "Unknown"}</span>
              {c.author && <span className="capitalize"> ({c.author.role})</span>}
              {" · "}
              {new Date(c.createdAt).toLocaleString()}
              {c.visibility === "internal" && (
                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                  Internal note
                </span>
              )}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{c.message}</p>
          </li>
        ))}
      </ul>

      <form onSubmit={onSubmit} className="space-y-3">
        {error && (
          <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
            {error}
          </p>
        )}
        <label htmlFor="comment" className="block text-sm font-semibold">
          Add a comment
        </label>
        <textarea
          id="comment"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        <div className="flex flex-wrap items-center gap-3">
          {isStaff && (
            <select
              aria-label="Visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as "public" | "internal")}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="public">Public comment</option>
              <option value="internal">Internal note (staff only)</option>
            </select>
          )}
          <button
            type="submit"
            disabled={sending || !message.trim()}
            className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}