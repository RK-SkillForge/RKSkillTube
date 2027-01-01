import uuid
from typing import Optional

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Channel(Base, UUIDMixin, TimestampMixin):
    """SQLAlchemy entity for creator channels (1-to-1 with users)."""

    __tablename__ = "channels"
    __table_args__ = (
        UniqueConstraint("owner_id", name="uq_channels_owner"),
        UniqueConstraint("handle", name="uq_channels_handle"),
        UniqueConstraint("slug", name="uq_channels_slug"),
    )

    owner_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    handle: Mapped[str] = mapped_column(
        String(30),
        index=True,
        nullable=False,
    )
    slug: Mapped[str] = mapped_column(
        String(120),
        index=True,
        nullable=False,
    )
    bio: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    avatar_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
    )
    banner_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
    )
    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default="false",
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default="true",
    )

    social_links: Mapped[list["ChannelSocialLink"]] = relationship(
        back_populates="channel",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class ChannelSocialLink(Base, UUIDMixin):
    """SQLAlchemy entity for external social links belonging to a channel."""

    __tablename__ = "channel_social_links"

    channel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("channels.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    platform: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )
    url: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )
    display_order: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    channel: Mapped["Channel"] = relationship(back_populates="social_links")

