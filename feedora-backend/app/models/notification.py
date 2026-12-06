from pydantic import Field

from app.models.base import MongoDocumentModel
from app.schemas.common import PyObjectId, UTCDatetime
from app.utils.datetime_utils import utc_now

NOTIFICATIONS_COLLECTION = "notifications"


class NotificationModel(MongoDocumentModel):
    """MongoDB document model for the `notifications` collection."""

    user_id: PyObjectId
    title: str = Field(..., min_length=1, max_length=150)
    message: str = Field(..., min_length=1, max_length=1000)
    is_read: bool = False
    created_at: UTCDatetime = Field(default_factory=utc_now)
