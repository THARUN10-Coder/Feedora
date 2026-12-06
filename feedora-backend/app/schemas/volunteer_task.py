from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import (
    DonationStatus,
    MongoResponseModel,
    PyObjectId,
    UTCDatetime,
    VolunteerTaskStatus,
)


class VolunteerTaskCreate(BaseModel):
    """Internal schema for creating a pickup/delivery task."""

    donation_id: PyObjectId
    request_id: PyObjectId
    volunteer_id: PyObjectId
    pickup_address: str = Field(..., min_length=3, max_length=300)
    delivery_address: str = Field(..., min_length=3, max_length=300)


class AdminAssignVolunteerRequest(BaseModel):
    """Admin request payload to assign a volunteer to an approved request."""

    request_id: PyObjectId
    volunteer_id: PyObjectId
    delivery_address: str | None = Field(default=None, min_length=3, max_length=300)

    model_config = ConfigDict(extra="forbid")

    @field_validator("delivery_address")
    @classmethod
    def clean_delivery_address(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("delivery_address must be at least 3 characters")
        return cleaned


class VolunteerTaskUpdate(BaseModel):
    """Schema for updating volunteer task assignment or delivery progress."""

    volunteer_id: PyObjectId | None = None
    pickup_address: str | None = Field(default=None, min_length=3, max_length=300)
    delivery_address: str | None = Field(default=None, min_length=3, max_length=300)
    status: VolunteerTaskStatus | None = None
    collected_at: UTCDatetime | None = None
    delivered_at: UTCDatetime | None = None


class VolunteerTaskResponse(MongoResponseModel):
    """Public response representation of a volunteer delivery task."""

    donation_id: PyObjectId
    request_id: PyObjectId
    volunteer_id: PyObjectId
    pickup_address: str
    delivery_address: str
    status: VolunteerTaskStatus
    assigned_at: UTCDatetime
    collected_at: UTCDatetime | None = None
    delivered_at: UTCDatetime | None = None


class VolunteerTaskDetailResponse(VolunteerTaskResponse):
    """Enriched task view with food, deadline, and NGO summary details."""

    food_name: str
    food_category: str
    quantity: float
    quantity_unit: str
    preparation_time: UTCDatetime | None = None
    packing_time: UTCDatetime | None = None
    collection_deadline: UTCDatetime
    donation_status: DonationStatus
    ngo_name: str
    ngo_organization: str | None = None
    volunteer_name: str | None = None
