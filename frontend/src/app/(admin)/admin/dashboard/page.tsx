<<<<<<< HEAD
﻿"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminSubNav } from "@/components/admin/AdminSubNav";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { adminApi } from "@/services/api";
import type { AdminStatsResponse } from "@/types/auth";

export default function AdminDashboardPage() {
  const { isAdmin, initialized } = useAuth();
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin metrics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialized && isAdmin) {
      void Promise.resolve().then(loadStats);
    }
  }, [initialized, isAdmin, loadStats]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Super-Admin Operations Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Platform-wide RBAC governance, account health, and administrative consoles.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => void loadStats()}
              disabled={loading}
              className="rounded-xl border border-white/[0.08] bg-[#181C24] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-500/40 hover:text-white disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh Metrics"}
            </button>
          )}
        </div>

        <AdminSubNav />

        {!isAdmin && initialized ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            403 Forbidden — Only users with the `ADMIN` role can access the Super-Admin Operations Dashboard.
          </div>
        ) : (
          <>
            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/[0.08] bg-[#12161F] p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Total Accounts
                </p>
                <p className="mt-2 text-3xl font-bold text-white">
                  {stats ? stats.total_users : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/20 bg-[#12161F] p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-300/80">
                  Active Users
                </p>
                <p className="mt-2 text-3xl font-bold text-emerald-300">
                  {stats ? stats.active_users : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-rose-500/20 bg-[#12161F] p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-rose-300/80">
                  Suspended
                </p>
                <p className="mt-2 text-3xl font-bold text-rose-300">
                  {stats ? stats.suspended_users : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-indigo-500/20 bg-[#12161F] p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-indigo-300/80">
                  Verified Emails
                </p>
                <p className="mt-2 text-3xl font-bold text-indigo-300">
                  {stats ? stats.verified_users : "—"}
                </p>
              </div>
            </div>

            {/* Role Breakdown + Quick Actions */}
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-white/[0.08] bg-[#12161F] p-5">
                <h2 className="text-sm font-semibold text-white">
                  RBAC Role Distribution
                </h2>
                <div className="mt-4 space-y-3 text-sm">
                  {(["ADMIN", "CREATOR", "USER"] as const).map((roleKey) => (
                    <div
                      key={roleKey}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#181C24] px-3.5 py-2.5"
                    >
                      <span className="font-mono text-xs font-semibold text-slate-300">
                        {roleKey}
                      </span>
                      <span className="font-semibold text-white">
                        {stats?.users_by_role?.[roleKey] ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#12161F] p-5 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">
                    Recent Accounts
                  </h2>
                  <Link
                    href={ROUTES.ADMIN_USERS}
                    className="text-xs font-semibold text-amber-300 hover:underline"
                  >
                    Manage all users →
                  </Link>
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.06] text-slate-400">
                      <tr>
                        <th className="pb-2.5 font-semibold">User</th>
                        <th className="pb-2.5 font-semibold">Role</th>
                        <th className="pb-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {stats?.recent_users.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5">
                            <p className="font-medium text-white">{u.full_name}</p>
                            <p className="text-slate-400">{u.email}</p>
                          </td>
                          <td className="py-2.5 font-mono text-slate-300">
                            {u.role}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                u.is_active
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              {u.is_active ? "Active" : "Suspended"}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {(!stats || stats.recent_users.length === 0) && (
                        <tr>
                          <td
                            colSpan={3}
                            className="py-6 text-center text-slate-400"
                          >
                            {loading ? "Loading accounts..." : "No accounts found."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
=======
﻿export default function Page() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <h1 className="text-2xl font-semibold">(admin)/admin/dashboard</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Coming soon.
      </p>
    </main>
  );
}
>>>>>>> upstream/main
