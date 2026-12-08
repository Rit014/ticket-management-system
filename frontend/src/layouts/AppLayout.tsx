import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { COMPANY } from "../config/company";

const navItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/tickets", label: "Tickets" },
  { to: "/users", label: "Users" },
  { to: "/departments", label: "Departments" },
  { to: "/notifications", label: "Notifications" },
  { to: "/settings", label: "Settings" },
];

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const onLogout = () => {
    // Replace with your real logout (e.g. await logout().unwrap(), dispatch clear auth)
    sessionStorage.clear();
    navigate("/login");
  };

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
          {navItems.map((item) => (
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
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onLogout}
            className="w-full rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
          >
            Log out
          </button>
          <p className="mt-3 px-4 text-xs text-slate-400">{COMPANY}</p>
        </div>
      </aside>

      {/* Page content */}
      <main className="min-w-0 flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}