import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForgotPasswordMutation } from "../../features/auth/authApi";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await forgotPassword({ email }).unwrap();
      sessionStorage.setItem("resetEmail", email);
      navigate("/reset-password", { state: { email } });
    } catch (err) {
      const data = (err as { data?: { message?: string } }).data;
      setError(data?.message ?? "Could not send the code. Try again.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <h1 className="text-2xl font-bold text-slate-900">Forgot password</h1>
        <p className="text-sm text-slate-600">
          Enter your email. If it is registered, we will send a 6-digit code.
        </p>

        {error && (
          <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-semibold">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !email}
          className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {isLoading ? "Sending..." : "Send code"}
        </button>

        <Link to="/login" className="text-sm font-semibold text-brand">
          Back to log in
        </Link>
      </form>
    </div>
  );
}