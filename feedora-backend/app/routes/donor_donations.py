from fastapi import APIRouter, Body, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_donor
from app.schemas.donation import (
    DonationResponse,
    DonorDonationCreate,
    DonorDonationUpdate,
)
from app.schemas.recommendation import (
    DonationRecommendationRequest,
    DonationRecommendationsResponse,
)
from app.schemas.user import UserResponse
from app.services.donation_service import (
    cancel_donor_donation,
    create_donor_donation,
    get_donor_donation,
    list_donor_donations,
    update_donor_donation,
)
from app.services.ml_recommendation_service import get_donation_ngo_recommendations

router = APIRouter(prefix="/donor/donations", tags=["Donor Donations"])


@router.post(
    "",
    response_model=DonationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_donation(
    payload: DonorDonationCreate,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonationResponse:
    """Create a surplus food donation for the authenticated donor."""
    return await create_donor_donation(current_user.id, payload, database)


@router.get(
    "",
    response_model=list[DonationResponse],
    status_code=status.HTTP_200_OK,
)
async def get_my_donations(
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> list[DonationResponse]:
    """List all donations created by the authenticated donor."""
    return await list_donor_donations(current_user.id, database)


@router.get(
    "/{donation_id}",
    response_model=DonationResponse,
    status_code=status.HTTP_200_OK,
)
async def get_donation_detail(
    donation_id: str,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonationResponse:
    """Retrieve a single donation owned by the authenticated donor."""
    return await get_donor_donation(donation_id, current_user.id, database)


@router.patch(
    "/{donation_id}",
    response_model=DonationResponse,
    status_code=status.HTTP_200_OK,
)
async def update_donation(
    donation_id: str,
    payload: DonorDonationUpdate,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonationResponse:
    """Update an eligible donation owned by the authenticated donor."""
    return await update_donor_donation(donation_id, current_user.id, payload, database)


@router.patch(
    "/{donation_id}/cancel",
    response_model=DonationResponse,
    status_code=status.HTTP_200_OK,
)
async def cancel_donation(
    donation_id: str,
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonationResponse:
    """Cancel an eligible donation owned by the authenticated donor."""
    return await cancel_donor_donation(donation_id, current_user.id, database)


@router.post(
    "/{donation_id}/recommendations",
    response_model=DonationRecommendationsResponse,
    status_code=status.HTTP_200_OK,
)
async def recommend_ngos_for_donation(
    donation_id: str,
    payload: DonationRecommendationRequest = Body(
        default_factory=DonationRecommendationRequest
    ),
    current_user: UserResponse = Depends(require_donor),
    database: AsyncDatabase = Depends(get_db),
) -> DonationRecommendationsResponse:
    """Request Smart NGO ML recommendations for a donor-owned eligible donation."""
    return await get_donation_ngo_recommendations(
        donation_id, current_user.id, payload, database
    )
