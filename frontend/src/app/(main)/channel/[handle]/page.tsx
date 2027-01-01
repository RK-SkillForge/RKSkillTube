<<<<<<< HEAD
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChannelHeader } from "@/components/channel/ChannelHeader";
import { SocialLinksList } from "@/components/channel/SocialLinksList";
import { ApiError } from "@/services/api";
import { channelService } from "@/services/channelService";
import { useAuthStore } from "@/store/useAuthStore";
import type { Channel } from "@/types/channel";

type ChannelTab = "videos" | "courses" | "about";

function ChannelLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#0f131c]" />
      <div className="h-12 w-72 animate-pulse rounded-xl bg-[#181c24]" />
    </div>
  );
}

export default function ChannelPage() {
  return (
    <Suspense fallback={<ChannelLoadingSkeleton />}>
      <ChannelPageContent />
    </Suspense>
  );
}

function ChannelPageContent() {
  const params = useParams<{ handle: string }>();
  const handle = params?.handle ?? "";
  const { user } = useAuthStore();

  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ChannelTab>("videos");

  useEffect(() => {
    if (!handle) return;

    let cancelled = false;

    async function loadChannel() {
      setLoading(true);
      setError(null);
      try {
        const data = await channelService.getByHandle(handle);
        if (!cancelled) {
          setChannel(data);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setError(`Channel "@${handle.replace(/^@+/, "")}" was not found.`);
          } else if (err instanceof Error) {
            setError(err.message);
          } else {
            setError("Failed to load channel.");
          }
          setChannel(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadChannel();
    return () => {
      cancelled = true;
    };
  }, [handle]);

  if (!handle) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0f131c] px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#dfe2ee]">
          Channel Not Available
        </h1>
        <p className="mt-2 text-sm text-[#c7c4d8]">No channel handle provided.</p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center rounded-xl bg-[#4f46e5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4338ca]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  if (loading) {
    return <ChannelLoadingSkeleton />;
  }

  if (error || !channel) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0f131c] px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#dfe2ee]">
          Channel Not Available
        </h1>
        <p className="mt-2 text-sm text-[#c7c4d8]">
          {error ?? "This channel does not exist or has been suspended."}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center rounded-xl bg-[#4f46e5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4338ca]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(user && user.id === channel.owner_id);
  const joinedDate = new Date(channel.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <ChannelHeader channel={channel} isOwner={isOwner} />

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        {(["videos", "courses", "about"] as const).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${
                isActive
                  ? "bg-[#4f46e5] text-white"
                  : "text-[#c7c4d8] hover:bg-[#181c24] hover:text-white"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "videos" && (
        <section className="rounded-2xl border border-white/10 bg-[#0f131c] p-8 text-center">
          <h2 className="text-lg font-semibold text-[#dfe2ee]">Videos</h2>
          <p className="mt-2 text-sm text-[#c7c4d8]">
            {channel.stats?.video_count
              ? `${channel.stats.video_count} published videos will appear here.`
              : "This creator hasn't published any videos yet."}
          </p>
        </section>
      )}

      {activeTab === "courses" && (
        <section className="rounded-2xl border border-white/10 bg-[#0f131c] p-8 text-center">
          <h2 className="text-lg font-semibold text-[#dfe2ee]">Courses</h2>
          <p className="mt-2 text-sm text-[#c7c4d8]">
            Structured courses curated by {channel.name} will appear here.
          </p>
        </section>
      )}

      {activeTab === "about" && (
        <section className="grid gap-6 rounded-2xl border border-white/10 bg-[#0f131c] p-6 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            <div>
              <h2 className="text-base font-semibold text-[#dfe2ee]">
                Description
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#c7c4d8]">
                {channel.bio || "No channel description provided yet."}
              </p>
            </div>

            {channel.social_links.length > 0 && (
              <div>
                <h3 className="mb-2 text-base font-semibold text-[#dfe2ee]">
                  Links
                </h3>
                <SocialLinksList links={channel.social_links} />
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-white/10 bg-[#181c24] p-4 text-sm">
            <h3 className="font-semibold text-[#dfe2ee]">Channel Details</h3>
            <div className="flex justify-between text-[#c7c4d8]">
              <span>Handle</span>
              <span className="font-medium text-[#adc6ff]">
                @{channel.handle}
              </span>
            </div>
            <div className="flex justify-between text-[#c7c4d8]">
              <span>Joined</span>
              <span>{joinedDate}</span>
            </div>
            <div className="flex justify-between text-[#c7c4d8]">
              <span>Subscribers</span>
              <span>
                {(channel.stats?.subscriber_count ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-[#c7c4d8]">
              <span>Videos</span>
              <span>{(channel.stats?.video_count ?? 0).toLocaleString()}</span>
            </div>
          </div>
        </section>
      )}
    </div>
=======
export default function Page() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <h1 className="text-2xl font-semibold">(main)/channel/[handle]</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Coming soon.</p>
    </main>
>>>>>>> upstream/main
  );
}
