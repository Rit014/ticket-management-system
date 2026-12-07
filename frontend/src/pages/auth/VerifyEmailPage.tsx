import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  useVerifyEmailOtpMutation,
  useResendOtpMutation,
} from "../../features/auth/authApi";

interface ApiError {
  data?: { message?: string; attemptsLeft?: number };
}

export default function VerifyEmailPage() {
  const location = useLocation();
  const email =
    (location.state as { email?: string } | null)?.email ??
    sessionStorage.getItem("pendingEmail") ??
    undefined;

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  // line 1 of your four: the hooks go at the top of the component
  const [verifyEmailOtp, { isLoading: verifying }] =
    useVerifyEmailOtpMutation();
  const [resendOtp, { isLoading: resending }] = useResendOtpMutation();

  // counts down the resend button
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // no email passed from the register page: go back to register
  if (!email) return <Navigate to="/register" replace />;

  const onVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      // line 2 of your four: the await goes inside a handler
      await verifyEmailOtp({ email, otp }).unwrap();
      setVerified(true);
    } catch (err) {
      const data = (err as ApiError).data;
      const left =
        data?.attemptsLeft !== undefined
          ? ` (${data.attemptsLeft} attempts left)`
          : "";
      setError((data?.message ?? "Could not verify. Try again.") + left);
    }
  };

  const onResend = async () => {
    setError("");
    setMessage("");
    try {
      await resendOtp({ email, channel: "email" }).unwrap();
      setMessage("A new code was sent.");
      setCooldown(60);
    } catch (err) {
      const data = (err as ApiError).data;
      setError(data?.message ?? "Could not resend. Try again.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Verify your email</h1>
        <p className="text-sm text-slate-600">
          We sent a 6-digit code to <b>{email}</b>. It expires in 5 minutes.
        </p>

        {verified ? (
          <>
            <p
              role="status"
              className="rounded-md bg-green-100 p-3 text-sm text-green-900"
            >
              Email verified.
            </p>
            <Link to="/login" className="font-semibold text-brand">
              Go to log in
            </Link>
          </>
        ) : (
          <form onSubmit={onVerify} className="space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-md bg-red-100 p-3 text-sm text-red-900"
              >
                {error}
              </p>
            )}
            {message && (
              <p
                role="status"
                className="rounded-md bg-green-100 p-3 text-sm text-green-900"
              >
                {message}
              </p>
            )}

            <div>
              <label htmlFor="otp" className="mb-1 block text-sm font-semibold">
                Email code
              </label>
              <input
                id="otp"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 tracking-widest"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={verifying || otp.length !== 6}
              className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-60"
            >
              {verifying ? "Verifying..." : "Verify"}
            </button>

            <button
              type="button"
              onClick={onResend}
              disabled={cooldown > 0 || resending}
              className="w-full rounded-lg border border-brand py-2.5 font-semibold text-brand disabled:opacity-60"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
