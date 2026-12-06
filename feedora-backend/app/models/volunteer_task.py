from pydantic import Field

from app.models.base import MongoDocumentModel
from app.schemas.common import PyObjectId, UTCDatetime, VolunteerTaskStatus
from app.utils.datetime_utils import utc_now

VOLUNTEER_TASKS_COLLECTION = "volunteer_tasks"


class VolunteerTaskModel(MongoDocumentModel):
    """MongoDB document model for the `volunteer_tasks` collection."""

    donation_id: PyObjectId
    request_id: PyObjectId
    volunteer_id: PyObjectId
    pickup_address: str = Field(..., min_length=3, max_length=300)
    delivery_address: str = Field(..., min_length=3, max_length=300)
    status: VolunteerTaskStatus = VolunteerTaskStatus.ASSIGNED
    assigned_at: UTCDatetime = Field(default_factory=utc_now)
    collected_at: UTCDatetime | None = None
    delivered_at: UTCDatetime | None = None
