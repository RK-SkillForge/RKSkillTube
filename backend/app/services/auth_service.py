from datetime import datetime, timedelta, timezone

import httpx

from app.config import settings
from app.core.exceptions import BadRequestException, CredentialsException
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import (
    PasswordChangeRequest,
    TokenPairResponse,
    UserProfileUpdate,
    UserRegisterRequest,
)


class AuthService:
    """Business logic for authentication, token rotation, and user profile management."""

    GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"

    def __init__(self, user_repo: UserRepository) -> None:
        self.user_repo = user_repo

    async def register_user(self, data: UserRegisterRequest) -> User:
        """Register a new USER account with a unique email and bcrypt-hashed password."""
        existing = await self.user_repo.get_by_email(data.email, active_only=False)
        if existing is not None:
            raise BadRequestException("An account with this email already exists")

        hashed_pw = hash_password(data.password)
        return await self.user_repo.create_user(
            email=data.email,
            full_name=data.full_name,
            hashed_password=hashed_pw,
            role="USER",
            is_verified=False,
        )

    async def authenticate_user(self, email: str, password: str) -> User:
        """Verify email/password credentials for an active user."""
        user = await self.user_repo.get_by_email(email, active_only=True)
        if (
            user is None
            or user.hashed_password is None
            or not verify_password(password, user.hashed_password)
        ):
            raise CredentialsException("Invalid email or password")
        return user

    async def create_token_pair(self, user: User) -> TokenPairResponse:
        """Issue a short-lived JWT access token and a persisted opaque refresh token."""
        access_token = create_access_token(subject=user.id, role=user.role)
        raw_refresh_token = generate_refresh_token()
        token_hash = hash_refresh_token(raw_refresh_token)
        expires_at = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )

        await self.user_repo.store_refresh_token(
            token_hash=token_hash,
            user_id=user.id,
            expires_at=expires_at,
        )

        return TokenPairResponse(
            access_token=access_token,
            refresh_token=raw_refresh_token,
            token_type="bearer",
        )

    async def rotate_refresh_token(self, raw_refresh_token: str) -> TokenPairResponse:
        """Atomically rotate a refresh token; revoke entire user lineage on replay."""
        token_hash = hash_refresh_token(raw_refresh_token)
        stored_token = await self.user_repo.find_refresh_token(token_hash)

        if stored_token is None:
            raise CredentialsException("Invalid refresh token")

        if stored_token.revoked:
            # Replay detected: invalidate all active sessions for this user
            await self.user_repo.revoke_all_user_tokens(stored_token.user_id)
            raise CredentialsException("Refresh token reuse detected; all sessions revoked")

        if stored_token.expires_at < datetime.now(timezone.utc):
            await self.user_repo.revoke_token(token_hash)
            raise CredentialsException("Refresh token has expired")

        user = await self.user_repo.get_by_id(stored_token.user_id, active_only=True)
        if user is None:
            raise CredentialsException("User account is inactive or not found")

        await self.user_repo.revoke_token(token_hash)
        return await self.create_token_pair(user)

    async def logout(self, raw_refresh_token: str) -> None:
        """Revoke the provided refresh token to terminate the session."""
        token_hash = hash_refresh_token(raw_refresh_token)
        await self.user_repo.revoke_token(token_hash)

    async def authenticate_google(self, id_token: str) -> TokenPairResponse:
        """Validate a Google OAuth 2.0 ID token and issue a platform token pair."""
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                self.GOOGLE_TOKENINFO_URL,
                params={"id_token": id_token},
            )

        if response.status_code != 200:
            raise CredentialsException("Invalid Google ID token")

        payload = response.json()
        if settings.GOOGLE_CLIENT_ID and payload.get("aud") != settings.GOOGLE_CLIENT_ID:
            raise CredentialsException("Google token audience mismatch")

        email = payload.get("email")
        email_verified = str(payload.get("email_verified", "")).lower() == "true"
        if not email or not email_verified:
            raise CredentialsException("Google account email is missing or unverified")

        user = await self.user_repo.get_by_email(email, active_only=False)
        if user is not None:
            if not user.is_active:
                raise CredentialsException("User account is inactive")
            user = await self.user_repo.mark_verified_from_oauth(
                user,
                avatar_url=payload.get("picture"),
            )
        else:
            full_name = payload.get("name") or email.split("@")[0]
            user = await self.user_repo.create_user(
                email=email,
                full_name=full_name,
                hashed_password=None,
                role="USER",
                is_verified=True,
                avatar_url=payload.get("picture"),
            )

        return await self.create_token_pair(user)

    async def update_profile(self, user: User, data: UserProfileUpdate) -> User:
        """Update the authenticated user's profile attributes."""
        return await self.user_repo.update_profile(
            user,
            full_name=data.full_name,
            bio=data.bio,
            avatar_url=data.avatar_url,
        )

    async def change_password(self, user: User, data: PasswordChangeRequest) -> None:
        """Verify current password and update to a new bcrypt hash."""
        if user.hashed_password is None or not verify_password(
            data.current_password,
            user.hashed_password,
        ):
            raise BadRequestException("Current password is incorrect")

        new_hash = hash_password(data.new_password)
        await self.user_repo.update_password(user, new_hash)
