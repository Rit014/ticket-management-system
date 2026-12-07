import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useLogoutMutation } from "../../features/auth/authApi";
import type { RootState } from "../../app/store";

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useSelector((s: RootState) => s.auth.user);
  const [logout, { isLoading }] = useLogoutMutation();

  const onLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-page p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2">
        Welcome, {user?.fullName} ({user?.role})
      </p>
      <button
        onClick={onLogout}
        disabled={isLoading}
        className="mt-4 rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-60"
      >
        {isLoading ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}