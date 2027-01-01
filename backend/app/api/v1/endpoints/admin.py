from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.api.deps import RoleChecker, get_user_repository
from app.core.exceptions import NotFoundException
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import (
    AdminStatsResponse,
    PaginatedUsersResponse,
    UserResponse,
    UserRole,
    UserRoleUpdate,
    UserStatusUpdate,
)

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(RoleChecker(["ADMIN"]))],
)


@router.get("/stats", response_model=AdminStatsResponse)
async def get_admin_stats(
    user_repo: UserRepository = Depends(get_user_repository),
) -> AdminStatsResponse:
    """Return platform-wide user and RBAC overview metrics (ADMIN only)."""
    stats = await user_repo.get_admin_stats()
    return AdminStatsResponse(
        total_users=stats["total_users"],
        active_users=stats["active_users"],
        suspended_users=stats["suspended_users"],
        verified_users=stats["verified_users"],
        users_by_role=stats["users_by_role"],
        recent_users=[UserResponse.model_validate(u) for u in stats["recent_users"]],
    )


@router.get("/users", response_model=PaginatedUsersResponse)
async def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    user_repo: UserRepository = Depends(get_user_repository),
) -> PaginatedUsersResponse:
    """Return a paginated directory of platform users (ADMIN only)."""
    skip = (page - 1) * limit
    items, total = await user_repo.list_users_paginated(
        skip=skip,
        limit=limit,
        role_filter=role.value if role else None,
        is_active=is_active,
        search=search,
    )
    return PaginatedUsersResponse(
        items=[UserResponse.model_validate(u) for u in items],
        total=total,
        page=page,
        limit=limit,
    )


@router.put("/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id: UUID,
    payload: UserRoleUpdate,
    user_repo: UserRepository = Depends(get_user_repository),
) -> User:
    """Elevate or demote a user's RBAC role (ADMIN only)."""
    updated = await user_repo.update_user_role(user_id, payload.role.value)
    if updated is None:
        raise NotFoundException("User not found")
    return updated


@router.patch("/users/{user_id}/status", response_model=UserResponse)
async def update_user_status(
    user_id: UUID,
    payload: UserStatusUpdate,
    user_repo: UserRepository = Depends(get_user_repository),
) -> User:
    """Activate or suspend a user account (ADMIN only)."""
    updated = await user_repo.update_user_status(user_id, payload.is_active)
    if updated is None:
        raise NotFoundException("User not found")
    return updated
