from datetime import datetime
from enum import Enum
from typing import Annotated, Any

from bson import ObjectId
from pydantic import AfterValidator, BaseModel, ConfigDict, Field
from pydantic_core import core_schema

from app.utils.datetime_utils import ensure_utc


class PyObjectId(ObjectId):
    """Pydantic-compatible MongoDB ObjectId validator and JSON serializer."""

    @classmethod
    def __get_pydantic_core_schema__(
        cls, _source_type: Any, _handler: Any
    ) -> core_schema.CoreSchema:
        def validate(value: Any) -> ObjectId:
            if isinstance(value, ObjectId):
                return value
            if isinstance(value, str) and ObjectId.is_valid(value):
                return ObjectId(value)
            raise ValueError("Invalid MongoDB ObjectId")

        return core_schema.no_info_plain_validator_function(
            validate,
            serialization=core_schema.plain_serializer_function_ser_schema(
                lambda v: str(v),
                when_used="json",
            ),
        )

    @classmethod
    def __get_pydantic_json_schema__(
        cls, _core_schema: core_schema.CoreSchema, _handler: Any
    ) -> dict[str, Any]:
        return {
            "type": "string",
            "pattern": "^[0-9a-fA-F]{24}$",
            "examples": ["65f1a2b3c4d5e6f7a8b9c0d1"],
        }


UTCDatetime = Annotated[datetime, AfterValidator(ensure_utc)]


class UserRole(str, Enum):
    DONOR = "donor"
    NGO = "ngo"
    VOLUNTEER = "volunteer"
    ADMIN = "admin"


class DonationStatus(str, Enum):
    AVAILABLE = "available"
    REQUESTED = "requested"
    APPROVED = "approved"
    COLLECTED = "collected"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"


class DonationRequestStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class VolunteerTaskStatus(str, Enum):
    ASSIGNED = "assigned"
    COLLECTED = "collected"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"


class LocationSchema(BaseModel):
    """Geographic coordinates."""

    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class MongoResponseModel(BaseModel):
    """Base schema for API responses backed by MongoDB documents."""

    id: PyObjectId = Field(validation_alias="_id")

    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True,
    )
