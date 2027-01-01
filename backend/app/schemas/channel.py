import re
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

HANDLE_REGEX = re.compile(r"^[a-zA-Z0-9_-]{3,30}$")

RESERVED_HANDLES = {
    "admin",
    "api",
    "auth",
    "explore",
    "login",
    "logout",
    "register",
    "settings",
    "static",
    "studio",
    "support",
    "trending",
}


class SocialLinkBase(BaseModel):
    """Shared fields for a channel's external social link."""

    platform: str = Field(..., max_length=30, description="Social platform name (e.g., github, linkedin, youtube, x, website).")
    url: str = Field(..., max_length=500, description="Fully qualified HTTPS URL to the social profile.")
    display_order: int = Field(0, ge=0, description="Order of appearance on the channel header.")

    @field_validator("platform")
    @classmethod
    def normalize_platform(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not cleaned:
            raise ValueError("Platform name cannot be empty.")
        return cleaned

    @field_validator("url")
    @classmethod
    def validate_safe_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.startswith("https://"):
            raise ValueError("Social link URL must start with 'https://'.")
        return cleaned


class SocialLinkCreate(SocialLinkBase):
    """Payload for creating or replacing a social link."""


class SocialLinksSyncRequest(BaseModel):
    """Payload for atomically syncing a channel's social links."""

    links: list[SocialLinkCreate] = Field(default_factory=list, description="Ordered list of social links.")


class SocialLinkResponse(SocialLinkBase):
    """Public/API representation of a stored social link."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(..., description="Unique identifier for the social link.")
    channel_id: UUID = Field(..., description="Unique identifier for the associated channel.")


class ChannelStats(BaseModel):
    """Read-only aggregated statistics for a channel."""

    subscriber_count: int = Field(0, ge=0, description="Total number of channel subscribers.")
    video_count: int = Field(0, ge=0, description="Total number of published videos.")


class ChannelCreate(BaseModel):
    """Payload for creating a new channel (POST /api/v1/channels)."""

    name: str = Field(..., min_length=1, max_length=100, description="Display name of the channel.")
    handle: str = Field(..., min_length=3, max_length=30, description="Unique public handle without '@' (3-30 chars).")
    bio: Optional[str] = Field(None, max_length=500, description="Short biography or description of the channel.")

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Channel name cannot be empty.")
        return cleaned

    @field_validator("handle")
    @classmethod
    def validate_and_normalize_handle(cls, value: str) -> str:
        cleaned = value.strip().lstrip("@").lower()
        if not HANDLE_REGEX.match(cleaned):
            raise ValueError("Handle must be 3-30 characters and contain only letters, numbers, underscores, or hyphens.")
        if cleaned in RESERVED_HANDLES:
            raise ValueError(f"Handle '{cleaned}' is reserved and cannot be used.")
        return cleaned


class ChannelUpdate(BaseModel):
    """Payload for updating channel branding/metadata (PUT /api/v1/channels/{id})."""

    name: Optional[str] = Field(None, min_length=1, max_length=100, description="Updated display name of the channel.")
    bio: Optional[str] = Field(None, max_length=500, description="Updated biography or description of the channel.")
    avatar_url: Optional[str] = Field(None, max_length=500, description="CDN URL to the channel's avatar image.")
    banner_url: Optional[str] = Field(None, max_length=500, description="CDN URL to the channel's banner image.")

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Channel name cannot be empty.")
        return cleaned

    @field_validator("avatar_url", "banner_url")
    @classmethod
    def validate_media_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned.startswith(("https://", "http://")):
            raise ValueError("Media URL must start with 'http://' or 'https://'.")
        return cleaned


class ChannelResponse(BaseModel):
    """Full channel representation returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(..., description="Unique identifier for the channel.")
    owner_id: UUID = Field(..., description="Unique identifier for the channel owner.")
    name: str = Field(..., max_length=100, description="Name of the channel.")
    handle: str = Field(..., max_length=30, description="Unique handle for the channel.")
    slug: str = Field(..., max_length=120, description="URL-friendly slug for the channel.")
    bio: Optional[str] = Field(None, max_length=500, description="Short biography or description of the channel.")
    avatar_url: Optional[str] = Field(None, max_length=500, description="URL to the channel's avatar image.")
    banner_url: Optional[str] = Field(None, max_length=500, description="URL to the channel's banner image.")
    is_verified: bool = Field(False, description="Indicates if the channel is verified.")
    is_active: bool = Field(True, description="Administrative status flag (False = suspended).")
    created_at: datetime = Field(..., description="Timestamp when the channel was created.")
    updated_at: datetime = Field(..., description="Timestamp when the channel was last updated.")
    social_links: list[SocialLinkResponse] = Field(default_factory=list, description="Associated social links.")
    stats: Optional[ChannelStats] = Field(None, description="Aggregated public channel statistics.")
