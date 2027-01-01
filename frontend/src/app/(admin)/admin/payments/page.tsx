<<<<<<< HEAD
﻿"use client";

import { AdminSubNav } from "@/components/admin/AdminSubNav";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/useAuth";

export default function AdminPaymentsPage() {
  const { isAdmin, initialized } = useAuth();

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Financial Ledger &amp; Payouts
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor course purchases, creator payouts, and platform revenue.
          </p>
        </div>

        <AdminSubNav />

        {!isAdmin && initialized ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            403 Forbidden — Only users with the `ADMIN` role can access financial governance.
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#12161F] p-8 text-center">
            <p className="text-sm font-semibold text-white">
              Financial Console Ready
            </p>
            <p className="mt-2 text-xs text-slate-400">
              No transactions recorded yet. Payment and creator payout records will appear here once the payments backend is connected.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
=======
﻿export default function Page() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <h1 className="text-2xl font-semibold">(admin)/admin/payments</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Coming soon.
      </p>
    </main>
  );
}
>>>>>>> upstream/main
