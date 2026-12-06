from fastapi import APIRouter, Depends, Query, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_ngo
from app.schemas.donation import (
    NgoDonationResponse,
    PaginatedNgoDonationsResponse,
)
from app.schemas.user import UserResponse
from app.services.ngo_donation_service import (
    browse_available_donations,
    get_available_donation_detail,
)

router = APIRouter(prefix="/ngo/donations", tags=["NGO Donations"])


@router.get(
    "",
    response_model=PaginatedNgoDonationsResponse,
    status_code=status.HTTP_200_OK,
)
async def list_available_donations(
    search: str | None = Query(default=None, min_length=1, max_length=100),
    category: str | None = Query(default=None, min_length=1, max_length=80),
    quantity_unit: str | None = Query(default=None, min_length=1, max_length=40),
    min_quantity: float | None = Query(default=None, gt=0),
    pickup_area: str | None = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=9, ge=1, le=50),
    _current_user: UserResponse = Depends(require_ngo),
    database: AsyncDatabase = Depends(get_db),
) -> PaginatedNgoDonationsResponse:
    """Browse eligible available food donations sorted by earliest deadline."""
    return await browse_available_donations(
        database,
        search=search,
        category=category,
        quantity_unit=quantity_unit,
        min_quantity=min_quantity,
        pickup_area=pickup_area,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{donation_id}",
    response_model=NgoDonationResponse,
    status_code=status.HTTP_200_OK,
)
async def get_available_donation(
    donation_id: str,
    _current_user: UserResponse = Depends(require_ngo),
    database: AsyncDatabase = Depends(get_db),
) -> NgoDonationResponse:
    """View details for an eligible available food donation."""
    return await get_available_donation_detail(donation_id, database)
