import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { COMPANY } from "../config/company";
import NotificationBell from "../components/NotificationBell";
import { useLogoutMutation } from "../features/auth/authApi";
import type { RootState } from "../app/store";
import { useNotificationSocket } from "../hooks/useNotificationSocket";

type Role = "admin" | "agent" | "customer";

const navItems: { to: string; label: string; roles: Role[]; ready: boolean }[] = [
  { to: "/dashboard", label: "Dashboard", roles: ["admin", "agent", "customer"], ready: true },
  { to: "/tickets", label: "Tickets", roles: ["admin", "agent", "customer"], ready: true },
  { to: "/users", label: "Users", roles: ["admin"], ready: true },
  { to: "/departments", label: "Departments", roles: ["admin"], ready: true },
  { to: "/notifications", label: "Notifications", roles: ["admin", "agent", "customer"], ready: true },
];

const initials = (name?: string) =>
  (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const user = useSelector((s: RootState) => s.auth.user);
  const [logout, { isLoading: loggingOut }] = useLogoutMutation();
  useNotificationSocket();

  const onLogout = async () => {
    await logout(); // ends the session on the server and clears the browser state
    navigate("/login");
  };

  const items = navItems.filter((n) => user && n.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-page lg:flex">
      {/* Mobile top bar */}
      <div className="flex items-center justify-between bg-sidebar px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand font-bold text-white">
            S
          </span>
          <span className="font-bold text-white">Smart Tickets</span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-white hover:bg-white/10"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Overlay (mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 px-6 py-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
            S
          </span>
          <span className="text-lg font-bold text-white">Smart Tickets</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main">
          {items.map((item) =>
            item.ready ? (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-brand text-white"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ) : (
              <span
                key={item.to}
                aria-disabled="true"
                className="block cursor-not-allowed rounded-xl px-4 py-2.5 text-sm text-slate-500"
              >
                {item.label} <span className="text-xs">(soon)</span>
              </span>
            )
          )}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-sidebar-2 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              {initials(user?.fullName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
              <p className="text-xs capitalize text-slate-400">{user?.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="w-full rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-60"
          >
            {loggingOut ? "Logging out..." : "Log out"}
          </button>
          <p className="mt-3 px-4 text-xs text-slate-400">{COMPANY}</p>
        </div>
      </aside>

      {/* Page content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-end border-b border-stone-200 bg-white px-6 py-3 lg:flex">
          <NotificationBell />
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}