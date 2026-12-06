from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.models.audit_log import (
    ADMIN_AUDIT_LOGS_COLLECTION,
    AdminAuditLogModel,
)
from app.schemas.admin import AdminAuditLogResponse
from app.utils.datetime_utils import utc_now


async def record_admin_audit(
    database: AsyncDatabase,
    *,
    admin_id: ObjectId,
    admin_email: str,
    action: str,
    target_type: str,
    target_id: ObjectId,
    reason: str | None = None,
    previous_state: dict[str, Any] | None = None,
    new_state: dict[str, Any] | None = None,
) -> None:
    """Persist an immutable administrative audit log entry."""
    entry = AdminAuditLogModel(
        admin_id=admin_id,
        admin_email=admin_email,
        action=action,
        target_type=target_type,
        target_id=target_id,
        reason=reason,
        previous_state=previous_state,
        new_state=new_state,
        created_at=utc_now(),
    )
    await database[ADMIN_AUDIT_LOGS_COLLECTION].insert_one(entry.to_mongo())


async def list_audit_logs_for_target(
    database: AsyncDatabase,
    *,
    target_type: str,
    target_id: ObjectId,
) -> list[AdminAuditLogResponse]:
    """Return audit logs for a specific target ordered newest first."""
    docs = await (
        database[ADMIN_AUDIT_LOGS_COLLECTION]
        .find({"target_type": target_type, "target_id": target_id})
        .sort("created_at", DESCENDING)
        .to_list(length=50)
    )
    return [AdminAuditLogResponse.model_validate(doc) for doc in docs]
