from pydantic import Field

from app.models.base import MongoDocumentModel
from app.schemas.common import (
    DonationStatus,
    LocationSchema,
    PyObjectId,
    UTCDatetime,
)
from app.utils.datetime_utils import utc_now

DONATIONS_COLLECTION = "donations"


class DonationModel(MongoDocumentModel):
    """MongoDB document model for the `donations` collection."""

    donor_id: PyObjectId
    food_name: str = Field(..., min_length=2, max_length=150)
    food_category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=1, max_length=1000)
    quantity: float = Field(..., gt=0)
    quantity_unit: str = Field(..., min_length=1, max_length=40)
    preparation_time: UTCDatetime
    packing_time: UTCDatetime
    collection_deadline: UTCDatetime
    pickup_address: str = Field(..., min_length=3, max_length=300)
    location: LocationSchema | None = None
    image_url: str | None = None
    safety_confirmed: bool = True
    safety_confirmed_at: UTCDatetime | None = None
    status: DonationStatus = DonationStatus.AVAILABLE
    created_at: UTCDatetime = Field(default_factory=utc_now)
    updated_at: UTCDatetime = Field(default_factory=utc_now)
