import { Link } from "react-router-dom";
import { useListNotificationsQuery } from "../features/notifications/notificationApi";

export default function NotificationBell() {
  const { data } = useListNotificationsQuery({ limit: 1 }, { pollingInterval: 30000 });
  const count = data?.unreadCount ?? 0;

  return (
    <Link
      to="/notifications"
      aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
      className="relative rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-50"
    >
      Alerts
      {count > 0 && (
        <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-600 px-1.5 text-center text-xs font-bold leading-5 text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}