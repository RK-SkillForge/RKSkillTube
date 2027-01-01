export interface SocialLink {
  id: string;
  channel_id: string;
  platform: string;
  url: string;
  display_order: number;
}

export interface SocialLinkInput {
  platform: string;
  url: string;
  display_order: number;
}

export interface ChannelStats {
  subscriber_count: number;
  video_count: number;
}

export interface Channel {
  id: string;
  owner_id: string;
  name: string;
  handle: string;
  slug: string;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  social_links: SocialLink[];
  stats: ChannelStats | null;
}

export interface ChannelCreatePayload {
  name: string;
  handle: string;
  bio?: string | null;
}

export interface ChannelUpdatePayload {
  name?: string;
  bio?: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
}
