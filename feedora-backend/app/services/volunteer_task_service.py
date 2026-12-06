from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING, ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.models.donation import DONATIONS_COLLECTION
from app.models.donation_request import DONATION_REQUESTS_COLLECTION
from app.models.user import USERS_COLLECTION
from app.models.volunteer_task import (
    VOLUNTEER_TASKS_COLLECTION,
    VolunteerTaskModel,
)
from app.schemas.common import (
    DonationRequestStatus,
    DonationStatus,
    UserRole,
    VolunteerTaskStatus,
)
from app.schemas.volunteer_task import (
    AdminAssignVolunteerRequest,
    VolunteerTaskDetailResponse,
)
from app.services.notification_service import create_notifications
from app.utils.datetime_utils import utc_now
from app.utils.food_safety import (
    active_deadline_filter,
    ensure_deadline_not_passed,
)


def _parse_object_id(raw_id: str, label: str) -> ObjectId:
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} ID format.",
        )
    return ObjectId(raw_id)


async def _enrich_task_docs(
    task_docs: list[dict],
    database: AsyncDatabase,
) -> list[VolunteerTaskDetailResponse]:
    if not task_docs:
        return []

    donation_ids = list({doc["donation_id"] for doc in task_docs})
    request_ids = list({doc["request_id"] for doc in task_docs})
    volunteer_ids = list({doc["volunteer_id"] for doc in task_docs})

    donations = await database[DONATIONS_COLLECTION].find(
        {"_id": {"$in": donation_ids}}
    ).to_list(length=None)
    requests = await database[DONATION_REQUESTS_COLLECTION].find(
        {"_id": {"$in": request_ids}}
    ).to_list(length=None)

    donations_by_id = {d["_id"]: d for d in donations}
    requests_by_id = {r["_id"]: r for r in requests}
    ngo_ids = list({r["ngo_id"] for r in requests})
    user_ids = list(set(ngo_ids + volunteer_ids))

    users = await database[USERS_COLLECTION].find(
        {"_id": {"$in": user_ids}}
    ).to_list(length=None)
    users_by_id = {u["_id"]: u for u in users}

    enriched: list[VolunteerTaskDetailResponse] = []
    for task in task_docs:
        donation = donations_by_id.get(task["donation_id"])
        req = requests_by_id.get(task["request_id"])
        if donation is None or req is None:
            continue
        ngo = users_by_id.get(req["ngo_id"], {})
        volunteer = users_by_id.get(task["volunteer_id"], {})
        enriched.append(
            VolunteerTaskDetailResponse.model_validate(
                {
                    **task,
                    "food_name": donation["food_name"],
                    "food_category": donation["food_category"],
                    "quantity": donation["quantity"],
                    "quantity_unit": donation["quantity_unit"],
                    "preparation_time": donation.get("preparation_time"),
                    "packing_time": donation.get("packing_time"),
                    "collection_deadline": donation["collection_deadline"],
                    "donation_status": donation["status"],
                    "ngo_name": ngo.get("full_name", "Partner NGO"),
                    "ngo_organization": ngo.get("organization_name"),
                    "volunteer_name": volunteer.get("full_name"),
                }
            )
        )
    return enriched


async def assign_volunteer_task(
    payload: AdminAssignVolunteerRequest,
    database: AsyncDatabase,
) -> VolunteerTaskDetailResponse:
    """Assign an active volunteer to an approved donation request (admin only)."""
    now = utc_now()
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]
    users_col = database[USERS_COLLECTION]
    tasks_col = database[VOLUNTEER_TASKS_COLLECTION]

    req_doc = await requests_col.find_one({"_id": payload.request_id})
    if req_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation request not found.",
        )
    if req_doc.get("status") != DonationRequestStatus.APPROVED.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Only approved requests can be assigned to a volunteer "
                f"(current status: '{req_doc.get('status')}')."
            ),
        )

    donation_doc = await donations_col.find_one({"_id": req_doc["donation_id"]})
    if donation_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated donation not found.",
        )
    if donation_doc.get("status") != DonationStatus.APPROVED.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Donation must have status 'approved' for task assignment "
                f"(current status: '{donation_doc.get('status')}')."
            ),
        )
    ensure_deadline_not_passed(
        donation_doc["collection_deadline"],
        action="have a volunteer assigned",
        now=now,
    )

    volunteer_doc = await users_col.find_one({"_id": payload.volunteer_id})
    if volunteer_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Volunteer account not found.",
        )
    if volunteer_doc.get("role") != UserRole.VOLUNTEER.value:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Selected user does not have the volunteer role.",
        )
    if not volunteer_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Selected volunteer account is inactive.",
        )

    existing_task = await tasks_col.find_one(
        {"donation_id": donation_doc["_id"]}
    )
    if existing_task is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A volunteer task is already assigned to this donation.",
        )

    ngo_doc = await users_col.find_one({"_id": req_doc["ngo_id"]}) or {}
    delivery_address = (
        (ngo_doc.get("address") or "").strip()
        or (payload.delivery_address or "").strip()
    )
    if len(delivery_address) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                "Delivery address is required because the approved NGO has no "
                "saved address."
            ),
        )

    task_model = VolunteerTaskModel(
        donation_id=donation_doc["_id"],
        request_id=req_doc["_id"],
        volunteer_id=volunteer_doc["_id"],
        pickup_address=donation_doc["pickup_address"],
        delivery_address=delivery_address,
        status=VolunteerTaskStatus.ASSIGNED,
        assigned_at=now,
    )
    task_doc = task_model.to_mongo()

    try:
        res = await tasks_col.insert_one(task_doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A volunteer task is already assigned to this donation.",
        ) from exc

    task_doc["_id"] = res.inserted_id

    food_label = donation_doc["food_name"]
    ngo_label = ngo_doc.get("organization_name") or ngo_doc.get(
        "full_name", "Partner NGO"
    )
    vol_label = volunteer_doc.get("full_name", "Volunteer")

    await create_notifications(
        database,
        [
            (
                volunteer_doc["_id"],
                "New Delivery Task Assigned",
                f"You have been assigned to collect '{food_label}' from "
                f"{donation_doc['pickup_address']} and deliver to {delivery_address}.",
            ),
            (
                donation_doc["donor_id"],
                "Volunteer Assigned for Pickup",
                f"{vol_label} has been assigned to collect '{food_label}'.",
            ),
            (
                req_doc["ngo_id"],
                "Volunteer Assigned for Delivery",
                f"{vol_label} is assigned to deliver '{food_label}' to {ngo_label}.",
            ),
        ],
    )

    enriched = await _enrich_task_docs([task_doc], database)
    return enriched[0]


async def list_all_tasks_for_admin(
    database: AsyncDatabase,
) -> list[VolunteerTaskDetailResponse]:
    """Return all volunteer tasks across the platform for admin oversight."""
    docs = await (
        database[VOLUNTEER_TASKS_COLLECTION]
        .find({})
        .sort("assigned_at", DESCENDING)
        .to_list(length=None)
    )
    return await _enrich_task_docs(docs, database)


async def list_volunteer_tasks(
    volunteer_id: ObjectId,
    database: AsyncDatabase,
) -> list[VolunteerTaskDetailResponse]:
    """Return all tasks assigned to the authenticated volunteer."""
    docs = await (
        database[VOLUNTEER_TASKS_COLLECTION]
        .find({"volunteer_id": volunteer_id})
        .sort("assigned_at", DESCENDING)
        .to_list(length=None)
    )
    return await _enrich_task_docs(docs, database)


async def _get_owned_task_and_donation(
    task_id: str,
    volunteer_id: ObjectId,
    database: AsyncDatabase,
) -> tuple[dict, dict, dict]:
    task_oid = _parse_object_id(task_id, "task")
    task_doc = await database[VOLUNTEER_TASKS_COLLECTION].find_one(
        {"_id": task_oid}
    )
    if task_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Volunteer task not found.",
        )

    if str(task_doc.get("volunteer_id")) != str(volunteer_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this task.",
        )

    donation_doc = await database[DONATIONS_COLLECTION].find_one(
        {"_id": task_doc["donation_id"]}
    )
    req_doc = await database[DONATION_REQUESTS_COLLECTION].find_one(
        {"_id": task_doc["request_id"]}
    )
    if donation_doc is None or req_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated donation or request not found.",
        )

    return task_doc, donation_doc, req_doc


async def get_volunteer_task_detail(
    task_id: str,
    volunteer_id: ObjectId,
    database: AsyncDatabase,
) -> VolunteerTaskDetailResponse:
    """Return details for a single task owned by the authenticated volunteer."""
    task_doc, _, _ = await _get_owned_task_and_donation(
        task_id, volunteer_id, database
    )
    enriched = await _enrich_task_docs([task_doc], database)
    return enriched[0]


async def mark_task_collected(
    task_id: str,
    volunteer_id: ObjectId,
    database: AsyncDatabase,
) -> VolunteerTaskDetailResponse:
    """Mark an assigned task as collected and sync donation status to collected."""
    now = utc_now()
    task_doc, donation_doc, req_doc = await _get_owned_task_and_donation(
        task_id, volunteer_id, database
    )

    if task_doc.get("status") != VolunteerTaskStatus.ASSIGNED.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Only tasks with status 'assigned' can be marked as collected "
                f"(current status: '{task_doc.get('status')}')."
            ),
        )

    ensure_deadline_not_passed(
        donation_doc["collection_deadline"], action="be collected", now=now
    )

    tasks_col = database[VOLUNTEER_TASKS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]

    updated_task = await tasks_col.find_one_and_update(
        {
            "_id": task_doc["_id"],
            "volunteer_id": volunteer_id,
            "status": VolunteerTaskStatus.ASSIGNED.value,
        },
        {
            "$set": {
                "status": VolunteerTaskStatus.COLLECTED.value,
                "collected_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if updated_task is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Task is no longer eligible to be marked as collected.",
        )

    updated_donation = await donations_col.find_one_and_update(
        {
            "_id": donation_doc["_id"],
            "status": DonationStatus.APPROVED.value,
            "collection_deadline": active_deadline_filter(now=now),
        },
        {
            "$set": {
                "status": DonationStatus.COLLECTED.value,
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if updated_donation is None:
        # Roll back task status if donation could not transition cleanly.
        await tasks_col.update_one(
            {"_id": task_doc["_id"], "status": VolunteerTaskStatus.COLLECTED.value},
            {
                "$set": {
                    "status": VolunteerTaskStatus.ASSIGNED.value,
                    "collected_at": None,
                }
            },
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Donation is not eligible for collection.",
        )

    food_label = donation_doc["food_name"]
    await create_notifications(
        database,
        [
            (
                donation_doc["donor_id"],
                "Food Donation Collected",
                f"Your donation '{food_label}' has been collected by the volunteer.",
            ),
            (
                req_doc["ngo_id"],
                "Food Donation Collected",
                f"'{food_label}' has been picked up and is on the way to your NGO.",
            ),
        ],
    )

    enriched = await _enrich_task_docs([updated_task], database)
    return enriched[0]


async def mark_task_delivered(
    task_id: str,
    volunteer_id: ObjectId,
    database: AsyncDatabase,
) -> VolunteerTaskDetailResponse:
    """Mark a collected task as delivered and sync donation status to delivered."""
    now = utc_now()
    task_doc, donation_doc, req_doc = await _get_owned_task_and_donation(
        task_id, volunteer_id, database
    )

    if task_doc.get("status") != VolunteerTaskStatus.COLLECTED.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Only tasks with status 'collected' can be marked as delivered "
                f"(current status: '{task_doc.get('status')}')."
            ),
        )

    ensure_deadline_not_passed(
        donation_doc["collection_deadline"], action="be delivered", now=now
    )

    tasks_col = database[VOLUNTEER_TASKS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]

    updated_task = await tasks_col.find_one_and_update(
        {
            "_id": task_doc["_id"],
            "volunteer_id": volunteer_id,
            "status": VolunteerTaskStatus.COLLECTED.value,
        },
        {
            "$set": {
                "status": VolunteerTaskStatus.DELIVERED.value,
                "delivered_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if updated_task is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Task is no longer eligible to be marked as delivered.",
        )

    updated_donation = await donations_col.find_one_and_update(
        {
            "_id": donation_doc["_id"],
            "status": DonationStatus.COLLECTED.value,
            "collection_deadline": active_deadline_filter(now=now),
        },
        {
            "$set": {
                "status": DonationStatus.DELIVERED.value,
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    if updated_donation is None:
        await tasks_col.update_one(
            {"_id": task_doc["_id"], "status": VolunteerTaskStatus.DELIVERED.value},
            {
                "$set": {
                    "status": VolunteerTaskStatus.COLLECTED.value,
                    "delivered_at": None,
                }
            },
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Donation is not eligible for delivery completion.",
        )

    food_label = donation_doc["food_name"]
    await create_notifications(
        database,
        [
            (
                donation_doc["donor_id"],
                "Food Donation Delivered",
                f"Your donation '{food_label}' has been delivered to the NGO.",
            ),
            (
                req_doc["ngo_id"],
                "Food Donation Delivered",
                f"Your requested donation '{food_label}' has been delivered.",
            ),
        ],
    )

    enriched = await _enrich_task_docs([updated_task], database)
    return enriched[0]
