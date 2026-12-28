from typing import Any, Generic, TypeVar

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.base import Base

ModelType = TypeVar("ModelType", bound=Base)


class BaseRepository(Generic[ModelType]):
    """Generic async CRUD repository for SQLAlchemy ORM models."""

    def __init__(self, model: type[ModelType], db: AsyncSession) -> None:
        self.model = model
        self.db = db

    async def create(self, obj_in: dict[str, Any]) -> ModelType:
        """Insert a new record into the database and return it."""
        db_obj = self.model(**obj_in)
        self.db.add(db_obj)
        await self.db.commit()
        await self.db.refresh(db_obj)
        return db_obj

    async def get_by_id(self, record_id: Any) -> ModelType | None:
        """Fetch a single record by its primary key, or None if not found."""
        return await self.db.get(self.model, record_id)

    async def get_all(self, *, skip: int = 0, limit: int = 100) -> list[ModelType]:
        """Fetch a paginated list of records."""
        stmt = select(self.model).offset(skip).limit(limit)
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def update(self, record_id: Any, obj_in: dict[str, Any]) -> ModelType | None:
        """Update an existing record by primary key, or return None if not found."""
        db_obj = await self.get_by_id(record_id)
        if db_obj is None:
            return None

        for field, value in obj_in.items():
            if hasattr(db_obj, field):
                setattr(db_obj, field, value)

        await self.db.commit()
        await self.db.refresh(db_obj)
        return db_obj

    async def delete(self, record_id: Any) -> bool:
        """Delete a record by primary key. Returns True if deleted, False if not found."""
        db_obj = await self.get_by_id(record_id)
        if db_obj is None:
            return False

        await self.db.delete(db_obj)
        await self.db.commit()
        return True
