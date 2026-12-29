from fastapi import APIRouter, Depends, status

from app.api.deps import get_auth_service, get_current_active_user
from app.models.user import User
from app.schemas.user import (
    GoogleOAuthRequest,
    TokenPairResponse,
    TokenRefreshRequest,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    payload: UserRegisterRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> User:
    """Register a new student (`USER`) account."""
    return await auth_service.register_user(payload)


@router.post("/login", response_model=TokenPairResponse)
async def login(
    payload: UserLoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Authenticate email/password credentials and return an access + refresh token pair."""
    user = await auth_service.authenticate_user(payload.email, payload.password)
    return await auth_service.create_token_pair(user)


@router.post("/refresh", response_model=TokenPairResponse)
async def refresh_tokens(
    payload: TokenRefreshRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Rotate a refresh token and issue a fresh token pair."""
    return await auth_service.rotate_refresh_token(payload.refresh_token)


@router.post("/google", response_model=TokenPairResponse)
async def google_oauth(
    payload: GoogleOAuthRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Authenticate a Google OAuth 2.0 ID token and issue platform tokens."""
    return await auth_service.authenticate_google(payload.id_token)


@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(
    payload: TokenRefreshRequest,
    _current_user: User = Depends(get_current_active_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> dict[str, str]:
    """Revoke the active refresh token to terminate the user session."""
    await auth_service.logout(payload.refresh_token)
    return {"status": "success", "message": "Logged out successfully"}
