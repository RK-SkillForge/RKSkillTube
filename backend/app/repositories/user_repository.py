from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import RefreshToken, User


class UserRepository:
    """Data-access layer for User and RefreshToken persistence (SQLAlchemy 2.0 Async)."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # -----------------------------------------------------------------------
    # User Lookup & Creation (Sign-Up / Login)
    # -----------------------------------------------------------------------

    async def get_by_email(
        self,
        email: str,
        *,
        active_only: bool = True,
    ) -> Optional[User]:
        """Fetch a user by normalized lowercase email."""
        stmt = select(User).where(User.email == email.strip().lower())
        if active_only:
            stmt = stmt.where(User.is_active.is_(True))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_id(
        self,
        user_id: UUID,
        *,
        active_only: bool = True,
    ) -> Optional[User]:
        """Fetch a user by UUID primary key."""
        stmt = select(User).where(User.id == user_id)
        if active_only:
            stmt = stmt.where(User.is_active.is_(True))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create_user(
        self,
        *,
        email: str,
        full_name: str,
        hashed_password: Optional[str] = None,
        role: str = "USER",
        is_verified: bool = False,
        avatar_url: Optional[str] = None,
    ) -> User:
        """Persist a new user record (email/password sign-up or OAuth provisioning)."""
        user = User(
            email=email.strip().lower(),
            full_name=full_name.strip(),
            hashed_password=hashed_password,
            role=role,
            is_verified=is_verified,
            avatar_url=avatar_url,
        )
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    # -----------------------------------------------------------------------
    # Refresh Token Lifecycle (Login / Rotation / Logout / Replay Detection)
    # -----------------------------------------------------------------------

    async def store_refresh_token(
        self,
        *,
        token_hash: str,
        user_id: UUID,
        expires_at: datetime,
    ) -> RefreshToken:
        """Store a SHA-256 hashed refresh token for a user session."""
        token = RefreshToken(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self.db.add(token)
        await self.db.commit()
        await self.db.refresh(token)
        return token

    async def find_refresh_token(self, token_hash: str) -> Optional[RefreshToken]:
        """Look up a refresh token record by its SHA-256 hash."""
        stmt = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def revoke_token(self, token_hash: str) -> None:
        """Mark a single refresh token as revoked (rotation or logout)."""
        stmt = (
            update(RefreshToken)
            .where(RefreshToken.token_hash == token_hash)
            .values(revoked=True)
        )
        await self.db.execute(stmt)
        await self.db.commit()

    async def revoke_all_user_tokens(self, user_id: UUID) -> None:
        """Revoke all active refresh tokens for a user (replay breach or suspension)."""
        stmt = (
            update(RefreshToken)
            .where(
                RefreshToken.user_id == user_id,
                RefreshToken.revoked.is_(False),
            )
            .values(revoked=True)
        )
        await self.db.execute(stmt)
        await self.db.commit()

    # -----------------------------------------------------------------------
    # Profile & Password Updates
    # -----------------------------------------------------------------------

    async def update_profile(
        self,
        user: User,
        *,
        full_name: Optional[str] = None,
        bio: Optional[str] = None,
        avatar_url: Optional[str] = None,
    ) -> User:
        """Update editable profile fields on an existing user."""
        if full_name is not None:
            user.full_name = full_name.strip()
        if bio is not None:
            user.bio = bio
        if avatar_url is not None:
            user.avatar_url = avatar_url
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update_password(self, user: User, hashed_password: str) -> User:
        """Replace a user's stored bcrypt password hash."""
        user.hashed_password = hashed_password
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def mark_verified_from_oauth(
        self,
        user: User,
        *,
        avatar_url: Optional[str] = None,
    ) -> User:
        """Mark an existing user as verified after OAuth login and backfill avatar if empty."""
        changed = False
        if not user.is_verified:
            user.is_verified = True
            changed = True
        if user.avatar_url is None and avatar_url:
            user.avatar_url = avatar_url
            changed = True
        if changed:
            await self.db.commit()
            await self.db.refresh(user)
        return user

    # -----------------------------------------------------------------------
    # Super-Admin Governance
    # -----------------------------------------------------------------------

    async def update_user_role(self, user_id: UUID, role: str) -> Optional[User]:
        """Update a user's RBAC role (`USER`, `CREATOR`, `ADMIN`)."""
        user = await self.get_by_id(user_id, active_only=False)
        if user is None:
            return None
        user.role = role
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update_user_status(self, user_id: UUID, is_active: bool) -> Optional[User]:
        """Activate or soft-deactivate a user account; revokes tokens on deactivation."""
        user = await self.get_by_id(user_id, active_only=False)
        if user is None:
            return None
        user.is_active = is_active
        await self.db.commit()
        await self.db.refresh(user)
        if not is_active:
            await self.revoke_all_user_tokens(user_id)
        return user

    async def list_users_paginated(
        self,
        *,
        skip: int = 0,
        limit: int = 20,
        role_filter: Optional[str] = None,
        is_active: Optional[bool] = None,
        search: Optional[str] = None,
    ) -> tuple[list[User], int]:
        """Return a paginated list of users and total count with optional filters."""
        filters = []
        if role_filter is not None:
            filters.append(User.role == role_filter)
        if is_active is not None:
            filters.append(User.is_active.is_(is_active))
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    User.email.ilike(pattern),
                    User.full_name.ilike(pattern),
                )
            )

        count_stmt = select(func.count(User.id)).where(*filters)
        total_result = await self.db.execute(count_stmt)
        total = int(total_result.scalar_one())

        items_stmt = (
            select(User)
            .where(*filters)
            .order_by(User.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        items_result = await self.db.execute(items_stmt)
        return list(items_result.scalars().all()), total

    async def get_admin_stats(self, *, recent_limit: int = 5) -> dict:
        """Return aggregate platform user counts and recent signups for the admin dashboard."""
        total = int((await self.db.execute(select(func.count(User.id)))).scalar_one())
        active = int(
            (
                await self.db.execute(
                    select(func.count(User.id)).where(User.is_active.is_(True))
                )
            ).scalar_one()
        )
        verified = int(
            (
                await self.db.execute(
                    select(func.count(User.id)).where(User.is_verified.is_(True))
                )
            ).scalar_one()
        )

        role_rows = (
            await self.db.execute(
                select(User.role, func.count(User.id)).group_by(User.role)
            )
        ).all()
        users_by_role = {"USER": 0, "CREATOR": 0, "ADMIN": 0}
        for role_name, count in role_rows:
            users_by_role[str(role_name)] = int(count)

        recent_stmt = select(User).order_by(User.created_at.desc()).limit(recent_limit)
        recent_users = list((await self.db.execute(recent_stmt)).scalars().all())

        return {
            "total_users": total,
            "active_users": active,
            "suspended_users": max(0, total - active),
            "verified_users": verified,
            "users_by_role": users_by_role,
            "recent_users": recent_users,
        }
