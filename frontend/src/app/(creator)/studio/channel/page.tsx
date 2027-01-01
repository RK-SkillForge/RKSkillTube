"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { ApiError } from "@/services/api";
import { channelService } from "@/services/channelService";
import type { Channel, SocialLinkInput } from "@/types/channel";

type StudioTab = "branding" | "socials";

const PLATFORMS = ["github", "linkedin", "youtube", "x", "website"] as const;

export default function StudioChannelPage() {
  const { isAuthenticated, isLoading: authLoading, initialized } = useAuth();

  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<StudioTab>("branding");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create Channel form state
  const [createName, setCreateName] = useState("");
  const [createHandle, setCreateHandle] = useState("");
  const [createBio, setCreateBio] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit Channel form state
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [savingBranding, setSavingBranding] = useState(false);

  // Social Links state
  const [socialLinks, setSocialLinks] = useState<SocialLinkInput[]>([]);
  const [savingSocials, setSavingSocials] = useState(false);

  function syncFormFromChannel(data: Channel) {
    setChannel(data);
    setName(data.name);
    setBio(data.bio ?? "");
    setAvatarUrl(data.avatar_url ?? "");
    setBannerUrl(data.banner_url ?? "");
    setSocialLinks(
      data.social_links.map((link) => ({
        platform: link.platform,
        url: link.url,
        display_order: link.display_order,
      }))
    );
  }

  useEffect(() => {
    if (!initialized || authLoading) return;
    if (!isAuthenticated) return;

    let cancelled = false;

    async function fetchMyChannel() {
      setLoading(true);
      try {
        const data = await channelService.getMyChannel();
        if (!cancelled) {
          syncFormFromChannel(data);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setChannel(null);
          } else {
            setFeedback({
              type: "error",
              text:
                err instanceof Error
                  ? err.message
                  : "Failed to load your channel.",
            });
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchMyChannel();
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  async function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const created = await channelService.createChannel({
        name: createName.trim(),
        handle: createHandle.trim().replace(/^@+/, ""),
        bio: createBio.trim() || null,
      });
      syncFormFromChannel(created);
      setFeedback({
        type: "success",
        text: `Channel "@${created.handle}" created!`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Could not create channel.",
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveBranding(e: React.FormEvent) {
    e.preventDefault();
    if (!channel) return;
    setSavingBranding(true);
    setFeedback(null);
    try {
      const updated = await channelService.updateChannel(channel.id, {
        name: name.trim(),
        bio: bio.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        banner_url: bannerUrl.trim() || null,
      });
      syncFormFromChannel(updated);
      setFeedback({ type: "success", text: "Channel branding saved." });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to update branding.",
      });
    } finally {
      setSavingBranding(false);
    }
  }

  async function handleSaveSocials(e: React.FormEvent) {
    e.preventDefault();
    if (!channel) return;
    setSavingSocials(true);
    setFeedback(null);
    try {
      const cleanedLinks = socialLinks
        .filter((item) => item.url.trim().length > 0)
        .map((item, idx) => ({
          platform: item.platform,
          url: item.url.trim(),
          display_order: idx,
        }));
      const updated = await channelService.syncSocialLinks(
        channel.id,
        cleanedLinks
      );
      syncFormFromChannel(updated);
      setFeedback({ type: "success", text: "Social links updated." });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to update social links.",
      });
    } finally {
      setSavingSocials(false);
    }
  }

  function addSocialRow() {
    setSocialLinks((prev) => [
      ...prev,
      { platform: "github", url: "", display_order: prev.length },
    ]);
  }

  function removeSocialRow(index: number) {
    setSocialLinks((prev) => prev.filter((_, idx) => idx !== index));
  }

  if (!initialized || authLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#0f131c]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#0f131c] p-8 text-center">
        <h1 className="text-2xl font-semibold text-[#dfe2ee]">
          Sign in to Create a Channel
        </h1>
        <p className="mt-2 text-sm text-[#c7c4d8]">
          You need an account to create and customize your RKSkillTube creator
          channel.
        </p>
        <Link
          href={ROUTES.LOGIN}
          className="mt-6 inline-flex items-center rounded-xl bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338ca]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#0f131c]" />
      </div>
    );
  }

  // Case 1: User has no channel yet -> Show Create Channel form
  if (!channel) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-white/10 bg-[#0f131c] p-6 sm:p-8">
          <span className="inline-flex items-center rounded-full border border-[#4f46e5]/40 bg-[#4f46e5]/15 px-3 py-1 text-xs font-semibold text-[#c3c0ff]">
            Creator Onboarding
          </span>
          <h1 className="mt-3 text-2xl font-bold text-[#dfe2ee]">
            Create Your Channel
          </h1>
          <p className="mt-1 text-sm text-[#c7c4d8]">
            Set up your public creator identity with a unique @handle. You can
            customize your banner, avatar, and social links right after.
          </p>

          {feedback && (
            <div
              className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                feedback.type === "error"
                  ? "border-red-500/40 bg-red-500/10 text-red-200"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleCreateChannel} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="channel-name"
                className="block text-sm font-medium text-[#dfe2ee]"
              >
                Channel Name
              </label>
              <input
                id="channel-name"
                type="text"
                required
                maxLength={100}
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. CodeWithRK"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#181c24] px-4 py-2.5 text-sm text-[#dfe2ee] placeholder:text-slate-500 focus:border-[#4f46e5] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="channel-handle"
                className="block text-sm font-medium text-[#dfe2ee]"
              >
                Unique Handle
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-white/10 bg-[#181c24] px-4 focus-within:border-[#4f46e5]">
                <span className="text-sm font-semibold text-[#adc6ff]">@</span>
                <input
                  id="channel-handle"
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  value={createHandle}
                  onChange={(e) => setCreateHandle(e.target.value)}
                  placeholder="code_with_rk"
                  className="w-full bg-transparent py-2.5 pl-1 text-sm text-[#dfe2ee] placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                3–30 characters: letters, numbers, underscores, or hyphens.
              </p>
            </div>

            <div>
              <label
                htmlFor="channel-bio"
                className="block text-sm font-medium text-[#dfe2ee]"
              >
                Bio (optional)
              </label>
              <textarea
                id="channel-bio"
                rows={3}
                maxLength={500}
                value={createBio}
                onChange={(e) => setCreateBio(e.target.value)}
                placeholder="Tell learners what you teach..."
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#181c24] px-4 py-2.5 text-sm text-[#dfe2ee] placeholder:text-slate-500 focus:border-[#4f46e5] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-xl bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338ca] disabled:opacity-60"
            >
              {creating ? "Creating Channel..." : "Create Channel"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Case 2: User already owns a channel -> Show Customization UI (from UI/07)
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0f131c] p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#dfe2ee]">
            Channel &amp; Studio Customization
          </h1>
          <p className="mt-1 text-sm text-[#c7c4d8]">
            Customize{" "}
            <span className="font-medium text-[#adc6ff]">
              @{channel.handle}
            </span>{" "}
            branding, bio, and verified developer links.
          </p>
        </div>
        <Link
          href={`/channel/${channel.handle}`}
          className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-[#1c2028] px-4 py-2 text-sm font-semibold text-[#dfe2ee] transition hover:border-[#4f46e5]/60 hover:bg-[#262a33]"
        >
          View Live Channel ↗
        </Link>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-red-500/40 bg-red-500/10 text-red-200"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 rounded-xl bg-[#181c24] p-1 max-w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("branding")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "branding"
              ? "bg-[#4f46e5] text-white"
              : "text-[#c7c4d8] hover:bg-[#262a33] hover:text-white"
          }`}
        >
          Branding &amp; Info
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("socials")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "socials"
              ? "bg-[#4f46e5] text-white"
              : "text-[#c7c4d8] hover:bg-[#262a33] hover:text-white"
          }`}
        >
          Social Links ({socialLinks.length})
        </button>
      </div>

      {activeTab === "branding" && (
        <form
          onSubmit={handleSaveBranding}
          className="space-y-5 rounded-2xl border border-white/10 bg-[#0f131c] p-6"
        >
          <div>
            <label
              htmlFor="edit-name"
              className="block text-sm font-medium text-[#dfe2ee]"
            >
              Channel Name
            </label>
            <input
              id="edit-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#181c24] px-4 py-2.5 text-sm text-[#dfe2ee] focus:border-[#4f46e5] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-bio"
              className="block text-sm font-medium text-[#dfe2ee]"
            >
              Bio
            </label>
            <textarea
              id="edit-bio"
              rows={4}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#181c24] px-4 py-2.5 text-sm text-[#dfe2ee] focus:border-[#4f46e5] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-avatar"
                className="block text-sm font-medium text-[#dfe2ee]"
              >
                Avatar Image URL
              </label>
              <input
                id="edit-avatar"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#181c24] px-4 py-2.5 text-sm text-[#dfe2ee] placeholder:text-slate-500 focus:border-[#4f46e5] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-banner"
                className="block text-sm font-medium text-[#dfe2ee]"
              >
                Banner Image URL
              </label>
              <input
                id="edit-banner"
                type="url"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#181c24] px-4 py-2.5 text-sm text-[#dfe2ee] placeholder:text-slate-500 focus:border-[#4f46e5] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingBranding}
              className="rounded-xl bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338ca] disabled:opacity-60"
            >
              {savingBranding ? "Saving..." : "Publish Channel Changes"}
            </button>
          </div>
        </form>
      )}

      {activeTab === "socials" && (
        <form
          onSubmit={handleSaveSocials}
          className="space-y-4 rounded-2xl border border-white/10 bg-[#0f131c] p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#dfe2ee]">
                External Social Links
              </h2>
              <p className="text-xs text-[#c7c4d8]">
                All URLs must start with https://
              </p>
            </div>
            <button
              type="button"
              onClick={addSocialRow}
              className="rounded-xl border border-white/10 bg-[#1c2028] px-3 py-1.5 text-xs font-semibold text-[#c3c0ff] hover:bg-[#262a33]"
            >
              + Add Link
            </button>
          </div>

          {socialLinks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-[#c7c4d8]">
              No social links added yet. Click &quot;+ Add Link&quot; to add
              one.
            </p>
          ) : (
            <div className="space-y-3">
              {socialLinks.map((link, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#181c24] p-3 sm:flex-row sm:items-center"
                >
                  <select
                    value={link.platform}
                    onChange={(e) =>
                      setSocialLinks((prev) =>
                        prev.map((item, idx) =>
                          idx === index
                            ? { ...item, platform: e.target.value }
                            : item
                        )
                      )
                    }
                    className="rounded-lg border border-white/10 bg-[#0f131c] px-3 py-2 text-sm text-[#dfe2ee] focus:border-[#4f46e5] focus:outline-none"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>

                  <input
                    type="url"
                    required
                    value={link.url}
                    onChange={(e) =>
                      setSocialLinks((prev) =>
                        prev.map((item, idx) =>
                          idx === index ? { ...item, url: e.target.value } : item
                        )
                      )
                    }
                    placeholder="https://github.com/yourhandle"
                    className="flex-1 rounded-lg border border-white/10 bg-[#0f131c] px-3 py-2 text-sm text-[#dfe2ee] placeholder:text-slate-500 focus:border-[#4f46e5] focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => removeSocialRow(index)}
                    className="rounded-lg px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/10"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingSocials}
              className="rounded-xl bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338ca] disabled:opacity-60"
            >
              {savingSocials ? "Saving..." : "Save Social Links"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
