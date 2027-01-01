from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.seed import ensure_super_admin
from app.core.security import verify_password


@pytest.mark.asyncio
async def test_ensure_super_admin_returns_none_when_unconfigured() -> None:
    result = await ensure_super_admin(email="", password="")
    assert result is None


@pytest.mark.asyncio
async def test_ensure_super_admin_creates_admin_when_missing() -> None:
    mock_session = AsyncMock()
    mock_session.add = MagicMock()
    mock_session.__aenter__ = AsyncMock(return_value=mock_session)
    mock_session.__aexit__ = AsyncMock(return_value=False)

    mock_repo = MagicMock()
    mock_repo.get_by_email = AsyncMock(return_value=None)

    with (
        patch("app.core.seed.AsyncSessionLocal", return_value=mock_session),
        patch("app.core.seed.UserRepository", return_value=mock_repo),
    ):
        user = await ensure_super_admin(
            email="admin@rkskilltube.com",
            password="Admin@123456",
            full_name="Super Admin",
        )

    assert user is not None
    assert user.email == "admin@rkskilltube.com"
    assert user.role == "ADMIN"
    assert user.is_active is True
    assert user.is_verified is True
    assert user.hashed_password is not None
    assert verify_password("Admin@123456", user.hashed_password)
    mock_session.add.assert_called_once()
    mock_session.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_ensure_super_admin_promotes_existing_user() -> None:
    existing = SimpleNamespace(
        email="admin@rkskilltube.com",
        full_name="Existing User",
        hashed_password=None,
        role="USER",
        is_active=False,
        is_verified=False,
    )

    mock_session = AsyncMock()
    mock_session.__aenter__ = AsyncMock(return_value=mock_session)
    mock_session.__aexit__ = AsyncMock(return_value=False)

    mock_repo = MagicMock()
    mock_repo.get_by_email = AsyncMock(return_value=existing)

    with (
        patch("app.core.seed.AsyncSessionLocal", return_value=mock_session),
        patch("app.core.seed.UserRepository", return_value=mock_repo),
    ):
        user = await ensure_super_admin(
            email="admin@rkskilltube.com",
            password="Admin@123456",
        )

    assert user is existing
    assert existing.role == "ADMIN"
    assert existing.is_active is True
    assert existing.is_verified is True
    assert existing.hashed_password is not None
    assert verify_password("Admin@123456", existing.hashed_password)
    mock_session.commit.assert_awaited_once()
