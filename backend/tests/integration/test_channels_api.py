from datetime import datetime, timezone
from typing import Any, Optional, Sequence
from uuid import UUID, uuid4

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.api.deps import get_channel_repository, get_user_repository
from app.core.security import create_access_token
from app.main import app
from app.models.channel import Channel, ChannelSocialLink
from app.models.user import User


class InMemoryChannelRepository:
    """In-memory replacement for ChannelRepository to test all APIs without PostgreSQL."""

    def __init__(self) -> None:
        self.channels: dict[UUID, Channel] = {}

    def _visible(self, channel: Channel, active_only: bool) -> bool:
        return channel.is_active if active_only else True

    async def get_by_id(
        self, channel_id: UUID, *, active_only: bool = True
    ) -> Optional[Channel]:
        ch = self.channels.get(channel_id)
        if ch is None or not self._visible(ch, active_only):
            return None
        return ch

    async def get_by_handle(
        self, handle: str, *, active_only: bool = True
    ) -> Optional[Channel]:
        normalized = handle.strip().lstrip("@").lower()
        for ch in self.channels.values():
            if ch.handle == normalized and self._visible(ch, active_only):
                return ch
        return None

    async def get_by_owner_id(
        self, owner_id: UUID, *, active_only: bool = True
    ) -> Optional[Channel]:
        for ch in self.channels.values():
            if ch.owner_id == owner_id and self._visible(ch, active_only):
                return ch
        return None

    async def get_by_slug(
        self, slug: str, *, active_only: bool = True
    ) -> Optional[Channel]:
        normalized = slug.strip().lower()
        for ch in self.channels.values():
            if ch.slug == normalized and self._visible(ch, active_only):
                return ch
        return None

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
        now = datetime.now(timezone.utc)
        channel = Channel(
            id=uuid4(),
            owner_id=owner_id,
            name=name.strip(),
            handle=handle.strip().lstrip("@").lower(),
            slug=slug.strip().lower(),
            bio=bio.strip() if bio else None,
            avatar_url=avatar_url.strip() if avatar_url else None,
            banner_url=banner_url.strip() if banner_url else None,
            is_verified=False,
            is_active=True,
            created_at=now,
            updated_at=now,
            social_links=[],
        )
        self.channels[channel.id] = channel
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
        ch = self.channels.get(channel_id)
        if ch is None:
            return None
        if name is not None and name.strip():
            ch.name = name.strip()
        if bio is not None:
            ch.bio = bio.strip() or None
        if avatar_url is not None:
            ch.avatar_url = avatar_url.strip() or None
        if banner_url is not None:
            ch.banner_url = banner_url.strip() or None
        ch.updated_at = datetime.now(timezone.utc)
        return ch

    async def upsert_social_links(
        self,
        channel_id: UUID,
        links_list: Sequence[dict[str, Any]],
    ) -> Optional[Channel]:
        ch = self.channels.get(channel_id)
        if ch is None:
            return None
        ch.social_links = [
            ChannelSocialLink(
                id=uuid4(),
                channel_id=channel_id,
                platform=str(link["platform"]).strip().lower(),
                url=str(link["url"]).strip(),
                display_order=int(link.get("display_order", idx)),
            )
            for idx, link in enumerate(links_list)
        ]
        ch.updated_at = datetime.now(timezone.utc)
        return ch

    async def set_verified(
        self, channel_id: UUID, is_verified: bool
    ) -> Optional[Channel]:
        ch = self.channels.get(channel_id)
        if ch is None:
            return None
        ch.is_verified = is_verified
        ch.updated_at = datetime.now(timezone.utc)
        return ch

    async def set_active(
        self, channel_id: UUID, is_active: bool
    ) -> Optional[Channel]:
        ch = self.channels.get(channel_id)
        if ch is None:
            return None
        ch.is_active = is_active
        ch.updated_at = datetime.now(timezone.utc)
        return ch


class InMemoryUserRepository:
    """In-memory UserRepository stub for JWT authentication in tests."""

    def __init__(self, users: dict[UUID, User]) -> None:
        self.users = users

    async def get_by_id(
        self, user_id: UUID, *, active_only: bool = True
    ) -> Optional[User]:
        user = self.users.get(user_id)
        if user is None:
            return None
        if active_only and not user.is_active:
            return None
        return user


def _make_user(role: str = "USER") -> User:
    return User(
        id=uuid4(),
        email=f"{role.lower()}_{uuid4().hex[:6]}@example.com",
        full_name=f"Test {role}",
        role=role,
        is_active=True,
        is_verified=True,
    )


def _auth_header(user: User) -> dict[str, str]:
    token = create_access_token(subject=user.id, role=user.role)
    return {"Authorization": f"Bearer {token}"}


@pytest_asyncio.fixture
async def channel_test_env():
    """Provide an HTTPX AsyncClient and seeded creator, other user, and admin users."""
    creator = _make_user("USER")
    other_user = _make_user("USER")
    admin_user = _make_user("ADMIN")

    channel_repo = InMemoryChannelRepository()
    user_repo = InMemoryUserRepository(
        {
            creator.id: creator,
            other_user.id: other_user,
            admin_user.id: admin_user,
        }
    )

    app.dependency_overrides[get_channel_repository] = lambda: channel_repo
    app.dependency_overrides[get_user_repository] = lambda: user_repo

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield {
            "client": client,
            "creator": creator,
            "other_user": other_user,
            "admin": admin_user,
        }

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_create_channel_and_validations(channel_test_env):
    client: AsyncClient = channel_test_env["client"]
    creator: User = channel_test_env["creator"]
    other_user: User = channel_test_env["other_user"]

    # 1. Unauthenticated request is rejected (401)
    unauth = await client.post(
        "/api/v1/channels",
        json={"name": "No Auth", "handle": "noauth"},
    )
    assert unauth.status_code == 401

    # 2. Reserved handle is rejected (422 from schema validator)
    reserved = await client.post(
        "/api/v1/channels",
        headers=_auth_header(creator),
        json={"name": "Admin Channel", "handle": "admin"},
    )
    assert reserved.status_code == 422

    # 3. Valid creation normalizes '@Coder_Pro' -> 'coder_pro' (201)
    created = await client.post(
        "/api/v1/channels",
        headers=_auth_header(creator),
        json={
            "name": "Coder Pro",
            "handle": "@Coder_Pro",
            "bio": "CS lectures and system design.",
        },
    )
    assert created.status_code == 201
    data = created.json()
    assert data["name"] == "Coder Pro"
    assert data["handle"] == "coder_pro"
    assert data["slug"].startswith("coder-pro-")
    assert data["owner_id"] == str(creator.id)
    assert data["is_verified"] is False
    assert data["is_active"] is True

    # 4. Same user creating a second channel fails (400 Bad Request)
    second = await client.post(
        "/api/v1/channels",
        headers=_auth_header(creator),
        json={"name": "Second Channel", "handle": "second_handle"},
    )
    assert second.status_code == 400

    # 5. Another user claiming the same handle fails (409 Conflict)
    conflict = await client.post(
        "/api/v1/channels",
        headers=_auth_header(other_user),
        json={"name": "Copycat", "handle": "coder_pro"},
    )
    assert conflict.status_code == 409


@pytest.mark.asyncio
async def test_public_and_my_channel_lookups(channel_test_env):
    client: AsyncClient = channel_test_env["client"]
    creator: User = channel_test_env["creator"]
    other_user: User = channel_test_env["other_user"]

    # User without a channel gets 404 on /me
    no_channel = await client.get("/api/v1/channels/me", headers=_auth_header(other_user))
    assert no_channel.status_code == 404

    # Create channel
    created = await client.post(
        "/api/v1/channels",
        headers=_auth_header(creator),
        json={"name": "Dev Stream", "handle": "devstream", "bio": "Live coding"},
    )
    channel_id = created.json()["id"]

    # GET /me returns owner's channel
    me_res = await client.get("/api/v1/channels/me", headers=_auth_header(creator))
    assert me_res.status_code == 200
    assert me_res.json()["id"] == channel_id

    # Public GET /by-handle/{handle} (case-insensitive, no auth required)
    by_handle = await client.get("/api/v1/channels/by-handle/DevStream")
    assert by_handle.status_code == 200
    assert by_handle.json()["handle"] == "devstream"

    # Public GET /{channel_id}
    by_id = await client.get(f"/api/v1/channels/{channel_id}")
    assert by_id.status_code == 200
    assert by_id.json()["id"] == channel_id

    # Non-existent handle returns 404
    missing = await client.get("/api/v1/channels/by-handle/does_not_exist")
    assert missing.status_code == 404


@pytest.mark.asyncio
async def test_update_channel_and_social_links_with_idor_protection(channel_test_env):
    client: AsyncClient = channel_test_env["client"]
    creator: User = channel_test_env["creator"]
    other_user: User = channel_test_env["other_user"]

    created = await client.post(
        "/api/v1/channels",
        headers=_auth_header(creator),
        json={"name": "Original Name", "handle": "orig_handle", "bio": "Original bio"},
    )
    channel_id = created.json()["id"]

    # Non-owner attempting PUT /{id} gets 403 Forbidden (IDOR guard)
    idor_update = await client.put(
        f"/api/v1/channels/{channel_id}",
        headers=_auth_header(other_user),
        json={"name": "Hacked Name"},
    )
    assert idor_update.status_code == 403

    # Owner partial update updates only provided fields and preserves bio
    owner_update = await client.put(
        f"/api/v1/channels/{channel_id}",
        headers=_auth_header(creator),
        json={
            "name": "Updated Name",
            "avatar_url": "https://cdn.example.com/avatar.png",
        },
    )
    assert owner_update.status_code == 200
    updated_data = owner_update.json()
    assert updated_data["name"] == "Updated Name"
    assert updated_data["bio"] == "Original bio"
    assert updated_data["avatar_url"] == "https://cdn.example.com/avatar.png"

    # Unsafe social link URL (javascript: or http://) is rejected (422)
    unsafe_links = await client.put(
        f"/api/v1/channels/{channel_id}/social-links",
        headers=_auth_header(creator),
        json={
            "links": [
                {"platform": "website", "url": "javascript:alert(1)", "display_order": 0}
            ]
        },
    )
    assert unsafe_links.status_code == 422

    # Non-owner cannot sync social links (403)
    idor_links = await client.put(
        f"/api/v1/channels/{channel_id}/social-links",
        headers=_auth_header(other_user),
        json={"links": [{"platform": "github", "url": "https://github.com/x", "display_order": 0}]},
    )
    assert idor_links.status_code == 403

    # Owner syncs social links atomically (200)
    sync_res = await client.put(
        f"/api/v1/channels/{channel_id}/social-links",
        headers=_auth_header(creator),
        json={
            "links": [
                {"platform": "GitHub", "url": "https://github.com/coderpro", "display_order": 1},
                {"platform": "LinkedIn", "url": "https://linkedin.com/in/coderpro", "display_order": 2},
            ]
        },
    )
    assert sync_res.status_code == 200
    links = sync_res.json()["social_links"]
    assert len(links) == 2
    assert links[0]["platform"] == "github"
    assert links[1]["platform"] == "linkedin"


@pytest.mark.asyncio
async def test_admin_governance_verify_and_suspend(channel_test_env):
    client: AsyncClient = channel_test_env["client"]
    creator: User = channel_test_env["creator"]
    admin_user: User = channel_test_env["admin"]

    created = await client.post(
        "/api/v1/channels",
        headers=_auth_header(creator),
        json={"name": "Gov Test", "handle": "gov_test"},
    )
    channel_id = created.json()["id"]

    # Regular user cannot verify or suspend a channel (403)
    user_verify = await client.patch(
        f"/api/v1/channels/{channel_id}/verify?is_verified=true",
        headers=_auth_header(creator),
    )
    assert user_verify.status_code == 403

    user_suspend = await client.patch(
        f"/api/v1/channels/{channel_id}/status?is_active=false",
        headers=_auth_header(creator),
    )
    assert user_suspend.status_code == 403

    # Admin verifies the channel (200)
    admin_verify = await client.patch(
        f"/api/v1/channels/{channel_id}/verify?is_verified=true",
        headers=_auth_header(admin_user),
    )
    assert admin_verify.status_code == 200
    assert admin_verify.json()["is_verified"] is True

    # Admin suspends the channel -> hidden from public lookup (404)
    admin_suspend = await client.patch(
        f"/api/v1/channels/{channel_id}/status?is_active=false",
        headers=_auth_header(admin_user),
    )
    assert admin_suspend.status_code == 200
    assert admin_suspend.json()["is_active"] is False

    public_while_suspended = await client.get("/api/v1/channels/by-handle/gov_test")
    assert public_while_suspended.status_code == 404

    # Admin reactivates the channel -> visible again (200)
    admin_reactivate = await client.patch(
        f"/api/v1/channels/{channel_id}/status?is_active=true",
        headers=_auth_header(admin_user),
    )
    assert admin_reactivate.status_code == 200
    assert admin_reactivate.json()["is_active"] is True

    public_after_reactivate = await client.get("/api/v1/channels/by-handle/gov_test")
    assert public_after_reactivate.status_code == 200
