"use client";

import Link from "next/link";
import { SocialLinksList } from "@/components/channel/SocialLinksList";
import type { Channel } from "@/types/channel";

interface ChannelHeaderProps {
  channel: Channel;
  isOwner?: boolean;
}

export function ChannelHeader({ channel, isOwner = false }: ChannelHeaderProps) {
  const subscriberCount = channel.stats?.subscriber_count ?? 0;
  const videoCount = channel.stats?.video_count ?? 0;
  const initial = channel.name.trim().charAt(0).toUpperCase() || "C";

  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0f131c]">
      {/* Channel Banner */}
      <div className="relative h-40 w-full bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#0f172a] sm:h-52">
        {channel.banner_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={channel.banner_url}
            alt={`${channel.name} banner`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="bg-obsidian-grid h-full w-full opacity-80" />
        )}
      </div>

      {/* Profile Row */}
      <div className="px-6 pb-6">
        <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            {/* Avatar */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-[#0f131c] bg-[#1c2028] text-3xl font-bold text-[#c3c0ff] shadow-lg sm:h-28 sm:w-28">
              {channel.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={channel.avatar_url}
                  alt={channel.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>

            {/* Name, Handle & Stats */}
            <div className="space-y-1 pt-1 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-[#dfe2ee] sm:text-3xl">
                  {channel.name}
                </h1>
                {channel.is_verified && (
                  <span
                    title="Verified Creator"
                    className="inline-flex items-center gap-1 rounded-full border border-[#4f46e5]/40 bg-[#4f46e5]/20 px-2.5 py-0.5 text-xs font-semibold text-[#c3c0ff]"
                  >
                    ✓ Verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#c7c4d8]">
                <span className="font-medium text-[#adc6ff]">
                  @{channel.handle}
                </span>
                <span aria-hidden="true">•</span>
                <span>
                  {subscriberCount.toLocaleString()}{" "}
                  {subscriberCount === 1 ? "subscriber" : "subscribers"}
                </span>
                <span aria-hidden="true">•</span>
                <span>
                  {videoCount.toLocaleString()}{" "}
                  {videoCount === 1 ? "video" : "videos"}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex items-center gap-3">
            {isOwner ? (
              <Link
                href="/studio/channel"
                className="inline-flex items-center rounded-xl border border-white/10 bg-[#1c2028] px-4 py-2 text-sm font-semibold text-[#dfe2ee] transition hover:border-[#4f46e5]/60 hover:bg-[#262a33]"
              >
                Manage in Studio
              </Link>
            ) : (
              <button
                type="button"
                className="inline-flex items-center rounded-xl bg-[#4f46e5] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#4338ca]"
              >
                Subscribe
              </button>
            )}
          </div>
        </div>

        {/* Bio & Social Links */}
        {(channel.bio || channel.social_links.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
            {channel.bio && (
              <p className="max-w-3xl text-sm leading-relaxed text-[#c7c4d8]">
                {channel.bio}
              </p>
            )}
            <SocialLinksList links={channel.social_links} />
          </div>
        )}
      </div>
    </section>
  );
}
