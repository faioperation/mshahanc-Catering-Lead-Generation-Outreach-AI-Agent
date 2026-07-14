from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit_log import AuditLog
from app.repositories.base_repository import BaseRepository


class AuditLogRepository(BaseRepository[AuditLog]):
    """
    Repository for storing and querying system audit logs.
    """

    def __init__(self) -> None:
        super().__init__(AuditLog)

    async def log_action(
        self,
        db: AsyncSession,
        *,
        action: str,
        user_id: Optional[int] = None,
        entity_id: Optional[str] = None,
    ) -> AuditLog:
        """
        Inserts a new audit log record.
        """
        obj_in = {
            "user_id": user_id,
            "action": action,
            "entity_id": entity_id,
        }
        return await self.create(db, obj_in=obj_in)


audit_log_repository = AuditLogRepository()
