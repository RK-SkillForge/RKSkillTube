"use client";

import type { SocialLink } from "@/types/channel";

interface SocialLinksListProps {
  links: SocialLink[];
}

const PLATFORM_LABELS: Record<string, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  x: "X",
  twitter: "Twitter",
  website: "Website",
};

function isSafeHttpsUrl(url: string): boolean {
  return url.trim().toLowerCase().startsWith("https://");
}

export function SocialLinksList({ links }: SocialLinksListProps) {
  const safeLinks = [...links]
    .filter((link) => isSafeHttpsUrl(link.url))
    .sort((a, b) => a.display_order - b.display_order);

  if (safeLinks.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {safeLinks.map((link) => {
        const label =
          PLATFORM_LABELS[link.platform.toLowerCase()] ?? link.platform;

        return (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#181c24] px-3 py-1 text-xs font-medium text-[#c3c0ff] transition hover:border-[#4f46e5]/60 hover:bg-[#262a33] hover:text-white"
          >
            <span>{label}</span>
            <span aria-hidden="true" className="text-[10px] opacity-70">
              ↗
            </span>
          </a>
        );
      })}
    </div>
  );
}
