"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminSubNav } from "@/components/admin/AdminSubNav";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { adminApi } from "@/services/api";
import type { User, UserRole } from "@/types/auth";

export default function AdminUsersPage() {
  const { isAdmin, initialized } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setError(null);
      const res = await adminApi.listUsers({
        page: 1,
        limit: 20,
        role: roleFilter,
        search: search || undefined,
      });
      setUsers(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    }
  }, [roleFilter, search]);

  useEffect(() => {
    if (initialized && isAdmin) {
      void Promise.resolve().then(fetchUsers);
    }
  }, [initialized, isAdmin, fetchUsers]);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      const updated = await adminApi.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    }
  };

  const handleToggleActive = async (userId: string, current: boolean) => {
    try {
      const updated = await adminApi.updateUserStatus(userId, !current);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Super-Admin User Governance
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage RBAC roles (`USER`, `CREATOR`, `ADMIN`) and account status ({total} total).
            </p>
          </div>
        </div>

        <AdminSubNav />

        {!isAdmin && initialized ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            403 Forbidden — Only users with the `ADMIN` role can manage platform accounts.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by email or name..."
                className="h-10 flex-1 rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white outline-none focus:border-indigo-500"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
                className="h-10 rounded-xl border border-white/[0.08] bg-[#181C24] px-3 text-sm text-white outline-none"
              >
                <option value="">All Roles</option>
                <option value="USER">USER</option>
                <option value="CREATOR">CREATOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111827]/80">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] font-mono text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{u.full_name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          className="rounded-lg border border-white/10 bg-[#181C24] px-2.5 py-1 text-xs text-white"
                        >
                          <option value="USER">USER</option>
                          <option value="CREATOR">CREATOR</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                            u.is_active
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {u.is_active ? "ACTIVE" : "SUSPENDED"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u.id, u.is_active)}
                          className="rounded-lg border border-white/10 bg-[#181C24] px-3 py-1 text-xs text-slate-200 hover:border-indigo-500/40"
                        >
                          {u.is_active ? "Suspend" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
