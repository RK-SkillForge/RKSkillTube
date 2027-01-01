"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/lib/constants";

const ADMIN_TABS = [
  { label: "Overview", href: ROUTES.ADMIN_DASHBOARD },
  { label: "User Governance", href: ROUTES.ADMIN_USERS },
  { label: "Moderation", href: ROUTES.ADMIN_MODERATION },
  { label: "Payments", href: ROUTES.ADMIN_PAYMENTS },
];

export function AdminSubNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin sections"
      className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-4"
    >
      {ADMIN_TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              active
                ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                : "border border-white/[0.08] bg-[#181C24] text-slate-300 hover:border-amber-500/30 hover:text-white"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
