from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING, ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.models.donation import DONATIONS_COLLECTION
from app.models.donation_request import (
    DONATION_REQUESTS_COLLECTION,
    DonationRequestModel,
)
from app.models.user import USERS_COLLECTION
from app.schemas.common import DonationRequestStatus, DonationStatus
from app.schemas.donation_request import (
    DonationRequestResponse,
    DonorDonationRequestDetailResponse,
    NgoDonationRequestCreate,
    NgoDonationRequestDetailResponse,
)
from app.utils.datetime_utils import utc_now
from app.utils.food_safety import (
    active_deadline_filter,
    ensure_deadline_not_passed,
    is_deadline_passed,
)

REQUESTABLE_DONATION_STATUSES = {
    DonationStatus.AVAILABLE.value,
    DonationStatus.REQUESTED.value,
}


def _parse_object_id(raw_id: str, label: str) -> ObjectId:
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} ID format.",
        )
    return ObjectId(raw_id)


async def submit_ngo_request(
    ngo_id: ObjectId,
    payload: NgoDonationRequestCreate,
    database: AsyncDatabase,
) -> DonationRequestResponse:
    """Submit a donation request for an eligible donation without duplicates."""
    now = utc_now()
    donation_oid = payload.donation_id
    donations_col = database[DONATIONS_COLLECTION]
    requests_col = database[DONATION_REQUESTS_COLLECTION]

    donation_doc = await donations_col.find_one({"_id": donation_oid})
    if donation_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )

    if donation_doc.get("status") not in REQUESTABLE_DONATION_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Donations with status '{donation_doc.get('status')}' "
                "cannot be requested."
            ),
        )

    ensure_deadline_not_passed(
        donation_doc["collection_deadline"], action="be requested", now=now
    )

    existing_request = await requests_col.find_one(
        {"donation_id": donation_oid, "ngo_id": ngo_id}
    )
    if existing_request is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already submitted a request for this donation.",
        )

    request_model = DonationRequestModel(
        donation_id=donation_oid,
        ngo_id=ngo_id,
        request_message=payload.request_message,
        status=DonationRequestStatus.PENDING,
        requested_at=now,
        updated_at=now,
    )
    request_doc = request_model.to_mongo()

    try:
        insert_res = await requests_col.insert_one(request_doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already submitted a request for this donation.",
        ) from exc

    request_doc["_id"] = insert_res.inserted_id

    # Transition available -> requested atomically, and guard against concurrent approval/cancellation.
    claimed_or_active = await donations_col.find_one_and_update(
        {
            "_id": donation_oid,
            "status": DonationStatus.AVAILABLE.value,
            "collection_deadline": active_deadline_filter(now=now),
        },
        {
            "$set": {
                "status": DonationStatus.REQUESTED.value,
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if claimed_or_active is None:
        latest_donation = await donations_col.find_one({"_id": donation_oid})
        if (
            latest_donation is None
            or latest_donation.get("status") not in REQUESTABLE_DONATION_STATUSES
            or is_deadline_passed(latest_donation["collection_deadline"], now=now)
        ):
            await requests_col.delete_one({"_id": request_doc["_id"]})
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This donation is no longer accepting NGO requests.",
            )

    return DonationRequestResponse.model_validate(request_doc)


async def list_ngo_requests(
    ngo_id: ObjectId,
    database: AsyncDatabase,
) -> list[NgoDonationRequestDetailResponse]:
    """Return all requests submitted by the logged-in NGO with safe donation info."""
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]

    docs = await (
        requests_col.find({"ngo_id": ngo_id})
        .sort("requested_at", DESCENDING)
        .to_list(length=None)
    )
    if not docs:
        return []

    donation_ids = list({doc["donation_id"] for doc in docs})
    donation_docs = await donations_col.find(
        {"_id": {"$in": donation_ids}}
    ).to_list(length=None)
    donations_by_id = {d["_id"]: d for d in donation_docs}

    results: list[NgoDonationRequestDetailResponse] = []
    for req_doc in docs:
        don = donations_by_id.get(req_doc["donation_id"])
        if don is None:
            continue
        results.append(
            NgoDonationRequestDetailResponse.model_validate(
                {
                    **req_doc,
                    "food_name": don["food_name"],
                    "food_category": don["food_category"],
                    "quantity": don["quantity"],
                    "quantity_unit": don["quantity_unit"],
                    "collection_deadline": don["collection_deadline"],
                    "pickup_address": don["pickup_address"],
                    "donation_status": don["status"],
                }
            )
        )
    return results


async def list_donor_donation_requests(
    donation_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> list[DonorDonationRequestDetailResponse]:
    """Return all requests received for a donation owned by the logged-in donor."""
    donation_oid = _parse_object_id(donation_id, "donation")
    donations_col = database[DONATIONS_COLLECTION]
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    users_col = database[USERS_COLLECTION]

    donation_doc = await donations_col.find_one({"_id": donation_oid})
    if donation_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )
    if str(donation_doc.get("donor_id")) != str(donor_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view requests for this donation.",
        )

    req_docs = await (
        requests_col.find({"donation_id": donation_oid})
        .sort("requested_at", DESCENDING)
        .to_list(length=None)
    )
    if not req_docs:
        return []

    ngo_ids = list({doc["ngo_id"] for doc in req_docs})
    ngo_docs = await users_col.find({"_id": {"$in": ngo_ids}}).to_list(
        length=None
    )
    ngos_by_id = {u["_id"]: u for u in ngo_docs}

    results: list[DonorDonationRequestDetailResponse] = []
    for req_doc in req_docs:
        ngo = ngos_by_id.get(req_doc["ngo_id"], {})
        results.append(
            DonorDonationRequestDetailResponse.model_validate(
                {
                    **req_doc,
                    "ngo_name": ngo.get("full_name", "Partner NGO"),
                    "ngo_organization": ngo.get("organization_name"),
                    "donation_status": donation_doc["status"],
                }
            )
        )
    return results


async def _load_owned_request_and_donation(
    request_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> tuple[dict, dict, dict]:
    request_oid = _parse_object_id(request_id, "request")
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]
    users_col = database[USERS_COLLECTION]

    req_doc = await requests_col.find_one({"_id": request_oid})
    if req_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation request not found.",
        )

    donation_doc = await donations_col.find_one({"_id": req_doc["donation_id"]})
    if donation_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated donation not found.",
        )

    if str(donation_doc.get("donor_id")) != str(donor_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to manage requests for this donation.",
        )

    ngo_doc = await users_col.find_one({"_id": req_doc["ngo_id"]}) or {}
    return req_doc, donation_doc, ngo_doc


async def approve_donation_request(
    request_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> DonorDonationRequestDetailResponse:
    """Atomically approve one pending request and transition the donation to approved."""
    now = utc_now()
    req_doc, donation_doc, ngo_doc = await _load_owned_request_and_donation(
        request_id, donor_id, database
    )

    if req_doc.get("status") != DonationRequestStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Requests with status '{req_doc.get('status')}' cannot be approved."
            ),
        )

    ensure_deadline_not_passed(
        donation_doc["collection_deadline"], action="be approved", now=now
    )

    donations_col = database[DONATIONS_COLLECTION]
    requests_col = database[DONATION_REQUESTS_COLLECTION]

    # Atomically claim the donation so two concurrent approvals cannot both win.
    claimed_donation = await donations_col.find_one_and_update(
        {
            "_id": donation_doc["_id"],
            "donor_id": donor_id,
            "status": {"$in": list(REQUESTABLE_DONATION_STATUSES)},
            "collection_deadline": active_deadline_filter(now=now),
        },
        {
            "$set": {
                "status": DonationStatus.APPROVED.value,
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if claimed_donation is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This donation already has an approved request or is no longer eligible.",
        )

    approved_request = await requests_col.find_one_and_update(
        {
            "_id": req_doc["_id"],
            "donation_id": donation_doc["_id"],
            "status": DonationRequestStatus.PENDING.value,
        },
        {
            "$set": {
                "status": DonationRequestStatus.APPROVED.value,
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if approved_request is None:
        # Compensate if the request was modified concurrently before this update.
        pending_remaining = await requests_col.count_documents(
            {
                "donation_id": donation_doc["_id"],
                "status": DonationRequestStatus.PENDING.value,
            }
        )
        fallback_status = (
            DonationStatus.REQUESTED.value
            if pending_remaining > 0
            else DonationStatus.AVAILABLE.value
        )
        await donations_col.update_one(
            {"_id": donation_doc["_id"], "status": DonationStatus.APPROVED.value},
            {"$set": {"status": fallback_status, "updated_at": utc_now()}},
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Request is no longer pending.",
        )

    # Reject any competing pending requests for the same donation.
    await requests_col.update_many(
        {
            "donation_id": donation_doc["_id"],
            "_id": {"$ne": req_doc["_id"]},
            "status": DonationRequestStatus.PENDING.value,
        },
        {
            "$set": {
                "status": DonationRequestStatus.REJECTED.value,
                "updated_at": now,
            }
        },
    )

    return DonorDonationRequestDetailResponse.model_validate(
        {
            **approved_request,
            "ngo_name": ngo_doc.get("full_name", "Partner NGO"),
            "ngo_organization": ngo_doc.get("organization_name"),
            "donation_status": claimed_donation["status"],
        }
    )


async def reject_donation_request(
    request_id: str,
    donor_id: ObjectId,
    database: AsyncDatabase,
) -> DonorDonationRequestDetailResponse:
    """Reject a pending request and restore donation to available if none remain."""
    now = utc_now()
    req_doc, donation_doc, ngo_doc = await _load_owned_request_and_donation(
        request_id, donor_id, database
    )

    requests_col = database[DONATION_REQUESTS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]

    rejected_request = await requests_col.find_one_and_update(
        {
            "_id": req_doc["_id"],
            "donation_id": donation_doc["_id"],
            "status": DonationRequestStatus.PENDING.value,
        },
        {
            "$set": {
                "status": DonationRequestStatus.REJECTED.value,
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if rejected_request is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Requests with status '{req_doc.get('status')}' cannot be rejected."
            ),
        )

    pending_remaining = await requests_col.count_documents(
        {
            "donation_id": donation_doc["_id"],
            "status": DonationRequestStatus.PENDING.value,
        }
    )

    current_donation_status = donation_doc.get("status")
    if (
        pending_remaining == 0
        and current_donation_status == DonationStatus.REQUESTED.value
        and not is_deadline_passed(donation_doc["collection_deadline"], now=now)
    ):
        updated_donation = await donations_col.find_one_and_update(
            {
                "_id": donation_doc["_id"],
                "status": DonationStatus.REQUESTED.value,
                "collection_deadline": active_deadline_filter(now=now),
            },
            {
                "$set": {
                    "status": DonationStatus.AVAILABLE.value,
                    "updated_at": now,
                }
            },
            return_document=ReturnDocument.AFTER,
        )
        if updated_donation is not None:
            current_donation_status = updated_donation["status"]

    return DonorDonationRequestDetailResponse.model_validate(
        {
            **rejected_request,
            "ngo_name": ngo_doc.get("full_name", "Partner NGO"),
            "ngo_organization": ngo_doc.get("organization_name"),
            "donation_status": current_donation_status,
        }
    )
