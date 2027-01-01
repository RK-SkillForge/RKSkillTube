import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.config import settings
from app.core.database import get_db
from app.main import app
from app.repositories.user_repository import UserRepository


@pytest_asyncio.fixture
async def db_session():
    """Provide an isolated async DB session wrapped in a rolled-back transaction."""
    test_engine = create_async_engine(settings.DATABASE_URL, poolclass=NullPool)
    async with test_engine.connect() as conn:
        trans = await conn.begin()
        session = AsyncSession(
            bind=conn,
            expire_on_commit=False,
            join_transaction_mode="create_savepoint",
        )
        try:
            yield session
        finally:
            await session.close()
            await trans.rollback()
    await test_engine.dispose()


@pytest_asyncio.fixture
async def client(db_session: AsyncSession):
    """HTTPX AsyncClient wired to FastAPI with the isolated DB session override."""

    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


def _unique_email(prefix: str = "student") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}@example.com"


@pytest.mark.asyncio
async def test_register_and_duplicate_email_rejected(client: AsyncClient):
    email = _unique_email("reg")
    payload = {
        "email": f"  {email.upper()} ",
        "password": "Password123!",
        "full_name": "  Test Student  ",
    }

    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == email
    assert data["full_name"] == "Test Student"
    assert data["role"] == "USER"
    assert data["is_active"] is True
    assert data["is_verified"] is False
    assert "hashed_password" not in data

    dup_res = await client.post("/api/v1/auth/register", json=payload)
    assert dup_res.status_code == 400


@pytest.mark.asyncio
async def test_login_refresh_replay_detection_and_logout(client: AsyncClient):
    email = _unique_email("auth")
    password = "Password123!"
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "Auth User"},
    )
    assert reg_res.status_code == 201

    # Wrong password fails
    bad_login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Valid login returns token pair
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    tokens = login_res.json()
    assert tokens["token_type"] == "bearer"
    access_1 = tokens["access_token"]
    refresh_1 = tokens["refresh_token"]

    # Refresh rotates token pair
    refresh_res = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_1},
    )
    assert refresh_res.status_code == 200
    new_tokens = refresh_res.json()
    refresh_2 = new_tokens["refresh_token"]
    assert refresh_2 != refresh_1

    # Replay of refresh_1 is rejected and revokes the entire lineage (including refresh_2)
    replay_res = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_1},
    )
    assert replay_res.status_code == 401

    revoked_lineage_res = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_2},
    )
    assert revoked_lineage_res.status_code == 401

    # Fresh login + logout revokes the refresh token
    login_2 = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_2.status_code == 200
    t2 = login_2.json()

    logout_res = await client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": t2["refresh_token"]},
        headers={"Authorization": f"Bearer {t2['access_token']}"},
    )
    assert logout_res.status_code == 200

    after_logout = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": t2["refresh_token"]},
    )
    assert after_logout.status_code == 401


@pytest.mark.asyncio
async def test_google_oauth_provisions_verified_user(client: AsyncClient):
    email = _unique_email("google")
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "email": email,
        "email_verified": "true",
        "name": "Google Learner",
        "picture": "https://example.com/avatar.png",
        "aud": settings.GOOGLE_CLIENT_ID,
    }

    with patch("app.services.auth_service.httpx.AsyncClient") as mock_http:
        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response
        mock_http.return_value.__aenter__.return_value = mock_client

        res = await client.post(
            "/api/v1/auth/google",
            json={"id_token": "fake-google-id-token"},
        )

    assert res.status_code == 200
    tokens = res.json()
    me_res = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me_res.status_code == 200
    me = me_res.json()
    assert me["email"] == email
    assert me["is_verified"] is True
    assert me["role"] == "USER"


@pytest.mark.asyncio
async def test_google_oauth_links_to_existing_email_password_account(
    client: AsyncClient,
    db_session: AsyncSession,
):
    email = _unique_email("linked")
    password = "Password123!"

    # 1. User registers with email + password (starts unverified)
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "Email User"},
    )
    assert reg_res.status_code == 201
    original_user = reg_res.json()
    assert original_user["is_verified"] is False

    # Elevate role to CREATOR to verify role/account identity is preserved
    repo = UserRepository(db_session)
    await repo.update_user_role(uuid.UUID(original_user["id"]), "CREATOR")

    # 2. Same user signs in with "Continue with Google" using the same email
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "email": email,
        "email_verified": "true",
        "name": "Google Display Name",
        "picture": "https://example.com/google-avatar.png",
        "aud": settings.GOOGLE_CLIENT_ID,
    }

    with patch("app.services.auth_service.httpx.AsyncClient") as mock_http:
        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response
        mock_http.return_value.__aenter__.return_value = mock_client

        google_res = await client.post(
            "/api/v1/auth/google",
            json={"id_token": "fake-google-id-token"},
        )

    assert google_res.status_code == 200
    google_tokens = google_res.json()

    me_res = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {google_tokens['access_token']}"},
    )
    assert me_res.status_code == 200
    linked_user = me_res.json()
    assert linked_user["id"] == original_user["id"]
    assert linked_user["role"] == "CREATOR"
    assert linked_user["is_verified"] is True
    assert linked_user["avatar_url"] == "https://example.com/google-avatar.png"

    # 3. Original email + password login still works and resolves to the same user
    pw_login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert pw_login.status_code == 200
    pw_me = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {pw_login.json()['access_token']}"},
    )
    assert pw_me.status_code == 200
    assert pw_me.json()["id"] == original_user["id"]


@pytest.mark.asyncio
async def test_profile_update_and_password_change(client: AsyncClient):
    email = _unique_email("profile")
    old_pw = "InitialPass123!"
    new_pw = "UpdatedPass456!"

    # Unauthenticated access is rejected
    unauth = await client.get("/api/v1/users/me")
    assert unauth.status_code == 401

    await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": old_pw, "full_name": "Original Name"},
    )
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": old_pw},
    )
    access_token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {access_token}"}

    # Update profile
    upd_res = await client.put(
        "/api/v1/users/me",
        json={
            "full_name": "Updated Name",
            "bio": "Learning FastAPI & Next.js",
            "avatar_url": "https://example.com/me.png",
        },
        headers=headers,
    )
    assert upd_res.status_code == 200
    updated = upd_res.json()
    assert updated["full_name"] == "Updated Name"
    assert updated["bio"] == "Learning FastAPI & Next.js"

    # Wrong current password fails
    bad_pw = await client.put(
        "/api/v1/users/me/password",
        json={"current_password": "WrongCurrent123!", "new_password": new_pw},
        headers=headers,
    )
    assert bad_pw.status_code == 400

    # Valid password change succeeds
    ok_pw = await client.put(
        "/api/v1/users/me/password",
        json={"current_password": old_pw, "new_password": new_pw},
        headers=headers,
    )
    assert ok_pw.status_code == 200

    # New password works for login
    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": new_pw},
    )
    assert new_login.status_code == 200


@pytest.mark.asyncio
async def test_admin_rbac_and_user_governance(
    client: AsyncClient,
    db_session: AsyncSession,
):
    student_email = _unique_email("student")
    admin_email = _unique_email("admin")

    s_res = await client.post(
        "/api/v1/auth/register",
        json={"email": student_email, "password": "Password123!", "full_name": "Student"},
    )
    student_id = s_res.json()["id"]

    a_res = await client.post(
        "/api/v1/auth/register",
        json={"email": admin_email, "password": "Password123!", "full_name": "Admin"},
    )
    admin_id = uuid.UUID(a_res.json()["id"])

    # Elevate admin account directly via repository for test setup
    repo = UserRepository(db_session)
    await repo.update_user_role(admin_id, "ADMIN")

    student_login = await client.post(
        "/api/v1/auth/login",
        json={"email": student_email, "password": "Password123!"},
    )
    student_headers = {"Authorization": f"Bearer {student_login.json()['access_token']}"}
    student_refresh = student_login.json()["refresh_token"]

    admin_login = await client.post(
        "/api/v1/auth/login",
        json={"email": admin_email, "password": "Password123!"},
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    # Student cannot access admin routes
    forbidden = await client.get("/api/v1/admin/users", headers=student_headers)
    assert forbidden.status_code == 403

    # Admin lists users
    list_res = await client.get(
        f"/api/v1/admin/users?search={student_email}",
        headers=admin_headers,
    )
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # Admin elevates student to CREATOR
    role_res = await client.put(
        f"/api/v1/admin/users/{student_id}/role",
        json={"role": "CREATOR"},
        headers=admin_headers,
    )
    assert role_res.status_code == 200
    assert role_res.json()["role"] == "CREATOR"

    # Admin suspends user -> revokes active tokens and blocks login
    suspend_res = await client.patch(
        f"/api/v1/admin/users/{student_id}/status",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert suspend_res.status_code == 200
    assert suspend_res.json()["is_active"] is False

    blocked_refresh = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": student_refresh},
    )
    assert blocked_refresh.status_code == 401

    blocked_login = await client.post(
        "/api/v1/auth/login",
        json={"email": student_email, "password": "Password123!"},
    )
    assert blocked_login.status_code == 401


@pytest.mark.asyncio
async def test_httponly_cookie_auth_flow(client: AsyncClient):
    email = _unique_email("cookie")
    password = "Password123!"
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "Cookie User"},
    )
    assert reg_res.status_code == 201

    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    set_cookies = login_res.headers.get_list("set-cookie")
    assert any(
        c.startswith(f"{settings.ACCESS_COOKIE_NAME}=") and "HttpOnly" in c
        for c in set_cookies
    )
    assert any(
        c.startswith(f"{settings.REFRESH_COOKIE_NAME}=") and "HttpOnly" in c
        for c in set_cookies
    )

    # Access protected route using HttpOnly cookies (no Authorization header)
    me_res = await client.get("/api/v1/users/me")
    assert me_res.status_code == 200
    assert me_res.json()["email"] == email

    # Refresh using HttpOnly cookie (no JSON body)
    refresh_res = await client.post("/api/v1/auth/refresh")
    assert refresh_res.status_code == 200

    # Logout using HttpOnly cookies clears cookies and revokes session
    logout_res = await client.post("/api/v1/auth/logout")
    assert logout_res.status_code == 200

    after_me = await client.get("/api/v1/users/me")
    assert after_me.status_code == 401
    after_refresh = await client.post("/api/v1/auth/refresh")
    assert after_refresh.status_code == 401
