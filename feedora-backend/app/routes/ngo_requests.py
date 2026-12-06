from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_ngo
from app.schemas.donation_request import (
    DonationRequestResponse,
    NgoDonationRequestCreate,
    NgoDonationRequestDetailResponse,
)
from app.schemas.user import UserResponse
from app.services.donation_request_service import (
    list_ngo_requests,
    submit_ngo_request,
)

router = APIRouter(prefix="/ngo/requests", tags=["NGO Requests"])


@router.post(
    "",
    response_model=DonationRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_request(
    payload: NgoDonationRequestCreate,
    current_user: UserResponse = Depends(require_ngo),
    database: AsyncDatabase = Depends(get_db),
) -> DonationRequestResponse:
    """Submit a request for an available food donation."""
    return await submit_ngo_request(current_user.id, payload, database)


@router.get(
    "",
    response_model=list[NgoDonationRequestDetailResponse],
    status_code=status.HTTP_200_OK,
)
async def get_my_requests(
    current_user: UserResponse = Depends(require_ngo),
    database: AsyncDatabase = Depends(get_db),
) -> list[NgoDonationRequestDetailResponse]:
    """List all donation requests submitted by the authenticated NGO."""
    return await list_ngo_requests(current_user.id, database)
