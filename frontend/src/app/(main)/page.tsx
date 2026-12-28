"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";

const FEATURED_TRACKS = [
  {
    tag: "SYSTEM DESIGN TRACK",
    title: "Distributed Systems at Scale: Kafka, gRPC & Consensus Algorithms",
    instructor: "Alex Chen · Staff Engineer",
    progress: 65,
    lessons: "Lesson 8 of 24",
    badge: "PRO $19.99",
  },
  {
    tag: "AI & AGENTS TRACK",
    title: "Build an AI Code Review Agent from Scratch with FastAPI & Gemini",
    instructor: "ByteCraft Academy",
    progress: 32,
    lessons: "Lesson 4 of 12",
    badge: "4K HDR",
  },
  {
    tag: "CLOUD DEVOPS TRACK",
    title: "Zero to Production Kubernetes: Helm, ArgoCD & GitOps Workflows",
    instructor: "Sarah Miller · Cloud Architect",
    progress: 100,
    lessons: "32 of 32 Completed",
    badge: "FREE COURSE",
  },
];

export default function HomePage() {
  const { user, isAuthenticated, initialized } = useAuth();

  return (
    <div className="space-y-8">
      {/* Explore & Learning Feed Header */}
      <section className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              {initialized && isAuthenticated && user
                ? `Welcome back, ${user.full_name}`
                : "RKSkillTube — Explore & Learning Feed"}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {isAuthenticated && user
                ? `Signed in as ${user.email}`
                : "Structured engineering tracks, system design deep-dives, and hands-on courses."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                href={ROUTES.PROFILE}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20"
              >
                Open Profile
              </Link>
            ) : (
              <>
                <Link
                  href={ROUTES.LOGIN}
                  className="rounded-xl border border-white/10 bg-[#181C24] px-4 py-2 text-xs font-semibold text-white transition hover:border-indigo-500/40"
                >
                  Log In
                </Link>
                <Link
                  href={ROUTES.REGISTER}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Course Progress Grid */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Active Learning Tracks
          </h2>
          <span className="font-mono text-xs text-slate-400">
            Obsidian Kinetic UI
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {FEATURED_TRACKS.map((track) => (
            <article
              key={track.title}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111827]/80 p-5 transition hover:border-indigo-500/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
                    {track.tag}
                  </span>
                  <span className="rounded-md border border-white/10 bg-[#181C24] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    {track.badge}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold leading-snug text-white">
                  {track.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-400">{track.instructor}</p>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-400 font-medium">
                    In Progress · {track.progress}% Completed
                  </span>
                  <span className="font-mono text-slate-400">{track.lessons}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                    style={{ width: `${track.progress}%` }}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
