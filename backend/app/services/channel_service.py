import re
import secrets
from typing import Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

from app.core.exceptions import (
    BadRequestException,
    NotFoundException,
    PermissionDeniedException,
)
from app.models.channel import Channel
from app.repositories.channel_repository import ChannelRepository
from app.schemas.channel import (
    HANDLE_REGEX,
    RESERVED_HANDLES,
    ChannelCreate,
    ChannelResponse,
    ChannelUpdate,
    SocialLinkCreate,
)


class ChannelService:
    """Business logic for managing creator channels, handles, and social links."""

    def __init__(self, channel_repo: ChannelRepository) -> None:
        self.channel_repo = channel_repo

    # -----------------------------------------------------------------------
    # Helpers: Handle Validation & Slug Generation
    # -----------------------------------------------------------------------

    def _normalize_handle(self, handle: str) -> str:
        """Strip whitespace/leading '@' and normalize handle to lowercase."""
        return handle.strip().lstrip("@").lower()

    def _generate_slug(self, name: str) -> str:
        """
        Generate a URL-safe slug from the channel name with a cryptographically
        secure random suffix (per Section 12.0 — never MD5).
        """
        base = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")
        if not base:
            base = "channel"
        # Keep base within 100 chars so base + "-" + suffix fits VARCHAR(120)
        base = base[:100].rstrip("-")
        suffix = secrets.token_urlsafe(6).lower().replace("-", "").replace("_", "")[:8]
        return f"{base}-{suffix}"

    async def validate_and_reserve_handle(self, handle: str) -> str:
        """
        Validate handle format, reserved-word rules, and availability.

        Returns the normalized handle if valid and available; otherwise raises
        BadRequestException (400) or HTTP 409 Conflict.
        """
        normalized = self._normalize_handle(handle)

        if not HANDLE_REGEX.match(normalized):
            raise BadRequestException(
                "Handle must be 3-30 characters and contain only letters, numbers, underscores, or hyphens."
            )

        if normalized in RESERVED_HANDLES:
            raise BadRequestException(
                f"Handle '{normalized}' is reserved and cannot be used."
            )

        # Check active and inactive channels so suspended handles cannot be hijacked
        existing = await self.channel_repo.get_by_handle(normalized, active_only=False)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Handle '@{normalized}' is already taken.",
            )

        return normalized

    async def is_handle_available(self, handle: str) -> bool:
        """Check whether a handle is valid, non-reserved, and not yet taken."""
        normalized = self._normalize_handle(handle)
        if not HANDLE_REGEX.match(normalized) or normalized in RESERVED_HANDLES:
            return False
        existing = await self.channel_repo.get_by_handle(normalized, active_only=False)
        return existing is None

    def _assert_channel_owner(
        self,
        channel: Channel,
        user_id: UUID,
        *,
        is_admin: bool = False,
    ) -> None:
        """Ensure the caller owns the channel or has admin privileges (IDOR guard)."""
        if not is_admin and channel.owner_id != user_id:
            raise PermissionDeniedException(
                "You do not have permission to modify this channel."
            )

    # -----------------------------------------------------------------------
    # Channel Lifecycle & Queries
    # -----------------------------------------------------------------------

    async def create_channel(
        self,
        user_id: UUID,
        channel_in: ChannelCreate,
    ) -> ChannelResponse:
        """
        Create the authenticated user's single base channel (1-to-1 ownership).

        Enforces:
        - One channel per user (400 Bad Request if user already owns one).
        - Handle format, reserved-word, and uniqueness checks (409 Conflict).
        - Secure random slug generation and DB-level race-condition handling.
        """
        existing_owned = await self.channel_repo.get_by_owner_id(
            user_id, active_only=False
        )
        if existing_owned is not None:
            raise BadRequestException("User already owns a channel.")

        normalized_handle = await self.validate_and_reserve_handle(channel_in.handle)
        slug = self._generate_slug(channel_in.name)

        try:
            channel = await self.channel_repo.create_channel(
                owner_id=user_id,
                name=channel_in.name,
                handle=normalized_handle,
                slug=slug,
                bio=channel_in.bio,
            )
        except IntegrityError as exc:
            # Handles concurrent race conditions on uq_channels_owner / uq_channels_handle
            error_msg = str(exc.orig).lower() if exc.orig else ""
            if "uq_channels_owner" in error_msg or "owner_id" in error_msg:
                raise BadRequestException("User already owns a channel.") from exc
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Handle '@{normalized_handle}' is already taken.",
            ) from exc

        return ChannelResponse.model_validate(channel)

    async def get_channel_by_id(
        self,
        channel_id: UUID,
        *,
        active_only: bool = True,
    ) -> ChannelResponse:
        """Retrieve a channel by its UUID."""
        channel = await self.channel_repo.get_by_id(channel_id, active_only=active_only)
        if channel is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")
        return ChannelResponse.model_validate(channel)

    async def get_channel_by_handle(self, handle: str) -> ChannelResponse:
        """Retrieve a public active channel by its @handle."""
        normalized = self._normalize_handle(handle)
        channel = await self.channel_repo.get_by_handle(normalized, active_only=True)
        if channel is None:
            raise NotFoundException(f"Channel '@{normalized}' not found.")
        return ChannelResponse.model_validate(channel)

    async def get_my_channel(self, user_id: UUID) -> ChannelResponse:
        """Retrieve the authenticated user's own channel for Creator Studio."""
        channel = await self.channel_repo.get_by_owner_id(user_id, active_only=True)
        if channel is None:
            raise NotFoundException("You have not created a channel yet.")
        return ChannelResponse.model_validate(channel)

    # -----------------------------------------------------------------------
    # Channel Customization & Social Links
    # -----------------------------------------------------------------------

    async def update_channel_profile(
        self,
        user_id: UUID,
        channel_id: UUID,
        update_in: ChannelUpdate,
        *,
        is_admin: bool = False,
    ) -> ChannelResponse:
        """Update channel branding/metadata after verifying ownership."""
        channel = await self.channel_repo.get_by_id(channel_id, active_only=False)
        if channel is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")

        self._assert_channel_owner(channel, user_id, is_admin=is_admin)

        updated = await self.channel_repo.update_channel(
            channel_id,
            name=update_in.name,
            bio=update_in.bio,
            avatar_url=update_in.avatar_url,
            banner_url=update_in.banner_url,
        )
        if updated is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")

        return ChannelResponse.model_validate(updated)

    async def sync_social_links(
        self,
        user_id: UUID,
        channel_id: UUID,
        links_in: list[SocialLinkCreate],
        *,
        is_admin: bool = False,
    ) -> ChannelResponse:
        """Atomically replace a channel's social links after verifying ownership."""
        channel = await self.channel_repo.get_by_id(channel_id, active_only=False)
        if channel is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")

        self._assert_channel_owner(channel, user_id, is_admin=is_admin)

        links_payload = [link.model_dump() for link in links_in]
        updated = await self.channel_repo.upsert_social_links(channel_id, links_payload)
        if updated is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")

        return ChannelResponse.model_validate(updated)

    # -----------------------------------------------------------------------
    # Administrative / Governance Controls
    # -----------------------------------------------------------------------

    async def set_channel_verified(
        self,
        channel_id: UUID,
        is_verified: bool,
    ) -> ChannelResponse:
        """Toggle a channel's official verification badge (super-admin only)."""
        updated = await self.channel_repo.set_verified(channel_id, is_verified)
        if updated is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")
        return ChannelResponse.model_validate(updated)

    async def set_channel_active(
        self,
        channel_id: UUID,
        is_active: bool,
    ) -> ChannelResponse:
        """Suspend (is_active=False) or reactivate (is_active=True) a channel."""
        updated = await self.channel_repo.set_active(channel_id, is_active)
        if updated is None:
            raise NotFoundException(f"Channel '{channel_id}' not found.")
        return ChannelResponse.model_validate(updated)
