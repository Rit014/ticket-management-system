import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useRegisterMutation } from "../../features/auth/authApi";
import AuthLayout from "../../layouts/AuthLayout";
import PasswordInput from "../../components/PasswordInput";
import { COMPANY } from "../../config/company";

interface ApiError {
  data?: {
    message?: string;
    errors?: { field: string; message: string }[];
  };
}

const empty = {
  fullName: "",
  email: "",
  mobile: "",
  password: "",
  confirmPassword: "",
};

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const textFields = [
  { name: "fullName", label: "Full name", type: "text", auto: "name" },
  { name: "email", label: "Email", type: "email", auto: "email" },
  { name: "mobile", label: "Mobile (e.g. +919876543210)", type: "tel", auto: "tel" },
] as const;

const passwordFields = [
  { name: "password", label: "Password" },
  { name: "confirmPassword", label: "Confirm password" },
] as const;

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [register, { isLoading }] = useRegisterMutation();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const onChange = (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError("");

    try {
      const email = form.email;
      await register(form).unwrap();
      setForm(empty);
      sessionStorage.setItem("pendingEmail", email);
      navigate("/verify-email", { state: { email } });
    } catch (err) {
      const data = (err as ApiError).data;
      if (data?.errors) {
        const map: Record<string, string> = {};
        data.errors.forEach((x) => (map[x.field] = x.message));
        setFieldErrors(map);
      } else {
        setFormError(data?.message ?? "Something went wrong. Try again.");
      }
    }
  };

  return (
    <AuthLayout 
      title="Create your account"
      subtitle={`Register with ${COMPANY} to raise and track support tickets.`}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
            {formError}
          </p>
        )}

        {textFields.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="mb-1.5 block text-sm font-semibold">
              {f.label}
            </label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              autoComplete={f.auto}
              value={form[f.name]}
              onChange={onChange}
              className={inputClass}
            />
            {fieldErrors[f.name] && (
              <p className="mt-1 text-sm text-red-700">{fieldErrors[f.name]}</p>
            )}
          </div>
        ))}

        <div className="grid gap-4 sm:grid-cols-2">
          {passwordFields.map((f) => (
            <div key={f.name}>
              <label htmlFor={f.name} className="mb-1.5 block text-sm font-semibold">
                {f.label}
              </label>
              <PasswordInput
                id={f.name}
                name={f.name}
                value={form[f.name]}
                onChange={onChange}
                autoComplete="new-password"
              />
              {fieldErrors[f.name] && (
                <p className="mt-1 text-sm text-red-700">{fieldErrors[f.name]}</p>
              )}
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-xl bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {isLoading ? "Creating account..." : "Create account"}
        </button>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}