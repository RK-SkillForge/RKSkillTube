from fastapi import APIRouter, Depends, status

from app.api.deps import get_auth_service, get_current_active_user
from app.models.user import User
from app.schemas.user import PasswordChangeRequest, UserProfileUpdate, UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
async def read_current_user(
    current_user: User = Depends(get_current_active_user),
) -> User:
    """Retrieve the authenticated user's profile and role."""
    return current_user


@router.put("/me", response_model=UserResponse)
async def update_current_user_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_active_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> User:
    """Update display name, bio, or avatar URL for the authenticated user."""
    return await auth_service.update_profile(current_user, payload)


@router.put("/me/password", status_code=status.HTTP_200_OK)
async def change_current_user_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_active_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> dict[str, str]:
    """Change the authenticated user's password after verifying the current password."""
    await auth_service.change_password(current_user, payload)
    return {"status": "success", "message": "Password updated successfully"}
