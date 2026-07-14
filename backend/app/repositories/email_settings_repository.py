from typing import Any, Dict, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.email_settings import EmailSettings
from app.repositories.base_repository import BaseRepository


class EmailSettingsRepository(BaseRepository[EmailSettings]):
    """
    Repository for global EmailSettings singleton.
    Enforces a single email configuration record in the system.
    """

    def __init__(self) -> None:
        super().__init__(EmailSettings)

    async def get_singleton(self, db: AsyncSession) -> Optional[EmailSettings]:
        """
        Returns the single email settings record, or None if not yet configured.
        """
        query = select(self.model).order_by(self.model.id.asc()).limit(1)
        result = await db.execute(query)
        return result.scalar_one_or_none()

    async def create_or_update(
        self, db: AsyncSession, *, obj_in: Dict[str, Any]
    ) -> EmailSettings:
        """
        Upserts the singleton email settings record.
        """
        existing = await self.get_singleton(db)
        if existing:
            return await self.update(db, db_obj=existing, obj_in=obj_in)
        return await self.create(db, obj_in=obj_in)


email_settings_repository = EmailSettingsRepository()
