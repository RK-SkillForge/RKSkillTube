import logging
from typing import Optional

from app.config import settings
from app.core.database import AsyncSessionLocal
from app.core.security import hash_password, verify_password
from app.models.user import User
from app.repositories.user_repository import UserRepository

logger = logging.getLogger(__name__)


async def ensure_super_admin(
    *,
    email: Optional[str] = None,
    password: Optional[str] = None,
    full_name: Optional[str] = None,
) -> Optional[User]:
    """Idempotently provision or sync the Super Admin account from environment settings."""
    admin_email = (email if email is not None else settings.SUPER_ADMIN_EMAIL).strip().lower()
    admin_password = password if password is not None else settings.SUPER_ADMIN_PASSWORD
    admin_name = (full_name if full_name is not None else settings.SUPER_ADMIN_NAME).strip() or "Super Admin"

    if not admin_email or not admin_password:
        return None

    async with AsyncSessionLocal() as session:
        repo = UserRepository(session)
        existing = await repo.get_by_email(admin_email, active_only=False)

        if existing is None:
            user = User(
                email=admin_email,
                full_name=admin_name,
                hashed_password=hash_password(admin_password),
                role="ADMIN",
                is_active=True,
                is_verified=True,
            )
            session.add(user)
            await session.commit()
            await session.refresh(user)
            logger.info("Provisioned Super Admin account: %s", admin_email)
            return user

        changed = False
        if existing.role != "ADMIN":
            existing.role = "ADMIN"
            changed = True
        if not existing.is_active:
            existing.is_active = True
            changed = True
        if not existing.is_verified:
            existing.is_verified = True
            changed = True
        if existing.hashed_password is None or not verify_password(
            admin_password, existing.hashed_password
        ):
            existing.hashed_password = hash_password(admin_password)
            changed = True

        if changed:
            await session.commit()
            await session.refresh(existing)
            logger.info("Synced Super Admin account from environment: %s", admin_email)

        return existing
