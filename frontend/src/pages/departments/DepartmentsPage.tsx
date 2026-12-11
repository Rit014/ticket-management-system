import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useListDepartmentsQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
} from "../../features/departments/departmentApi";
import type { Department } from "../../features/departments/departmentApi";
import type { RootState } from "../../app/store";

const field =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const errorText = (err: unknown, fallback: string) => {
  const d = (err as { data?: { message?: string; errors?: { message: string }[] } }).data;
  return d?.errors?.[0]?.message ?? d?.message ?? fallback;
};

export default function DepartmentsPage() {
  const role = useSelector((s: RootState) => s.auth.user?.role);
  const { data, isLoading, isError } = useListDepartmentsQuery();
  const [createDepartment, { isLoading: creating }] = useCreateDepartmentMutation();
  const [updateDepartment, { isLoading: saving }] = useUpdateDepartmentMutation();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  if (role !== "admin") return <Navigate to="/dashboard" replace />;

  const departments = data?.data ?? [];

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await createDepartment({ name, description: description || undefined }).unwrap();
      setName("");
      setDescription("");
    } catch (err) {
      setError(errorText(err, "Could not create the department."));
    }
  };

  const startEdit = (d: Department) => {
    setEditId(d._id);
    setEditName(d.name);
    setEditDescription(d.description);
    setError("");
  };

  const saveEdit = async () => {
    if (!editId) return;
    setError("");
    try {
      await updateDepartment({ id: editId, name: editName, description: editDescription }).unwrap();
      setEditId(null);
    } catch (err) {
      setError(errorText(err, "Could not save the changes."));
    }
  };

  const toggleStatus = async (d: Department) => {
    setError("");
    try {
      await updateDepartment({
        id: d._id,
        status: d.status === "active" ? "inactive" : "active",
      }).unwrap();
    } catch (err) {
      setError(errorText(err, "Could not change the status."));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Departments</h1>

      {error && (
        <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-900">
          {error}
        </p>
      )}

      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
      >
        <div>
          <label htmlFor="dept-name" className="mb-1.5 block text-sm font-semibold">
            Name
          </label>
          <input id="dept-name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="dept-desc" className="mb-1.5 block text-sm font-semibold">
            Description (optional)
          </label>
          <input
            id="dept-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={field}
          />
        </div>
        <button
          type="submit"
          disabled={creating || name.trim().length < 2}
          className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {creating ? "Adding..." : "Add department"}
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-600">Loading departments...</p>
        ) : isError ? (
          <p role="alert" className="p-6 text-sm text-red-800">
            Could not load departments. Refresh the page and try again.
          </p>
        ) : departments.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">No departments yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d._id} className="border-b border-stone-100 last:border-0">
                  {editId === d._id ? (
                    <>
                      <td className="px-4 py-3">
                        <input
                          aria-label="Department name"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className={field}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          aria-label="Department description"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className={field}
                        />
                      </td>
                      <td className="px-4 py-3 capitalize">{d.status}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <button
                          onClick={saveEdit}
                          disabled={saving || editName.trim().length < 2}
                          className="mr-3 font-semibold text-brand disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button onClick={() => setEditId(null)} className="font-semibold text-slate-600">
                          Cancel
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-semibold">{d.name}</td>
                      <td className="px-4 py-3 text-slate-700">{d.description || "-"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            d.status === "active"
                              ? "bg-green-100 text-green-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {d.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <button onClick={() => startEdit(d)} className="mr-3 font-semibold text-brand">
                          Edit
                        </button>
                        <button
                          onClick={() => toggleStatus(d)}
                          disabled={saving}
                          className="font-semibold text-slate-600 disabled:opacity-50"
                        >
                          {d.status === "active" ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-sm text-slate-600">
        Inactive departments no longer appear in the New ticket form. Existing tickets keep their
        department.
      </p>
    </div>
  );
}