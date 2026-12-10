import { useState } from "react";
import { Link } from "react-router-dom";
import {
  useListNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} from "../../features/notifications/notificationApi";

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading, isError } = useListNotificationsQuery({
    page,
    limit: 10,
    unread: unreadOnly,
  });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

  const items = data?.data ?? [];
  const pages = data?.pagination.pages ?? 1;
  const unread = data?.unreadCount ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => {
                setUnreadOnly(e.target.checked);
                setPage(1);
              }}
            />
            Unread only
          </label>
          <button
            onClick={() => markAll()}
            disabled={unread === 0 || markingAll}
            className="rounded-xl border border-brand px-4 py-2 text-sm font-semibold text-brand disabled:opacity-50"
          >
            Mark all as read
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-600">Loading notifications...</p>
        ) : isError ? (
          <p role="alert" className="p-6 text-sm text-red-800">
            Could not load notifications. Refresh the page and try again.
          </p>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            {unreadOnly ? "No unread notifications." : "No notifications yet."}
          </p>
        ) : (
          <ul>
            {items.map((n) => (
              <li
                key={n._id}
                className={`flex items-start justify-between gap-3 border-b border-stone-100 p-4 last:border-0 ${
                  n.isRead ? "" : "bg-brand-soft/40"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {!n.isRead && (
                      <span
                        aria-label="Unread"
                        className="mr-2 inline-block h-2 w-2 rounded-full bg-brand"
                      />
                    )}
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-700">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(n.createdAt).toLocaleString()}
                    {n.ticket && (
                      <>
                        {" · "}
                        <Link
                          to={`/tickets/${n.ticket._id}`}
                          onClick={() => !n.isRead && markRead(n._id)}
                          className="font-semibold text-brand"
                        >
                          Open {n.ticket.ticketNumber}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n._id)}
                    className="shrink-0 text-xs font-semibold text-brand"
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {items.length > 0 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-slate-600">
            Page {page} of {pages}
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