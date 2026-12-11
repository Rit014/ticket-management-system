import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useGetUsersQuery, useUpdateUserMutation } from "../../features/users/userAPi"

const ROLES = ["admin", "agent", "customer"];
const STATUSES = ["pending", "active", "blocked"];

export default function UsersPage() {
  const me = useSelector((s: any) => s.auth.user);
  const myId = me?.id ?? me?._id;

  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const { data, isLoading, isFetching } = useGetUsersQuery({
    page,
    limit: 10,
    q: search || undefined,
    role: role || undefined,
    status: status || undefined,
  });
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation();

  if (me && me.role !== "admin") return <Navigate to="/" replace />;

  const change = async (id: string, patch: { role?: string; status?: string }) => {
    setError("");
    try {
      await updateUser({ id, ...patch }).unwrap();
    } catch (err: any) {
      setError(err?.data?.message || "Could not update user");
    }
  };

  const users = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Users</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="min-w-[220px] flex-1 rounded-lg border px-3 py-2"
          placeholder="Search by name, email or mobile"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { setSearch(q); setPage(1); }
          }}
        />
        <button
          className="rounded-lg border px-4 py-2 font-semibold"
          onClick={() => { setSearch(q); setPage(1); }}
        >
          Search
        </button>
        <select
          className="rounded-lg border px-3 py-2"
          value={role}
          onChange={(e) => { setRole(e.target.value); setPage(1); }}
        >
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select
          className="rounded-lg border px-3 py-2"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-gray-500">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Mobile</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              <th className="p-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td className="p-3" colSpan={6}>Loading users...</td></tr>
            )}
            {!isLoading && users.length === 0 && (
              <tr><td className="p-3" colSpan={6}>No users found.</td></tr>
            )}
            {users.map((u) => {
              const isMe = u._id === myId;
              return (
                <tr key={u._id} className="border-t">
                  <td className="p-3 font-medium">
                    {u.fullName} {isMe && <span className="text-xs text-gray-500">(you)</span>}
                  </td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">{u.mobile}</td>
                  <td className="p-3">
                    <select
                      aria-label={`Role for ${u.fullName}`}
                      className="rounded-md border px-2 py-1"
                      value={u.role}
                      disabled={isMe || saving}
                      onChange={(e) => change(u._id, { role: e.target.value })}
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="p-3">
                    <select
                      aria-label={`Status for ${u.fullName}`}
                      className="rounded-md border px-2 py-1"
                      value={u.status}
                      disabled={isMe || saving}
                      onChange={(e) => change(u._id, { status: e.target.value })}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="p-3">{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span>
          Page {pagination?.page ?? 1} of {pagination?.pages ?? 1} ({pagination?.total ?? 0} users)
          {isFetching && " · updating..."}
        </span>
        <div className="flex gap-2">
          <button
            className="rounded-lg border px-3 py-1 disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <button
            className="rounded-lg border px-3 py-1 disabled:opacity-50"
            disabled={!pagination || page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}