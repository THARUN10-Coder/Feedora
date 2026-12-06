from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING, ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase

from app.models.donation import DONATIONS_COLLECTION, DonationModel
from app.models.donation_request import DONATION_REQUESTS_COLLECTION
from app.schemas.common import DonationRequestStatus, DonationStatus
from app.schemas.donation import (
    DonationResponse,
    DonorDonationCreate,
    DonorDonationUpdate,
)
from app.utils.datetime_utils import utc_now
from app.utils.food_safety import (
    active_deadline_filter,
    ensure_deadline_not_passed,
    validate_donation_timeline,
)

EDITABLE_DONATION_STATUSES = {
    DonationStatus.AVAILABLE.value,
    DonationStatus.REQUESTED.value,
}


def _parse_object_id(donation_id: str) -> ObjectId:
    if not ObjectId.is_valid(donation_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid donation ID format.",
        )
    return ObjectId(donation_id)


async def get_owned_donation_doc(
    donation_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> dict:
    object_id = _parse_object_id(donation_id)
    doc = await database[DONATIONS_COLLECTION].find_one({"_id": object_id})
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )
    if str(doc.get("donor_id")) != str(donor_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this donation.",
        )
    return doc


def _ensure_eligible_for_modification(doc: dict, action: str) -> None:
    current_status = doc.get("status")
    if current_status not in EDITABLE_DONATION_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Donations with status '{current_status}' cannot be {action}.",
        )
    ensure_deadline_not_passed(doc["collection_deadline"], action=f"be {action}")


async def create_donor_donation(
    donor_id: ObjectId,
    payload: DonorDonationCreate,
    database: AsyncDatabase,
) -> DonationResponse:
    """Create a new surplus food donation owned by the authenticated donor."""
    now = utc_now()
    donation = DonationModel(
        donor_id=donor_id,
        food_name=payload.food_name,
        food_category=payload.food_category,
        description=payload.description,
        quantity=payload.quantity,
        quantity_unit=payload.quantity_unit,
        preparation_time=payload.preparation_time,
        packing_time=payload.packing_time,
        collection_deadline=payload.collection_deadline,
        pickup_address=payload.pickup_address,
        location=payload.location,
        image_url=payload.image_url,
        safety_confirmed=payload.safety_confirmed,
        safety_confirmed_at=now,
        status=DonationStatus.AVAILABLE,
        created_at=now,
        updated_at=now,
    )
    document = donation.to_mongo()
    result = await database[DONATIONS_COLLECTION].insert_one(document)
    document["_id"] = result.inserted_id
    return DonationResponse.model_validate(document)


async def list_donor_donations(
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> list[DonationResponse]:
    """Return all donations created by the authenticated donor, newest first."""
    cursor = database[DONATIONS_COLLECTION].find({"donor_id": donor_id}).sort(
        "created_at", DESCENDING
    )
    documents = await cursor.to_list(length=None)
    return [DonationResponse.model_validate(doc) for doc in documents]


async def get_donor_donation(
    donation_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> DonationResponse:
    """Return a single donation owned by the authenticated donor."""
    doc = await get_owned_donation_doc(donation_id, donor_id, database)
    return DonationResponse.model_validate(doc)


async def update_donor_donation(
    donation_id: str,
    donor_id: ObjectId,
    payload: DonorDonationUpdate,
    database: AsyncDatabase,
) -> DonationResponse:
    """Update an eligible donation owned by the authenticated donor."""
    existing = await get_owned_donation_doc(donation_id, donor_id, database)
    _ensure_eligible_for_modification(existing, "edited")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        return DonationResponse.model_validate(existing)

    try:
        validate_donation_timeline(
            updates.get("preparation_time", existing["preparation_time"]),
            updates.get("packing_time", existing["packing_time"]),
            updates.get("collection_deadline", existing["collection_deadline"]),
            require_future_deadline=True,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    now = utc_now()
    updates["updated_at"] = now
    updated_doc = await database[DONATIONS_COLLECTION].find_one_and_update(
        {
            "_id": existing["_id"],
            "donor_id": donor_id,
            "status": {"$in": list(EDITABLE_DONATION_STATUSES)},
            "collection_deadline": active_deadline_filter(now=now),
        },
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if updated_doc is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Donation is no longer eligible to be edited.",
        )
    return DonationResponse.model_validate(updated_doc)


async def cancel_donor_donation(
    donation_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> DonationResponse:
    """Cancel an eligible donation owned by the authenticated donor."""
    existing = await get_owned_donation_doc(donation_id, donor_id, database)
    _ensure_eligible_for_modification(existing, "cancelled")

    now = utc_now()
    updates = {
        "status": DonationStatus.CANCELLED.value,
        "updated_at": now,
    }
    updated_doc = await database[DONATIONS_COLLECTION].find_one_and_update(
        {
            "_id": existing["_id"],
            "donor_id": donor_id,
            "status": {"$in": list(EDITABLE_DONATION_STATUSES)},
            "collection_deadline": active_deadline_filter(now=now),
        },
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if updated_doc is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Donation is no longer eligible to be cancelled.",
        )
    await database[DONATION_REQUESTS_COLLECTION].update_many(
        {
            "donation_id": existing["_id"],
            "status": DonationRequestStatus.PENDING.value,
        },
        {
            "$set": {
                "status": DonationRequestStatus.CANCELLED.value,
                "updated_at": now,
            }
        },
    )
    return DonationResponse.model_validate(updated_doc)
