import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCreateTicketMutation, CATEGORIES, PRIORITIES } from "../../features/tickets/ticketApi";
import { useListDepartmentsQuery } from "../../features/departments/departmentApi";

interface ApiError {
  data?: { message?: string; errors?: { field: string; message: string }[] };
}

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const empty = { subject: "", description: "", category: "", department: "", priority: "Medium" };

export default function NewTicketPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const { data: deptData, isLoading: loadingDepts } = useListDepartmentsQuery();
  const departments = deptData?.data ?? [];

  const onChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError("");
    try {
      const res = await createTicket(form).unwrap();
      navigate(`/tickets/${res.data._id}`);
    } catch (err) {
      const data = (err as ApiError).data;
      if (data?.errors) {
        const map: Record<string, string> = {};
        data.errors.forEach((x) => (map[x.field] = x.message));
        setFieldErrors(map);
      } else {
        setFormError(data?.message ?? "Could not create the ticket. Try again.");
      }
    }
  };

  const error = (field: string) =>
    fieldErrors[field] ? <p className="mt-1 text-sm text-red-700">{fieldErrors[field]}</p> : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/tickets" className="text-sm font-semibold text-brand">
        &larr; Back to tickets
      </Link>
      <h1 className="text-2xl font-bold text-slate-900">New ticket</h1>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200"
      >
        {formError && (
          <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
            {formError}
          </p>
        )}

        <div>
          <label htmlFor="subject" className="mb-1.5 block text-sm font-semibold">
            Subject
          </label>
          <input id="subject" name="subject" value={form.subject} onChange={onChange} className={inputClass} />
          {error("subject")}
        </div>

        <div>
          <label htmlFor="description" className="mb-1.5 block text-sm font-semibold">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={5}
            value={form.description}
            onChange={onChange}
            className={inputClass}
          />
          {error("description")}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="category" className="mb-1.5 block text-sm font-semibold">
              Category
            </label>
            <select id="category" name="category" value={form.category} onChange={onChange} className={inputClass}>
              <option value="">Select...</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {error("category")}
          </div>

          <div>
            <label htmlFor="department" className="mb-1.5 block text-sm font-semibold">
              Department
            </label>
            <select id="department" name="department" value={form.department} onChange={onChange} className={inputClass}>
              <option value="">{loadingDepts ? "Loading..." : "Select..."}</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
            {error("department")}
          </div>

          <div>
            <label htmlFor="priority" className="mb-1.5 block text-sm font-semibold">
              Priority
            </label>
            <select id="priority" name="priority" value={form.priority} onChange={onChange} className={inputClass}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {error("priority")}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {isLoading ? "Creating..." : "Create ticket"}
        </button>
      </form>
    </div>
  );
}