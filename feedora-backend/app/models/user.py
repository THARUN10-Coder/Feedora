from pydantic import ConfigDict, EmailStr, Field

from app.models.base import MongoDocumentModel
from app.schemas.common import LocationSchema, UTCDatetime, UserRole
from app.utils.datetime_utils import utc_now

USERS_COLLECTION = "users"


class UserModel(MongoDocumentModel):
    """MongoDB document model for the `users` collection."""

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    hashed_password: str = Field(..., min_length=20)
    phone: str = Field(..., min_length=7, max_length=20)
    role: UserRole
    address: str | None = Field(default=None, min_length=3, max_length=300)
    location: LocationSchema | None = None
    organization_name: str | None = Field(default=None, max_length=150)
    is_active: bool = True
    created_at: UTCDatetime = Field(default_factory=utc_now)

    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True,
        extra="forbid",
    )
