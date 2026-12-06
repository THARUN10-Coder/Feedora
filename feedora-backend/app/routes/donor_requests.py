from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_donor
from app.schemas.donation_request import DonorDonationRequestDetailResponse
from app.schemas.user import UserResponse
from app.services.donation_request_service import (
    approve_donation_request,
    list_donor_donation_requests,
    reject_donation_request,
)

router = APIRouter(prefix="/donor", tags=["Donor Requests"])


@router.get(
    "/donations/{donation_id}/requests",
    response_model=list[DonorDonationRequestDetailResponse],
    status_code=status.HTTP_200_OK,
)
async def get_requests_for_donation(
    donation_id: str,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> list[DonorDonationRequestDetailResponse]:
    """View all requests received for a donation owned by the logged-in donor."""
    return await list_donor_donation_requests(
        donation_id, current_user.id, database
    )


@router.patch(
    "/requests/{request_id}/approve",
    response_model=DonorDonationRequestDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def approve_request(
    request_id: str,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonorDonationRequestDetailResponse:
    """Approve a pending request for a donation owned by the logged-in donor."""
    return await approve_donation_request(request_id, current_user.id, database)


@router.patch(
    "/requests/{request_id}/reject",
    response_model=DonorDonationRequestDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def reject_request(
    request_id: str,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonorDonationRequestDetailResponse:
    """Reject a pending request for a donation owned by the logged-in donor."""
    return await reject_donation_request(request_id, current_user.id, database)
