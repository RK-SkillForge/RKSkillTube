<<<<<<< HEAD
from fastapi import APIRouter, Body, Depends, Request, Response, status

from app.api.deps import get_auth_service, get_current_active_user
from app.config import settings
from app.core.exceptions import CredentialsException
=======
from fastapi import APIRouter, Depends, status

from app.api.deps import get_auth_service, get_current_active_user
>>>>>>> upstream/main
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


<<<<<<< HEAD
def _set_auth_cookies(response: Response, tokens: TokenPairResponse) -> None:
    """Attach access and refresh tokens as HttpOnly cookies."""
    response.set_cookie(
        key=settings.ACCESS_COOKIE_NAME,
        value=tokens.access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=tokens.refresh_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path=f"{settings.API_V1_STR}/auth",
    )


def _clear_auth_cookies(response: Response) -> None:
    """Clear access and refresh auth cookies."""
    response.delete_cookie(
        key=settings.ACCESS_COOKIE_NAME,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
    )
    response.delete_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        path=f"{settings.API_V1_STR}/auth",
    )


=======
>>>>>>> upstream/main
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
<<<<<<< HEAD
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Authenticate email/password credentials and set HttpOnly auth cookies."""
    user = await auth_service.authenticate_user(payload.email, payload.password)
    tokens = await auth_service.create_token_pair(user)
    _set_auth_cookies(response, tokens)
    return tokens
=======
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Authenticate email/password credentials and return an access + refresh token pair."""
    user = await auth_service.authenticate_user(payload.email, payload.password)
    return await auth_service.create_token_pair(user)
>>>>>>> upstream/main


@router.post("/refresh", response_model=TokenPairResponse)
async def refresh_tokens(
<<<<<<< HEAD
    request: Request,
    response: Response,
    payload: TokenRefreshRequest | None = Body(default=None),
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Rotate a refresh token from cookie or body and issue fresh auth cookies."""
    refresh_token = (
        payload.refresh_token
        if payload is not None
        else request.cookies.get(settings.REFRESH_COOKIE_NAME)
    )
    if not refresh_token:
        raise CredentialsException("Refresh token missing")

    tokens = await auth_service.rotate_refresh_token(refresh_token)
    _set_auth_cookies(response, tokens)
    return tokens
=======
    payload: TokenRefreshRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Rotate a refresh token and issue a fresh token pair."""
    return await auth_service.rotate_refresh_token(payload.refresh_token)
>>>>>>> upstream/main


@router.post("/google", response_model=TokenPairResponse)
async def google_oauth(
    payload: GoogleOAuthRequest,
<<<<<<< HEAD
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Authenticate a Google OAuth 2.0 ID token and set HttpOnly auth cookies."""
    tokens = await auth_service.authenticate_google(payload.id_token)
    _set_auth_cookies(response, tokens)
    return tokens
=======
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenPairResponse:
    """Authenticate a Google OAuth 2.0 ID token and issue platform tokens."""
    return await auth_service.authenticate_google(payload.id_token)
>>>>>>> upstream/main


@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(
<<<<<<< HEAD
    request: Request,
    response: Response,
    payload: TokenRefreshRequest | None = Body(default=None),
    _current_user: User = Depends(get_current_active_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> dict[str, str]:
    """Revoke the active refresh token and clear HttpOnly auth cookies."""
    refresh_token = (
        payload.refresh_token
        if payload is not None
        else request.cookies.get(settings.REFRESH_COOKIE_NAME)
    )
    if refresh_token:
        await auth_service.logout(refresh_token)
    _clear_auth_cookies(response)
=======
    payload: TokenRefreshRequest,
    _current_user: User = Depends(get_current_active_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> dict[str, str]:
    """Revoke the active refresh token to terminate the user session."""
    await auth_service.logout(payload.refresh_token)
>>>>>>> upstream/main
    return {"status": "success", "message": "Logged out successfully"}
