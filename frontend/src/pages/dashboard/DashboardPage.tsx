import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../app/store";
import { useGetAnalyticsQuery, useGetStatisticsQuery } from "./dashboardApi"

const cards = [
  { label: "Total", key: "total", border: "border-t-slate-800" },
  { label: "Open", key: "Open", border: "border-t-blue-600" },
  { label: "In Progress", key: "In Progress", border: "border-t-brand" },
  { label: "Pending", key: "Pending", border: "border-t-amber-500" },
  { label: "Resolved", key: "Resolved", border: "border-t-green-600" },
  { label: "Closed", key: "Closed", border: "border-t-slate-400" },
] as const;

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

const formatHours = (h: number | null) => {
  if (h === null) return "No resolved tickets yet";
  return h < 48 ? `${h} hours` : `${Math.round((h / 24) * 10) / 10} days`;
};

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-2 text-center text-sm text-slate-500">{text}</p>;
}

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-700">{label}</span>
        <span className="font-semibold text-slate-900">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-stone-100">
        <div className="h-2 rounded-full bg-brand" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const token = useSelector((s: RootState) => s.auth.accessToken);
  const firstName = user?.fullName?.split(" ")[0];
  const canSeeReports = user?.role === "admin" || user?.role === "agent";
  const isAdmin = user?.role === "admin";

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const range = { from: from || undefined, to: to || undefined };

  const stats = useGetStatisticsQuery(range);
  const analytics = useGetAnalyticsQuery(range, { skip: !canSeeReports });

  const s = stats.data?.data;
  const a = analytics.data?.data;

  const priorityMax = a ? Math.max(...Object.values(a.byPriority), 0) : 0;
  const workloadMax = a ? Math.max(...a.agentWorkload.map((w) => w.active + w.resolved), 0) : 0;

  const cardValue = (key: (typeof cards)[number]["key"]) => {
    if (!s) return stats.isError ? "!" : "…";
    return key === "total" ? s.total : s.byStatus[key];
  };

  // The export route needs the auth header, so a plain link would not work.
  const onExport = async () => {
    setExporting(true);
    setExportError(false);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await fetch(`/api/v1/dashboard/export?${qs}`, {
        credentials: "include",
        headers: { authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("export failed");
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `tickets-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">Here is what is happening with support tickets.</p>
        </div>

        <div className="flex flex-wrap items-end gap-2 text-sm">
          <label className="text-slate-600">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 block rounded-xl border border-stone-300 bg-white px-3 py-2"
            />
          </label>
          <label className="text-slate-600">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 block rounded-xl border border-stone-300 bg-white px-3 py-2"
            />
          </label>
          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
              className="rounded-xl px-3 py-2 font-semibold text-brand hover:bg-stone-100"
            >
              Clear
            </button>
          )}
          {canSeeReports && (
            <button
              type="button"
              onClick={onExport}
              disabled={exporting}
              className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          )}
        </div>
      </div>

      {exportError && (
        <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
          Export failed. Try again.
        </p>
      )}

      {stats.isError && (
        <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
          Could not load dashboard data. Try refreshing the page.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`rounded-2xl border-t-4 bg-white p-4 shadow-sm ring-1 ring-stone-200 ${c.border}`}
          >
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{cardValue(c.key)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel title="Recent tickets">
            {!s ? (
              <Empty text={stats.isError ? "Unavailable" : "Loading..."} />
            ) : s.recentTickets.length === 0 ? (
              <Empty text="No tickets yet. They will appear here." />
            ) : (
              <ul className="divide-y divide-stone-100">
                {s.recentTickets.map((t) => (
                  <li key={t._id}>
                    <Link
                      to={`/tickets/${t._id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-stone-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{t.subject}</p>
                        <p className="text-xs text-slate-500">
                          {t.ticketNumber} &middot; {t.department?.name ?? "No department"} &middot;{" "}
                          {new Date(t.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="shrink-0 text-right text-xs">
                        <p className="font-semibold text-slate-700">{t.status}</p>
                        <p className="text-slate-500">{t.priority}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          {canSeeReports ? (
            <>
              <Panel title="Tickets by priority">
                {!a ? (
                  <Empty text={analytics.isError ? "Unavailable" : "Loading..."} />
                ) : priorityMax === 0 ? (
                  <Empty text="No data yet." />
                ) : (
                  <div className="space-y-3">
                    {Object.entries(a.byPriority).map(([k, v]) => (
                      <BarRow key={k} label={k} value={v} max={priorityMax} />
                    ))}
                  </div>
                )}
              </Panel>

              <Panel title="Resolution">
                {!a ? (
                  <Empty text="Loading..." />
                ) : (
                  <>
                    <p className="text-sm text-slate-500">Average resolution time</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">{formatHours(a.avgResolutionHours)}</p>
                    <p className="mt-1 text-xs text-slate-500">{a.resolvedCount} resolved tickets</p>
                  </>
                )}
              </Panel>

              {isAdmin && (
                <Panel title="Agent workload">
                  {!a ? (
                    <Empty text="Loading..." />
                  ) : a.agentWorkload.length === 0 ? (
                    <Empty text="No assigned tickets yet." />
                  ) : (
                    <div className="space-y-3">
                      {a.agentWorkload.map((w) => (
                        <BarRow
                          key={w._id}
                          label={`${w.name ?? "Unknown"} (${w.resolved} done)`}
                          value={w.active}
                          max={workloadMax}
                        />
                      ))}
                    </div>
                  )}
                </Panel>
              )}
            </>
          ) : (
            <Panel title="Your tickets">
              <Empty text="Open the Tickets page to see and track your requests." />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}