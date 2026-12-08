import { useSelector } from "react-redux";
import type { RootState } from "../../app/store";

const cards = [
  { label: "Total", border: "border-t-slate-800" },
  { label: "Open", border: "border-t-blue-600" },
  { label: "In Progress", border: "border-t-brand" },
  { label: "Pending", border: "border-t-amber-500" },
  { label: "Resolved", border: "border-t-green-600" },
  { label: "Closed", border: "border-t-slate-400" },
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

function EmptyCard({ title, text }: { title: string; text: string }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="mt-6 text-center text-sm text-slate-500">{text}</p>
    </section>
  );
}

export default function DashboardPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const firstName = user?.fullName?.split(" ")[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {greeting()}, {firstName}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Here is what is happening with support tickets.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`rounded-2xl border-t-4 bg-white p-4 shadow-sm ring-1 ring-stone-200 ${c.border}`}
          >
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className="mt-1 text-3xl font-bold text-slate-300">&mdash;</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EmptyCard title="Recent tickets" text="No tickets yet. They will appear here." />
        </div>
        <div className="space-y-4">
          <EmptyCard title="Tickets by priority" text="No data yet." />
          <EmptyCard title="Agent workload" text="No data yet." />
        </div>
      </div>
    </div>
  );
}