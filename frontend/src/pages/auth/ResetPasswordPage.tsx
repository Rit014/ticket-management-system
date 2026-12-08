import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useResetPasswordMutation } from "../../features/auth/authApi";

interface ApiError {
  data?: {
    message?: string;
    attemptsLeft?: number;
    errors?: { field: string; message: string }[];
  };
}

const empty = { otp: "", password: "", confirmPassword: "" };

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const email =
    (location.state as { email?: string } | null)?.email ??
    sessionStorage.getItem("resetEmail") ??
    undefined;

  const [form, setForm] = useState(empty);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  if (!email) return <Navigate to="/forgot-password" replace />;

  const onChange = (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError("");
    try {
      await resetPassword({ email, ...form }).unwrap();
      sessionStorage.removeItem("resetEmail");
      setDone(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      const data = (err as ApiError).data;
      if (data?.errors) {
        const map: Record<string, string> = {};
        data.errors.forEach((x) => (map[x.field] = x.message));
        setFieldErrors(map);
      } else {
        const left =
          data?.attemptsLeft !== undefined ? ` (${data.attemptsLeft} attempts left)` : "";
        setFormError((data?.message ?? "Something went wrong. Try again.") + left);
      }
    }
  };

  const fields = [
    { name: "otp", label: "6-digit code", type: "text" },
    { name: "password", label: "New password", type: "password" },
    { name: "confirmPassword", label: "Confirm new password", type: "password" },
  ] as const;

  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <h1 className="text-2xl font-bold text-slate-900">Reset password</h1>
        <p className="text-sm text-slate-600">
          Enter the code we sent to <b>{email}</b> and choose a new password.
        </p>

        {done && (
          <p role="status" className="rounded-md bg-green-100 p-3 text-sm text-green-900">
            Password updated. Taking you to log in...
          </p>
        )}
        {formError && (
          <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">
            {formError}
          </p>
        )}

        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="mb-1 block text-sm font-semibold">
              {f.label}
            </label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              inputMode={f.name === "otp" ? "numeric" : undefined}
              maxLength={f.name === "otp" ? 6 : undefined}
              value={form[f.name]}
              onChange={onChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
            {fieldErrors[f.name] && (
              <p className="mt-1 text-sm text-red-700">{fieldErrors[f.name]}</p>
            )}
          </div>
        ))}

        <button
          type="submit"
          disabled={isLoading || done}
          className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {isLoading ? "Updating..." : "Update password"}
        </button>

        <Link to="/forgot-password" className="text-sm font-semibold text-brand">
          Send a new code
        </Link>
      </form>
    </div>
  );
}