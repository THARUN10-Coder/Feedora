from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import (
    DonationRequestStatus,
    DonationStatus,
    LocationSchema,
    MongoResponseModel,
    PyObjectId,
    UTCDatetime,
    UserRole,
)
from app.schemas.user import UserResponse


class AdminAuditLogResponse(MongoResponseModel):
    """Public response representation of an administrative audit record."""

    admin_id: PyObjectId
    admin_email: str
    action: str
    target_type: str
    target_id: PyObjectId
    reason: str | None = None
    previous_state: dict[str, Any] | None = None
    new_state: dict[str, Any] | None = None
    created_at: UTCDatetime


class AdminActivityItem(BaseModel):
    """Unified recent platform activity item for the Admin Dashboard."""

    id: str
    activity_type: str
    title: str
    description: str
    status: str | None = None
    timestamp: UTCDatetime


class AdminDashboardResponse(BaseModel):
    """Live platform-wide statistics computed from MongoDB records."""

    total_users: int
    active_users: int
    inactive_users: int
    users_by_role: dict[str, int]
    total_donations: int
    completed_donations: int
    donations_by_status: dict[str, int]
    total_requests: int
    requests_by_status: dict[str, int]
    total_tasks: int
    recent_activity: list[AdminActivityItem]


class PaginatedAdminUsersResponse(BaseModel):
    """Paginated user listing for administrators."""

    items: list[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool
    has_prev: bool


class AdminUserDetailResponse(BaseModel):
    """Detailed user record paired with its admin audit trail."""

    user: UserResponse
    audit_logs: list[AdminAuditLogResponse]


class AdminUserStatusUpdate(BaseModel):
    """Payload to activate or deactivate a user account."""

    is_active: bool
    reason: str | None = Field(default=None, max_length=300)

    model_config = ConfigDict(extra="forbid")

    @field_validator("reason")
    @classmethod
    def clean_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class AdminDonationSummary(MongoResponseModel):
    """Admin-facing donation summary with safe donor metadata."""

    donor_id: PyObjectId
    donor_name: str
    donor_organization: str | None = None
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
    status: DonationStatus
    created_at: UTCDatetime
    updated_at: UTCDatetime


class PaginatedAdminDonationsResponse(BaseModel):
    """Paginated donation listing for administrators."""

    items: list[AdminDonationSummary]
    total: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool
    has_prev: bool


class AdminDonationRequestSummary(MongoResponseModel):
    """Admin-facing donation request with food, donor, and NGO metadata."""

    donation_id: PyObjectId
    ngo_id: PyObjectId
    request_message: str
    status: DonationRequestStatus
    requested_at: UTCDatetime
    updated_at: UTCDatetime
    food_name: str
    food_category: str
    quantity: float
    quantity_unit: str
    collection_deadline: UTCDatetime
    donation_status: DonationStatus
    donor_name: str
    ngo_name: str
    ngo_organization: str | None = None


class AdminDonationDetailResponse(BaseModel):
    """Full donation detail with related requests and audit trail."""

    donation: AdminDonationSummary
    requests: list[AdminDonationRequestSummary]
    audit_logs: list[AdminAuditLogResponse]


class AdminActionReason(BaseModel):
    """Reason payload for administrative donation cancellation."""

    reason: str = Field(..., min_length=3, max_length=300)

    model_config = ConfigDict(extra="forbid")

    @field_validator("reason")
    @classmethod
    def clean_reason(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Reason must be at least 3 characters")
        return cleaned


class PaginatedAdminRequestsResponse(BaseModel):
    """Paginated donation request listing for administrators."""

    items: list[AdminDonationRequestSummary]
    total: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool
    has_prev: bool


class AdminRequestDetailResponse(BaseModel):
    """Full request detail with audit trail and volunteer assignment status."""

    request: AdminDonationRequestSummary
    has_volunteer_task: bool
    volunteer_task_status: str | None = None
    assigned_volunteer_name: str | None = None
    audit_logs: list[AdminAuditLogResponse]


class AdminRequestIntervention(BaseModel):
    """Administrative intervention payload for a donation request."""

    action: Literal["reject", "cancel"]
    reason: str = Field(..., min_length=3, max_length=300)

    model_config = ConfigDict(extra="forbid")

    @field_validator("reason")
    @classmethod
    def clean_reason(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Reason must be at least 3 characters")
        return cleaned
