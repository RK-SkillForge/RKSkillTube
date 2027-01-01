<<<<<<< HEAD
﻿"use client";

import { AdminSubNav } from "@/components/admin/AdminSubNav";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/useAuth";

export default function AdminModerationPage() {
  const { isAdmin, initialized } = useAuth();

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Content Moderation Queue
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Review flagged videos, courses, and community reports.
          </p>
        </div>

        <AdminSubNav />

        {!isAdmin && initialized ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            403 Forbidden — Only users with the `ADMIN` role can access content moderation.
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#12161F] p-8 text-center">
            <p className="text-sm font-semibold text-white">
              Moderation Queue Ready
            </p>
            <p className="mt-2 text-xs text-slate-400">
              No flagged items yet. Video and course moderation endpoints will appear here once the media pipeline is connected.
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
      <h1 className="text-2xl font-semibold">(admin)/admin/moderation</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Coming soon.
      </p>
    </main>
  );
}
>>>>>>> upstream/main
