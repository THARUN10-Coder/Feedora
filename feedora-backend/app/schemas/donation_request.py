from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import (
    DonationRequestStatus,
    DonationStatus,
    MongoResponseModel,
    PyObjectId,
    UTCDatetime,
)


class DonationRequestCreate(BaseModel):
    """Internal schema for creating a donation request."""

    donation_id: PyObjectId
    ngo_id: PyObjectId
    request_message: str = Field(default="", max_length=500)


class NgoDonationRequestCreate(BaseModel):
    """Request schema for an NGO submitting a donation request."""

    donation_id: PyObjectId
    request_message: str = Field(default="", max_length=500)

    model_config = ConfigDict(extra="forbid")

    @field_validator("request_message")
    @classmethod
    def clean_message(cls, value: str) -> str:
        return value.strip()


class DonationRequestUpdate(BaseModel):
    """Schema for updating a donation request."""

    request_message: str | None = Field(default=None, max_length=500)
    status: DonationRequestStatus | None = None


class DonationRequestResponse(MongoResponseModel):
    """Public response representation of a donation request."""

    donation_id: PyObjectId
    ngo_id: PyObjectId
    request_message: str
    status: DonationRequestStatus
    requested_at: UTCDatetime
    updated_at: UTCDatetime


class NgoDonationRequestDetailResponse(DonationRequestResponse):
    """NGO-facing request view enriched with safe donation summary fields."""

    food_name: str
    food_category: str
    quantity: float
    quantity_unit: str
    collection_deadline: UTCDatetime
    pickup_address: str
    donation_status: DonationStatus


class DonorDonationRequestDetailResponse(DonationRequestResponse):
    """Donor-facing request view enriched with requesting NGO summary."""

    ngo_name: str
    ngo_organization: str | None = None
    donation_status: DonationStatus
