from typing import Any

from pydantic import Field

from app.models.base import MongoDocumentModel
from app.schemas.common import PyObjectId, UTCDatetime
from app.utils.datetime_utils import utc_now

ADMIN_AUDIT_LOGS_COLLECTION = "admin_audit_logs"


class AdminAuditLogModel(MongoDocumentModel):
    """MongoDB document model preserving an audit trail of admin actions."""

    admin_id: PyObjectId
    admin_email: str
    action: str = Field(..., min_length=2, max_length=80)
    target_type: str = Field(..., min_length=2, max_length=50)
    target_id: PyObjectId
    reason: str | None = Field(default=None, max_length=300)
    previous_state: dict[str, Any] | None = None
    new_state: dict[str, Any] | None = None
    created_at: UTCDatetime = Field(default_factory=utc_now)
