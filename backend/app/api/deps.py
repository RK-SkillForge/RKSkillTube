from typing import Sequence
from uuid import UUID

<<<<<<< HEAD
from fastapi import Depends, Request
=======
from fastapi import Depends
>>>>>>> upstream/main
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.database import get_db
<<<<<<< HEAD
from app.core.exceptions import (
    CredentialsException,
    NotFoundException,
    PermissionDeniedException,
)
from app.core.security import JWTError, decode_access_token
from app.models.channel import Channel
from app.models.user import User
from app.repositories.channel_repository import ChannelRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.services.channel_service import ChannelService

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login",
    auto_error=False,
)
=======
from app.core.exceptions import CredentialsException, PermissionDeniedException
from app.core.security import JWTError, decode_access_token
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")
>>>>>>> upstream/main


def get_user_repository(db: AsyncSession = Depends(get_db)) -> UserRepository:
    """Provide a UserRepository bound to the current async DB session."""
    return UserRepository(db)


def get_auth_service(
    user_repo: UserRepository = Depends(get_user_repository),
) -> AuthService:
    """Provide an AuthService instance."""
    return AuthService(user_repo)


<<<<<<< HEAD
def get_channel_repository(db: AsyncSession = Depends(get_db)) -> ChannelRepository:
    """Provide a ChannelRepository bound to the current async DB session."""
    return ChannelRepository(db)


def get_channel_service(
    channel_repo: ChannelRepository = Depends(get_channel_repository),
) -> ChannelService:
    """Provide a ChannelService instance."""
    return ChannelService(channel_repo)


async def get_current_user(
    request: Request,
    bearer_token: str | None = Depends(oauth2_scheme),
    user_repo: UserRepository = Depends(get_user_repository),
) -> User:
    """Decode JWT from Authorization header or HttpOnly cookie and fetch the active user."""
    token = bearer_token or request.cookies.get(settings.ACCESS_COOKIE_NAME)
    if not token:
        raise CredentialsException()

=======
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    user_repo: UserRepository = Depends(get_user_repository),
) -> User:
    """Decode Bearer JWT and fetch the corresponding active user."""
>>>>>>> upstream/main
    try:
        payload = decode_access_token(token)
        sub = payload.get("sub")
        if sub is None:
            raise CredentialsException()
        user_id = UUID(sub)
    except (JWTError, ValueError) as exc:
        raise CredentialsException() from exc

    user = await user_repo.get_by_id(user_id, active_only=True)
    if user is None:
        raise CredentialsException("User not found or inactive")
    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Ensure the authenticated user account is active."""
    if not current_user.is_active:
        raise CredentialsException("Inactive user account")
    return current_user


class RoleChecker:
    """FastAPI dependency guard enforcing RBAC role membership."""

    def __init__(self, allowed_roles: Sequence[str]) -> None:
        self.allowed_roles = set(allowed_roles)

    def __call__(
        self,
        current_user: User = Depends(get_current_active_user),
    ) -> User:
        if current_user.role not in self.allowed_roles:
            raise PermissionDeniedException(
                f"Operation requires one of roles: {', '.join(sorted(self.allowed_roles))}"
            )
        return current_user
<<<<<<< HEAD


async def require_channel_owner(
    channel_id: UUID,
    current_user: User = Depends(get_current_active_user),
    channel_repo: ChannelRepository = Depends(get_channel_repository),
) -> Channel:
    """Verify the caller owns the target channel or holds ADMIN role (IDOR guard)."""
    channel = await channel_repo.get_by_id(channel_id, active_only=False)
    if channel is None:
        raise NotFoundException(f"Channel '{channel_id}' not found.")
    if current_user.role != "ADMIN" and channel.owner_id != current_user.id:
        raise PermissionDeniedException(
            "You do not have permission to modify this channel."
        )
    return channel
=======
>>>>>>> upstream/main
