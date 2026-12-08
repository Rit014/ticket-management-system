import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  useVerifyEmailOtpMutation,
  useVerifyMobileOtpMutation,
  useResendOtpMutation,
} from "../../features/auth/authApi";

interface ApiError {
  data?: { message?: string; attemptsLeft?: number };
}

interface OtpBoxProps {
  id: string;
  title: string;
  hint: string;
  verified: boolean;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
}

function OtpBox({ id, title, hint, verified, onVerify, onResend }: OtpBoxProps) {
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await onVerify(otp);
    } catch (err) {
      const data = (err as ApiError).data;
      const left =
        data?.attemptsLeft !== undefined ? ` (${data.attemptsLeft} attempts left)` : "";
      setError((data?.message ?? "Could not verify. Try again.") + left);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    setMessage("");
    try {
      await onResend();
      setMessage("A new code was sent.");
      setCooldown(60);
    } catch (err) {
      const data = (err as ApiError).data;
      setError(data?.message ?? "Could not resend. Try again.");
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {verified && (
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-900">
            Verified
          </span>
        )}
      </div>
      <p className="text-sm text-slate-600">{hint}</p>

      {!verified && (
        <form onSubmit={submit} className="space-y-3">
          {error && (
            <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="rounded-md bg-green-100 p-3 text-sm text-green-900">
              {message}
            </p>
          )}
          <label htmlFor={id} className="block text-sm font-semibold">
            6-digit code
          </label>
          <input
            id={id}
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 tracking-widest"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="flex-1 rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Verifying..." : "Verify"}
            </button>
            <button
              type="button"
              onClick={resend}
              disabled={cooldown > 0}
              className="flex-1 rounded-lg border border-brand py-2.5 font-semibold text-brand disabled:opacity-60"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  const location = useLocation();
  const email =
    (location.state as { email?: string } | null)?.email ??
    sessionStorage.getItem("pendingEmail") ??
    undefined;

  const [emailOk, setEmailOk] = useState(false);
  const [mobileOk, setMobileOk] = useState(false);

  const [verifyEmailOtp] = useVerifyEmailOtpMutation();
  const [verifyMobileOtp] = useVerifyMobileOtpMutation();
  const [resendOtp] = useResendOtpMutation();

  if (!email) return <Navigate to="/register" replace />;

  const bothDone = emailOk && mobileOk;
  if (bothDone) sessionStorage.removeItem("pendingEmail");

  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Verify your account</h1>
        <p className="text-sm text-slate-600">
          Verify both your email and your mobile number to activate the account.
        </p>

        <OtpBox
          id="email-otp"
          title="Email"
          hint={`Code sent to ${email}. It expires in 5 minutes.`}
          verified={emailOk}
          onVerify={async (otp) => {
            await verifyEmailOtp({ email, otp }).unwrap();
            setEmailOk(true);
          }}
          onResend={async () => {
            await resendOtp({ email, channel: "email" }).unwrap();
          }}
        />

        <OtpBox
          id="mobile-otp"
          title="Mobile"
          hint="Code sent to your mobile number. It expires in 5 minutes."
          verified={mobileOk}
          onVerify={async (otp) => {
            await verifyMobileOtp({ email, otp }).unwrap();
            setMobileOk(true);
          }}
          onResend={async () => {
            await resendOtp({ email, channel: "mobile" }).unwrap();
          }}
        />

        {bothDone && (
          <div className="space-y-2">
            <p role="status" className="rounded-md bg-green-100 p-3 text-sm text-green-900">
              Your account is active.
            </p>
            <Link to="/login" className="font-semibold text-brand">
              Go to log in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}