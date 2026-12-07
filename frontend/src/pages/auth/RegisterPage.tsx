import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRegisterMutation } from "../../features/auth/authApi";
import { Link, useNavigate } from "react-router-dom";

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

export default function RegisterPage() {
  const [form, setForm] = useState(empty);
  const [register, { isLoading, isSuccess }] = useRegisterMutation();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const navigate = useNavigate();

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
      setForm(empty);
      sessionStorage.setItem("pendingEmail", email);
      navigate("/verify-email", { state: { email } });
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

  const fields = [
    { name: "fullName", label: "Full name", type: "text" },
    { name: "email", label: "Email", type: "email" },
    { name: "mobile", label: "Mobile (e.g. +919876543210)", type: "tel" },
    { name: "password", label: "Password", type: "password" },
    { name: "confirmPassword", label: "Confirm password", type: "password" },
  ] as const;

  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <h1 className="text-2xl font-bold text-slate-900">Create account</h1>

        {isSuccess && (
          <p
            role="status"
            className="rounded-md bg-green-100 p-3 text-sm text-green-900"
          >
            Registered successfully. OTP verification comes next.
          </p>
        )}
        {formError && (
          <p
            role="alert"
            className="rounded-md bg-red-100 p-3 text-sm text-red-900"
          >
            {formError}
          </p>
        )}

        {fields.map((f) => (
          <div key={f.name}>
            <label
              htmlFor={f.name}
              className="mb-1 block text-sm font-semibold"
            >
              {f.label}
            </label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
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
          disabled={isLoading}
          className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {isLoading ? "Registering..." : "Register"}
        </button>

        <p className="text-sm">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
