"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";

interface NavbarProps {
  onToggleSidebar: () => void;
}

const ROLE_BADGE_STYLES: Record<string, string> = {
  ADMIN: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  CREATOR: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  USER: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export function Navbar({ onToggleSidebar }: NavbarProps) {
  const router = useRouter();
  const { user, isAuthenticated, isCreator, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push(ROUTES.LOGIN);
  };

  const initials = user?.full_name
    ? user.full_name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "RK";

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0B0F17]/90 px-4 backdrop-blur-xl lg:px-6">
      {/* Left: Sidebar toggle + Brand */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation sidebar"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#181C24] text-slate-300 transition hover:border-indigo-500/40 hover:text-white"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <Link href={ROUTES.HOME} className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-500/25">
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="text-lg font-bold tracking-tight text-white">
            RKSkillTube
          </span>
          <span className="hidden rounded border border-indigo-400/30 bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-indigo-300 sm:inline-block">
            PRO
          </span>
        </Link>
      </div>

      {/* Center: Search + AI Search */}
      <form
        onSubmit={handleSearchSubmit}
        className="hidden max-w-xl flex-1 items-center gap-2 md:flex"
      >
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lessons, architectures, algorithms..."
            className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#181C24] pl-10 pr-16 text-sm text-slate-200 placeholder-slate-500 outline-none transition focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-white/10 bg-[#0F131C] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            Ctrl+K
          </kbd>
        </div>

        <button
          type="submit"
          className="flex h-10 items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-600/15 px-3.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-600/25"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
          AI Search
        </button>
      </form>

      {/* Right: Create, Notifications, Auth Header / Profile */}
      <div className="flex items-center gap-2.5">
        {isAuthenticated && isCreator && (
          <Link
            href={ROUTES.STUDIO}
            className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 sm:inline-flex"
          >
            <span>+ Create</span>
          </Link>
        )}

        {isAuthenticated && user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#181C24] px-2.5 py-1.5 text-left transition hover:border-indigo-500/40"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
                {initials}
              </div>
              <div className="hidden text-xs sm:block">
                <p className="font-semibold text-slate-100 leading-tight">
                  {user.full_name}
                </p>
                <p className="text-[11px] text-slate-400">{user.role}</p>
              </div>
              <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-white/[0.08] bg-[#111827]/95 p-2 shadow-2xl backdrop-blur-xl">
                <div className="border-b border-white/[0.08] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-white">
                      {user.full_name}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        ROLE_BADGE_STYLES[user.role] ?? ROLE_BADGE_STYLES.USER
                      }`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {user.email}
                  </p>
                </div>

                <div className="mt-1.5 space-y-1 text-sm">
                  <Link
                    href={ROUTES.PROFILE}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-slate-200 transition hover:bg-white/[0.06]"
                  >
                    Profile & Security
                  </Link>
                  {isCreator && (
                    <Link
                      href={ROUTES.STUDIO}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-slate-200 transition hover:bg-white/[0.06]"
                    >
                      Creator Studio
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
<<<<<<< HEAD
                      href={ROUTES.ADMIN_DASHBOARD}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-amber-300 transition hover:bg-amber-500/10"
                    >
                      Admin Operations
=======
                      href={ROUTES.ADMIN_USERS}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-amber-300 transition hover:bg-amber-500/10"
                    >
                      Admin User Governance
>>>>>>> upstream/main
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-xl px-3 py-2 text-left text-rose-300 transition hover:bg-rose-500/10"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href={ROUTES.LOGIN}
              className="rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/40 hover:text-white"
            >
              Log In
            </Link>
            <Link
              href={ROUTES.REGISTER}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
