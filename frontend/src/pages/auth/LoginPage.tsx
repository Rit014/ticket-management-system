import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLoginMutation } from "../../features/auth/authApi";
import AuthLayout from "../../layouts/AuthLayout";
import PasswordInput from "../../components/PasswordInput";

export default function LoginPage() {
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await login({ identifier, password }).unwrap();
      navigate("/dashboard");
    } catch (err) {
      const data = (
        err as { data?: { message?: string; code?: string; email?: string } }
      ).data;

      if (data?.code === "NOT_VERIFIED" && data.email) {
        sessionStorage.setItem("pendingEmail", data.email);
        navigate("/verify-email", { state: { email: data.email } });
        return;
      }

      setError(data?.message ?? "Could not reach the server. Try again.");
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to your Smart Tickets account.">
      <form onSubmit={onSubmit} className="space-y-5">
        {error && (
          <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="identifier" className="mb-1.5 block text-sm font-semibold">
            Email or mobile number
          </label>
          <input
            id="identifier"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-brand">
              Forgot password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-xl bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {isLoading ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center text-sm text-slate-600">
          New to Smart Tickets?{" "}
          <Link to="/register" className="font-semibold text-brand">
            Create account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}