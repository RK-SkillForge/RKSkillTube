from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import (
    RoleChecker,
    get_channel_service,
    get_current_active_user,
    require_channel_owner,
)
from app.models.channel import Channel
from app.models.user import User
from app.schemas.channel import (
    ChannelCreate,
    ChannelResponse,
    ChannelUpdate,
    SocialLinksSyncRequest,
)
from app.services.channel_service import ChannelService

router = APIRouter(prefix="/channels", tags=["Channels"])


# ---------------------------------------------------------------------------
# Protected Creator Endpoints
# ---------------------------------------------------------------------------


@router.post(
    "",
    response_model=ChannelResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_channel(
    payload: ChannelCreate,
    current_user: User = Depends(get_current_active_user),
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Create the authenticated user's base channel (1-to-1 with user)."""
    return await channel_service.create_channel(current_user.id, payload)


@router.get("/me", response_model=ChannelResponse)
async def get_my_channel(
    current_user: User = Depends(get_current_active_user),
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Retrieve the authenticated user's owned channel for Creator Studio."""
    return await channel_service.get_my_channel(current_user.id)


@router.put("/{channel_id}", response_model=ChannelResponse)
async def update_channel(
    channel_id: UUID,
    payload: ChannelUpdate,
    current_user: User = Depends(get_current_active_user),
    _owned_channel: Channel = Depends(require_channel_owner),
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Update channel branding/metadata (owner or ADMIN only)."""
    return await channel_service.update_channel_profile(
        user_id=current_user.id,
        channel_id=channel_id,
        update_in=payload,
        is_admin=(current_user.role == "ADMIN"),
    )


@router.put("/{channel_id}/social-links", response_model=ChannelResponse)
async def sync_social_links(
    channel_id: UUID,
    payload: SocialLinksSyncRequest,
    current_user: User = Depends(get_current_active_user),
    _owned_channel: Channel = Depends(require_channel_owner),
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Atomically replace/synchronize a channel's social links (owner or ADMIN only)."""
    return await channel_service.sync_social_links(
        user_id=current_user.id,
        channel_id=channel_id,
        links_in=payload.links,
        is_admin=(current_user.role == "ADMIN"),
    )


# ---------------------------------------------------------------------------
# Public Channel Discovery Endpoints (No Auth Required)
# ---------------------------------------------------------------------------


@router.get("/by-handle/{handle}", response_model=ChannelResponse)
async def get_channel_by_handle(
    handle: str,
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Fetch a public active channel profile by its unique @handle."""
    return await channel_service.get_channel_by_handle(handle)


@router.get("/{channel_id}", response_model=ChannelResponse)
async def get_channel_by_id(
    channel_id: UUID,
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Fetch a public active channel profile by its UUID."""
    return await channel_service.get_channel_by_id(channel_id)


# ---------------------------------------------------------------------------
# Administrative Governance Endpoints (ADMIN Only)
# ---------------------------------------------------------------------------


@router.patch(
    "/{channel_id}/verify",
    response_model=ChannelResponse,
    dependencies=[Depends(RoleChecker(["ADMIN"]))],
)
async def set_channel_verified(
    channel_id: UUID,
    is_verified: bool = Query(..., description="Set official creator verification badge."),
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Toggle a channel's official verification badge (ADMIN only)."""
    return await channel_service.set_channel_verified(channel_id, is_verified)


@router.patch(
    "/{channel_id}/status",
    response_model=ChannelResponse,
    dependencies=[Depends(RoleChecker(["ADMIN"]))],
)
async def set_channel_status(
    channel_id: UUID,
    is_active: bool = Query(..., description="False to suspend channel, True to reactivate."),
    channel_service: ChannelService = Depends(get_channel_service),
) -> ChannelResponse:
    """Suspend or reactivate a channel (ADMIN only)."""
    return await channel_service.set_channel_active(channel_id, is_active)
