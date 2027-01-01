import { apiFetch } from "@/services/api";
import type {
  Channel,
  ChannelCreatePayload,
  ChannelUpdatePayload,
  SocialLinkInput,
} from "@/types/channel";

export const channelService = {
  /** Public: Fetch an active channel profile by its unique @handle. */
  getByHandle(handle: string): Promise<Channel> {
    const normalized = handle.trim().replace(/^@+/, "");
    return apiFetch<Channel>(`/channels/by-handle/${encodeURIComponent(normalized)}`);
  },

  /** Public: Fetch an active channel profile by its UUID. */
  getById(channelId: string): Promise<Channel> {
    return apiFetch<Channel>(`/channels/${encodeURIComponent(channelId)}`);
  },

  /** Protected: Fetch the currently authenticated user's channel. */
  getMyChannel(): Promise<Channel> {
    return apiFetch<Channel>("/channels/me");
  },

  /** Protected: Create the authenticated user's base channel (1-to-1 with user). */
  createChannel(payload: ChannelCreatePayload): Promise<Channel> {
    return apiFetch<Channel>("/channels", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /** Protected: Update channel branding/metadata (owner or ADMIN only). */
  updateChannel(channelId: string, payload: ChannelUpdatePayload): Promise<Channel> {
    return apiFetch<Channel>(`/channels/${encodeURIComponent(channelId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  /** Protected: Atomically replace/synchronize the channel's social links. */
  syncSocialLinks(channelId: string, links: SocialLinkInput[]): Promise<Channel> {
    return apiFetch<Channel>(
      `/channels/${encodeURIComponent(channelId)}/social-links`,
      {
        method: "PUT",
        body: JSON.stringify({ links }),
      }
    );
  },
};
