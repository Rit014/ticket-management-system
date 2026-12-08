import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLoginMutation } from "../../features/auth/authApi";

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
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <h1 className="text-2xl font-bold text-slate-900">Log in</h1>

        {error && (
          <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="identifier" className="mb-1 block text-sm font-semibold">
            Email or mobile
          </label>
          <input
            id="identifier"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-semibold">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </div>
        <Link to="/forgot-password" className="block text-sm font-semibold text-brand">
          Forgot password?
        </Link>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {isLoading ? "Logging in..." : "Log in"}
        </button>

        <p className="text-sm">
          New here?{" "}
          <Link to="/register" className="font-semibold text-brand">
            Create account
          </Link>
        </p>
      </form>
    </div>
  );
}