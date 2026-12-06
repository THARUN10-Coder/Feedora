from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator

from app.schemas.common import (
    DonationStatus,
    LocationSchema,
    MongoResponseModel,
    PyObjectId,
    UTCDatetime,
)
from app.utils.food_safety import validate_donation_timeline


def _validate_optional_url(value: str | HttpUrl | None) -> str | None:
    if value is None:
        return None
    if isinstance(value, str) and not value.strip():
        return None
    return str(HttpUrl(value))


class DonationCreate(BaseModel):
    """Internal schema for creating a surplus food donation listing."""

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
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return _validate_optional_url(value)

    @model_validator(mode="after")
    def validate_timeline(self) -> "DonationCreate":
        validate_donation_timeline(
            self.preparation_time,
            self.packing_time,
            self.collection_deadline,
            require_future_deadline=False,
        )
        return self


class DonorDonationCreate(BaseModel):
    """Request schema for donor donation creation (donor_id comes from auth)."""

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
    image_url: str | None = Field(default=None, max_length=500)
    safety_confirmed: bool

    model_config = ConfigDict(extra="forbid")

    @field_validator("food_name", "food_category", "description", "quantity_unit", "pickup_address")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return _validate_optional_url(value)

    @field_validator("safety_confirmed")
    @classmethod
    def require_safety_confirmation(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError(
                "Donor confirmation of accurate food details and appropriate handling is required."
            )
        return value

    @model_validator(mode="after")
    def validate_timeline(self) -> "DonorDonationCreate":
        validate_donation_timeline(
            self.preparation_time,
            self.packing_time,
            self.collection_deadline,
            require_future_deadline=True,
        )
        return self


class DonationUpdate(BaseModel):
    """Schema for updating an existing donation listing."""

    food_name: str | None = Field(default=None, min_length=2, max_length=150)
    food_category: str | None = Field(default=None, min_length=2, max_length=80)
    description: str | None = Field(default=None, min_length=1, max_length=1000)
    quantity: float | None = Field(default=None, gt=0)
    quantity_unit: str | None = Field(default=None, min_length=1, max_length=40)
    preparation_time: UTCDatetime | None = None
    packing_time: UTCDatetime | None = None
    collection_deadline: UTCDatetime | None = None
    pickup_address: str | None = Field(default=None, min_length=3, max_length=300)
    location: LocationSchema | None = None
    image_url: str | None = Field(default=None, max_length=500)
    status: DonationStatus | None = None

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return _validate_optional_url(value)

    @model_validator(mode="after")
    def validate_partial_timeline(self) -> "DonationUpdate":
        if (
            self.preparation_time is not None
            and self.packing_time is not None
            and self.packing_time < self.preparation_time
        ):
            raise ValueError("packing_time must not be earlier than preparation_time")
        if (
            self.packing_time is not None
            and self.collection_deadline is not None
            and self.collection_deadline <= self.packing_time
        ):
            raise ValueError("collection_deadline must be later than packing_time")
        return self


class DonorDonationUpdate(BaseModel):
    """Request schema for donor updates to eligible donations."""

    food_name: str | None = Field(default=None, min_length=2, max_length=150)
    food_category: str | None = Field(default=None, min_length=2, max_length=80)
    description: str | None = Field(default=None, min_length=1, max_length=1000)
    quantity: float | None = Field(default=None, gt=0)
    quantity_unit: str | None = Field(default=None, min_length=1, max_length=40)
    preparation_time: UTCDatetime | None = None
    packing_time: UTCDatetime | None = None
    collection_deadline: UTCDatetime | None = None
    pickup_address: str | None = Field(default=None, min_length=3, max_length=300)
    location: LocationSchema | None = None
    image_url: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(extra="forbid")

    @field_validator("food_name", "food_category", "description", "quantity_unit", "pickup_address")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return _validate_optional_url(value)


class DonationResponse(MongoResponseModel):
    """Public response representation of a food donation."""

    donor_id: PyObjectId
    food_name: str
    food_category: str
    description: str
    quantity: float
    quantity_unit: str
    preparation_time: UTCDatetime
    packing_time: UTCDatetime
    collection_deadline: UTCDatetime
    pickup_address: str
    location: LocationSchema | None = None
    image_url: str | None = None
    safety_confirmed: bool = True
    safety_confirmed_at: UTCDatetime | None = None
    status: DonationStatus
    created_at: UTCDatetime
    updated_at: UTCDatetime


class NgoDonationResponse(MongoResponseModel):
    """NGO-facing donation representation (omits donor identity and PII)."""

    food_name: str
    food_category: str
    description: str
    quantity: float
    quantity_unit: str
    preparation_time: UTCDatetime
    packing_time: UTCDatetime
    collection_deadline: UTCDatetime
    pickup_address: str
    location: LocationSchema | None = None
    image_url: str | None = None
    safety_confirmed: bool = True
    safety_confirmed_at: UTCDatetime | None = None
    status: DonationStatus
    created_at: UTCDatetime
    updated_at: UTCDatetime


class PaginatedNgoDonationsResponse(BaseModel):
    """Paginated response for NGO available donation browsing."""

    items: list[NgoDonationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool
    has_prev: bool
