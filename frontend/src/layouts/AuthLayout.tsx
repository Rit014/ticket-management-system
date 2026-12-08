import type { ReactNode } from "react";
import { COMPANY } from "../config/company";

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const points = [
  "Raise and track support tickets in one place",
  "Role-based access for admins, agents and customers",
  "Accounts secured with email and mobile verification",
];

export default function AuthLayout({ title, subtitle, children }: Props) {
  return (
    <div className="min-h-screen bg-page lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-sidebar p-12 lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
            S
          </span>
          <span className="text-lg font-bold text-white">Smart Tickets</span>
        </div>

        <div>
          <h2 className="text-3xl font-bold leading-tight text-white">
            Support, organised and on time.
          </h2>
          <p className="mt-3 max-w-md text-slate-400">
            A ticket management platform by {COMPANY}
          </p>
          <ul className="mt-8 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-sm text-slate-300">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-slate-400">{COMPANY}</p>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center p-6 lg:min-h-0">
        <div className="w-full max-w-md">
          <p className="mb-6 text-center text-sm font-semibold text-brand lg:hidden">
            {COMPANY}
          </p>
          <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <footer className="mt-10 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} {COMPANY} All rights reserved.
        </footer>
      </main>
    </div>
  );
}