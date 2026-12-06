from fastapi import APIRouter, Depends, Query, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_admin
from app.schemas.admin import (
    AdminActionReason,
    AdminDashboardResponse,
    AdminDonationDetailResponse,
    AdminDonationRequestSummary,
    AdminDonationSummary,
    AdminRequestDetailResponse,
    AdminRequestIntervention,
    AdminUserDetailResponse,
    AdminUserStatusUpdate,
    PaginatedAdminDonationsResponse,
    PaginatedAdminRequestsResponse,
    PaginatedAdminUsersResponse,
)
from app.schemas.common import (
    DonationRequestStatus,
    DonationStatus,
    UserRole,
)
from app.schemas.user import UserResponse
from app.services.admin_service import (
    cancel_admin_donation,
    get_admin_dashboard,
    get_admin_donation_detail,
    get_admin_request_detail,
    get_admin_user_detail,
    intervene_admin_request,
    list_admin_donations,
    list_admin_requests,
    list_admin_users,
    update_admin_user_status,
)

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get(
    "/dashboard",
    response_model=AdminDashboardResponse,
    status_code=status.HTTP_200_OK,
)
async def read_dashboard(
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> AdminDashboardResponse:
    """Return real-time platform statistics and recent activity."""
    return await get_admin_dashboard(database)


@router.get(
    "/users",
    response_model=PaginatedAdminUsersResponse,
    status_code=status.HTTP_200_OK,
)
async def get_users(
    search: str | None = Query(default=None, min_length=1, max_length=100),
    role: UserRole | None = Query(default=None),
    is_active: bool | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> PaginatedAdminUsersResponse:
    """List users with search, role/active filtering, and pagination."""
    return await list_admin_users(
        database,
        search=search,
        role=role,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/users/{user_id}",
    response_model=AdminUserDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def get_user(
    user_id: str,
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> AdminUserDetailResponse:
    """View user details and administrative audit history."""
    return await get_admin_user_detail(user_id, database)


@router.patch(
    "/users/{user_id}/status",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
)
async def toggle_user_status(
    user_id: str,
    payload: AdminUserStatusUpdate,
    current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> UserResponse:
    """Activate or deactivate a user account."""
    return await update_admin_user_status(user_id, payload, current_user, database)


@router.get(
    "/donations",
    response_model=PaginatedAdminDonationsResponse,
    status_code=status.HTTP_200_OK,
)
async def get_donations(
    search: str | None = Query(default=None, min_length=1, max_length=100),
    status_filter: DonationStatus | None = Query(default=None, alias="status"),
    category: str | None = Query(default=None, min_length=1, max_length=80),
    donor_id: str | None = Query(default=None, min_length=1, max_length=64),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> PaginatedAdminDonationsResponse:
    """List all donations with search, status/category/donor filters, and pagination."""
    return await list_admin_donations(
        database,
        search=search,
        status_filter=status_filter,
        category=category,
        donor_id=donor_id,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/donations/{donation_id}",
    response_model=AdminDonationDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def get_donation(
    donation_id: str,
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> AdminDonationDetailResponse:
    """View donation details, related requests, and audit logs."""
    return await get_admin_donation_detail(donation_id, database)


@router.patch(
    "/donations/{donation_id}/cancel",
    response_model=AdminDonationSummary,
    status_code=status.HTTP_200_OK,
)
async def cancel_donation(
    donation_id: str,
    payload: AdminActionReason,
    current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> AdminDonationSummary:
    """Cancel an eligible donation with an audited reason."""
    return await cancel_admin_donation(donation_id, payload, current_user, database)


@router.get(
    "/requests",
    response_model=PaginatedAdminRequestsResponse,
    status_code=status.HTTP_200_OK,
)
async def get_requests(
    status_filter: DonationRequestStatus | None = Query(
        default=None, alias="status"
    ),
    donation_id: str | None = Query(default=None, min_length=1, max_length=64),
    ngo_id: str | None = Query(default=None, min_length=1, max_length=64),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> PaginatedAdminRequestsResponse:
    """List all donation requests with status filtering and pagination."""
    return await list_admin_requests(
        database,
        status_filter=status_filter,
        donation_id=donation_id,
        ngo_id=ngo_id,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/requests/{request_id}",
    response_model=AdminRequestDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def get_request(
    request_id: str,
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> AdminRequestDetailResponse:
    """View donation request details, volunteer assignment status, and audit trail."""
    return await get_admin_request_detail(request_id, database)


@router.patch(
    "/requests/{request_id}/intervene",
    response_model=AdminDonationRequestSummary,
    status_code=status.HTTP_200_OK,
)
async def intervene_request(
    request_id: str,
    payload: AdminRequestIntervention,
    current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> AdminDonationRequestSummary:
    """Reject or cancel a donation request with an audited reason."""
    return await intervene_admin_request(
        request_id, payload, current_user, database
    )
