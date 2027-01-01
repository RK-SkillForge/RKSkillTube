from datetime import datetime
from enum import Enum
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserRole(str, Enum):
    """Platform RBAC roles defined in Feature 01."""

    USER = "USER"
    CREATOR = "CREATOR"
    ADMIN = "ADMIN"


# ---------------------------------------------------------------------------
# Sign-Up & Login (Authentication) Schemas
# ---------------------------------------------------------------------------


class UserRegisterRequest(BaseModel):
    """Request schema for POST /api/v1/auth/register."""

    email: EmailStr = Field(..., max_length=255, description="User email address.")
    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Plaintext password (hashed with bcrypt on the server).",
    )
    full_name: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="User display name.",
    )

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("full_name cannot be blank")
        return cleaned


class UserLoginRequest(BaseModel):
    """Request schema for POST /api/v1/auth/login."""

    email: EmailStr = Field(..., max_length=255, description="Registered email address.")
    password: str = Field(..., min_length=1, max_length=128, description="User password.")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class GoogleOAuthRequest(BaseModel):
    """Request schema for POST /api/v1/auth/google."""

    id_token: str = Field(..., min_length=1, description="Google OAuth 2.0 ID token.")


class TokenRefreshRequest(BaseModel):
    """Request schema for POST /api/v1/auth/refresh and /logout."""

    refresh_token: str = Field(..., min_length=1, description="Opaque refresh token.")


class TokenPairResponse(BaseModel):
    """Response schema for login and token refresh endpoints."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    """Decoded JWT access token claims."""

    sub: UUID
    role: UserRole
    exp: int


# ---------------------------------------------------------------------------
# User Profile & Response Schemas
# ---------------------------------------------------------------------------


class UserResponse(BaseModel):
    """Public/authenticated user representation returned by auth & user endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.USER
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    is_active: bool = True
    is_verified: bool = False
    created_at: datetime
    updated_at: Optional[datetime] = None


class UserProfileUpdate(BaseModel):
    """Request schema for PUT /api/v1/users/me."""

    full_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    bio: Optional[str] = Field(default=None, max_length=2000)
    avatar_url: Optional[str] = Field(default=None, max_length=500)

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("full_name cannot be blank")
        return cleaned


class PasswordChangeRequest(BaseModel):
    """Request schema for PUT /api/v1/users/me/password."""

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


# ---------------------------------------------------------------------------
# Super-Admin Governance Schemas
# ---------------------------------------------------------------------------


class UserRoleUpdate(BaseModel):
    """Request schema for PUT /api/v1/admin/users/{user_id}/role."""

    role: UserRole


class UserStatusUpdate(BaseModel):
    """Request schema for PATCH /api/v1/admin/users/{user_id}/status."""

    is_active: bool


class PaginatedUsersResponse(BaseModel):
    """Response schema for GET /api/v1/admin/users."""

    items: list[UserResponse]
    total: int
    page: int
    limit: int

<<<<<<< HEAD

class AdminStatsResponse(BaseModel):
    """Response schema for GET /api/v1/admin/stats."""

    total_users: int
    active_users: int
    suspended_users: int
    verified_users: int
    users_by_role: dict[str, int]
    recent_users: list[UserResponse]

=======
>>>>>>> upstream/main
