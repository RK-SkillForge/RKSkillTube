"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";

interface SidebarProps {
  open: boolean;
}

const PRIMARY_NAV = [
  { label: "Home", href: "/" },
  { label: "Subscriptions", href: "/feed/subscriptions" },
  { label: "Trending", href: "/feed/trending" },
  { label: "Enrolled Courses", href: "/courses" },
  { label: "Profile & Security", href: ROUTES.PROFILE },
];

const LEARNING_TRACKS = [
  { label: "System Design", dot: "bg-blue-400" },
  { label: "Full-Stack", dot: "bg-indigo-400" },
  { label: "DSA & Algorithms", dot: "bg-emerald-400" },
  { label: "AI & Machine Learning", dot: "bg-violet-400" },
  { label: "Cloud DevOps", dot: "bg-cyan-400" },
];

export function Sidebar({ open }: SidebarProps) {
  const pathname = usePathname();
<<<<<<< HEAD
  const { isAuthenticated, isCreator, isAdmin } = useAuth();
=======
  const { isCreator, isAdmin } = useAuth();
>>>>>>> upstream/main

  if (!open) return null;

  return (
    <aside className="flex w-64 shrink-0 flex-col justify-between border-r border-white/[0.08] bg-[#0B0F17] px-3 py-4">
      <div className="space-y-6">
        {/* Primary Navigation */}
        <nav className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Learning Tracks */}
        <div>
          <p className="px-3.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Learning Tracks
          </p>
          <div className="mt-2 space-y-1">
            {LEARNING_TRACKS.map((track) => (
              <Link
                key={track.label}
                href={`/search?q=${encodeURIComponent(track.label)}`}
                className="flex items-center justify-between rounded-xl px-3.5 py-2 text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
              >
                <span>{track.label}</span>
                <span className={`h-2 w-2 rounded-full ${track.dot}`} />
              </Link>
            ))}
          </div>
        </div>

        {/* Role-Based Consoles */}
<<<<<<< HEAD
        {(isAuthenticated || isCreator || isAdmin) && (
=======
        {(isCreator || isAdmin) && (
>>>>>>> upstream/main
          <div>
            <p className="px-3.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              RBAC Consoles
            </p>
            <div className="mt-2 space-y-1">
<<<<<<< HEAD
              {isAuthenticated && (
                <Link
                  href={ROUTES.STUDIO_CHANNEL}
                  className={`block rounded-xl px-3.5 py-2 text-sm transition ${
                    pathname === ROUTES.STUDIO_CHANNEL
                      ? "bg-indigo-500/15 text-indigo-300"
                      : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  Channel &amp; Studio
                </Link>
              )}
=======
>>>>>>> upstream/main
              {isCreator && (
                <Link
                  href={ROUTES.STUDIO}
                  className={`block rounded-xl px-3.5 py-2 text-sm transition ${
                    pathname.startsWith("/studio")
                      ? "bg-indigo-500/15 text-indigo-300"
                      : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  Creator Studio
                </Link>
              )}
              {isAdmin && (
                <Link
<<<<<<< HEAD
                  href={ROUTES.ADMIN_DASHBOARD}
=======
                  href={ROUTES.ADMIN_USERS}
>>>>>>> upstream/main
                  className={`block rounded-xl px-3.5 py-2 text-sm transition ${
                    pathname.startsWith("/admin")
                      ? "bg-amber-500/15 text-amber-300"
                      : "text-amber-300/90 hover:bg-amber-500/10"
                  }`}
                >
<<<<<<< HEAD
                  Admin Console
=======
                  Admin Governance
>>>>>>> upstream/main
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom AI Study Tutor Card */}
      <div className="mt-6 rounded-2xl border border-violet-500/25 bg-[#121726] p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
          <span className="h-2 w-2 rounded-full bg-violet-400" />
          AI Study Tutor
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
          Interactive code analysis, system review &amp; mock interviews.
        </p>
      </div>
    </aside>
  );
}
