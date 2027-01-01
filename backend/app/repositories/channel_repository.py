from datetime import datetime, timezone
from typing import Any, Optional, Sequence
from uuid import UUID

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.channel import Channel, ChannelSocialLink


class ChannelRepository:
    """Data-access layer for Channel and ChannelSocialLink persistence (SQLAlchemy 2.0 Async)."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # -----------------------------------------------------------------------
    # Channel Lookups
    # -----------------------------------------------------------------------

    async def get_by_id(
        self,
        channel_id: UUID,
        *,
        active_only: bool = True,
    ) -> Optional[Channel]:
        """Fetch a channel by UUID primary key, eager-loading social links."""
        stmt = (
            select(Channel)
            .options(selectinload(Channel.social_links))
            .where(Channel.id == channel_id)
        )
        if active_only:
            stmt = stmt.where(Channel.is_active.is_(True))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_handle(
        self,
        handle: str,
        *,
        active_only: bool = True,
    ) -> Optional[Channel]:
        """Fetch a channel by normalized lowercase handle, eager-loading social links."""
        normalized_handle = handle.strip().lstrip("@").lower()
        stmt = (
            select(Channel)
            .options(selectinload(Channel.social_links))
            .where(Channel.handle == normalized_handle)
        )
        if active_only:
            stmt = stmt.where(Channel.is_active.is_(True))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_owner_id(
        self,
        owner_id: UUID,
        *,
        active_only: bool = True,
    ) -> Optional[Channel]:
        """Fetch a channel by its owner's UUID, eager-loading social links."""
        stmt = (
            select(Channel)
            .options(selectinload(Channel.social_links))
            .where(Channel.owner_id == owner_id)
        )
        if active_only:
            stmt = stmt.where(Channel.is_active.is_(True))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_slug(
        self,
        slug: str,
        *,
        active_only: bool = True,
    ) -> Optional[Channel]:
        """Fetch a channel by normalized lowercase slug."""
        normalized_slug = slug.strip().lower()
        stmt = (
            select(Channel)
            .options(selectinload(Channel.social_links))
            .where(Channel.slug == normalized_slug)
        )
        if active_only:
            stmt = stmt.where(Channel.is_active.is_(True))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    # -----------------------------------------------------------------------
    # Channel Creation & Updates
    # -----------------------------------------------------------------------

    async def create_channel(
        self,
        *,
        owner_id: UUID,
        name: str,
        handle: str,
        slug: str,
        bio: Optional[str] = None,
        avatar_url: Optional[str] = None,
        banner_url: Optional[str] = None,
    ) -> Channel:
        """Persist a new channel record and return it with relationships loaded."""
        channel = Channel(
            owner_id=owner_id,
            name=name.strip(),
            handle=handle.strip().lstrip("@").lower(),
            slug=slug.strip().lower(),
            bio=bio.strip() if bio else None,
            avatar_url=avatar_url.strip() if avatar_url else None,
            banner_url=banner_url.strip() if banner_url else None,
        )
        self.db.add(channel)
        await self.db.commit()
        await self.db.refresh(channel, attribute_names=["social_links"])
        return channel

    async def update_channel(
        self,
        channel_id: UUID,
        *,
        name: Optional[str] = None,
        bio: Optional[str] = None,
        avatar_url: Optional[str] = None,
        banner_url: Optional[str] = None,
    ) -> Optional[Channel]:
        """
        Partially update an existing channel's metadata/branding.

        Fields left as None are not modified. Passing an empty string for
        nullable fields (bio, avatar_url, banner_url) clears them to NULL.
        """
        values: dict[str, Any] = {}

        if name is not None:
            cleaned_name = name.strip()
            if cleaned_name:
                values["name"] = cleaned_name
        if bio is not None:
            values["bio"] = bio.strip() or None
        if avatar_url is not None:
            values["avatar_url"] = avatar_url.strip() or None
        if banner_url is not None:
            values["banner_url"] = banner_url.strip() or None

        if not values:
            return await self.get_by_id(channel_id, active_only=False)

        values["updated_at"] = datetime.now(timezone.utc)

        stmt = (
            update(Channel)
            .where(Channel.id == channel_id)
            .values(**values)
        )
        result = await self.db.execute(stmt)
        if result.rowcount == 0:
            return None

        await self.db.commit()
        return await self.get_by_id(channel_id, active_only=False)

    # -----------------------------------------------------------------------
    # Social Links Synchronization
    # -----------------------------------------------------------------------

    async def upsert_social_links(
        self,
        channel_id: UUID,
        links_list: Sequence[dict[str, Any]],
    ) -> Optional[Channel]:
        """
        Atomically replace all social links for a channel inside a transaction.

        Returns the updated Channel with social_links loaded, or None if the
        channel does not exist.
        """
        channel = await self.get_by_id(channel_id, active_only=False)
        if channel is None:
            return None

        # Remove existing links for this channel, then insert the new set
        await self.db.execute(
            delete(ChannelSocialLink).where(ChannelSocialLink.channel_id == channel_id)
        )

        for idx, link in enumerate(links_list):
            social_link = ChannelSocialLink(
                channel_id=channel_id,
                platform=str(link["platform"]).strip().lower(),
                url=str(link["url"]).strip(),
                display_order=int(link.get("display_order", idx)),
            )
            self.db.add(social_link)

        await self.db.commit()
        # Expire cached relationship so get_by_id fetches the newly inserted links
        self.db.expire(channel, ["social_links"])
        return await self.get_by_id(channel_id, active_only=False)

    # -----------------------------------------------------------------------
    # Administrative / Governance Controls
    # -----------------------------------------------------------------------

    async def set_verified(
        self,
        channel_id: UUID,
        is_verified: bool,
    ) -> Optional[Channel]:
        """Toggle a channel's verification badge (super-admin action)."""
        stmt = (
            update(Channel)
            .where(Channel.id == channel_id)
            .values(is_verified=is_verified, updated_at=datetime.now(timezone.utc))
        )
        result = await self.db.execute(stmt)
        if result.rowcount == 0:
            return None

        await self.db.commit()
        return await self.get_by_id(channel_id, active_only=False)

    async def set_active(
        self,
        channel_id: UUID,
        is_active: bool,
    ) -> Optional[Channel]:
        """Suspend (is_active=False) or reactivate (is_active=True) a channel."""
        stmt = (
            update(Channel)
            .where(Channel.id == channel_id)
            .values(is_active=is_active, updated_at=datetime.now(timezone.utc))
        )
        result = await self.db.execute(stmt)
        if result.rowcount == 0:
            return None

        await self.db.commit()
        return await self.get_by_id(channel_id, active_only=False)
