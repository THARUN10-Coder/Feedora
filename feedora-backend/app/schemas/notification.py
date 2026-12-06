from pydantic import BaseModel, Field

from app.schemas.common import MongoResponseModel, PyObjectId, UTCDatetime


class NotificationCreate(BaseModel):
    """Schema for creating a user notification."""

    user_id: PyObjectId
    title: str = Field(..., min_length=1, max_length=150)
    message: str = Field(..., min_length=1, max_length=1000)


class NotificationUpdate(BaseModel):
    """Schema for updating notification read state or content."""

    title: str | None = Field(default=None, min_length=1, max_length=150)
    message: str | None = Field(default=None, min_length=1, max_length=1000)
    is_read: bool | None = None


class NotificationResponse(MongoResponseModel):
    """Public response representation of a notification."""

    user_id: PyObjectId
    title: str
    message: str
    is_read: bool
    created_at: UTCDatetime
