import math
import re

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.models.donation import DONATIONS_COLLECTION
from app.schemas.common import DonationStatus
from app.schemas.donation import (
    NgoDonationResponse,
    PaginatedNgoDonationsResponse,
)
from app.utils.datetime_utils import utc_now
from app.utils.food_safety import active_deadline_filter, is_deadline_passed


async def browse_available_donations(
    database: AsyncDatabase,
    *,
    search: str | None = None,
    category: str | None = None,
    quantity_unit: str | None = None,
    min_quantity: float | None = None,
    pickup_area: str | None = None,
    page: int = 1,
    page_size: int = 9,
) -> PaginatedNgoDonationsResponse:
    """List eligible available donations sorted by earliest collection deadline."""
    now = utc_now()
    filter_query: dict = {
        "status": DonationStatus.AVAILABLE.value,
        "collection_deadline": active_deadline_filter(now=now),
    }

    if category and category.strip():
        escaped_cat = re.escape(category.strip())
        filter_query["food_category"] = {
            "$regex": f"^{escaped_cat}$",
            "$options": "i",
        }

    if quantity_unit and quantity_unit.strip():
        escaped_unit = re.escape(quantity_unit.strip())
        filter_query["quantity_unit"] = {
            "$regex": f"^{escaped_unit}$",
            "$options": "i",
        }

    if min_quantity is not None:
        filter_query["quantity"] = {"$gte": min_quantity}

    if pickup_area and pickup_area.strip():
        escaped_area = re.escape(pickup_area.strip())
        filter_query["pickup_address"] = {
            "$regex": escaped_area,
            "$options": "i",
        }

    if search and search.strip():
        escaped_search = re.escape(search.strip())
        filter_query["$or"] = [
            {"food_name": {"$regex": escaped_search, "$options": "i"}},
            {"food_category": {"$regex": escaped_search, "$options": "i"}},
        ]

    collection = database[DONATIONS_COLLECTION]
    total = await collection.count_documents(filter_query)
    total_pages = math.ceil(total / page_size) if total > 0 else 0
    skip = (page - 1) * page_size

    cursor = (
        collection.find(filter_query)
        .sort([("collection_deadline", ASCENDING), ("created_at", DESCENDING)])
        .skip(skip)
        .limit(page_size)
    )
    documents = await cursor.to_list(length=page_size)
    items = [NgoDonationResponse.model_validate(doc) for doc in documents]

    return PaginatedNgoDonationsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        has_next=page < total_pages,
        has_prev=page > 1 and total_pages > 0,
    )


async def get_available_donation_detail(
    donation_id: str,
    database: AsyncDatabase,
) -> NgoDonationResponse:
    """Return a single eligible available donation without exposing donor PII."""
    if not ObjectId.is_valid(donation_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid donation ID format.",
        )

    doc = await database[DONATIONS_COLLECTION].find_one(
        {"_id": ObjectId(donation_id)}
    )
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Available donation not found.",
        )

    if (
        doc.get("status") != DonationStatus.AVAILABLE.value
        or is_deadline_passed(doc["collection_deadline"])
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Available donation not found.",
        )

    return NgoDonationResponse.model_validate(doc)
