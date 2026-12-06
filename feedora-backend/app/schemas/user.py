from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.common import (
    LocationSchema,
    MongoResponseModel,
    UTCDatetime,
    UserRole,
)


class UserCreate(BaseModel):
    """Schema for creating a new user (accepts raw password for hashing)."""

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: str = Field(..., min_length=7, max_length=20)
    role: UserRole
    address: str | None = Field(default=None, min_length=3, max_length=300)
    location: LocationSchema | None = None
    organization_name: str | None = Field(default=None, max_length=150)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Password must not be empty or whitespace")
        return value


class UserUpdate(BaseModel):
    """Schema for administrative user updates."""

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=7, max_length=20)
    address: str | None = Field(default=None, min_length=3, max_length=300)
    location: LocationSchema | None = None
    organization_name: str | None = Field(default=None, max_length=150)
    is_active: bool | None = None


class UserProfileUpdate(BaseModel):
    """Schema for self-service profile updates (forbids role or status changes)."""

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=7, max_length=20)
    address: str | None = Field(default=None, min_length=3, max_length=300)
    location: LocationSchema | None = None
    organization_name: str | None = Field(default=None, max_length=150)

    model_config = ConfigDict(extra="forbid")


class UserResponse(MongoResponseModel):
    """Public user representation (never exposes hashed_password)."""

    full_name: str
    email: EmailStr
    phone: str
    role: UserRole
    address: str | None = None
    location: LocationSchema | None = None
    organization_name: str | None = None
    is_active: bool
    created_at: UTCDatetime
