import math
import re

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING, ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase

from app.models.audit_log import ADMIN_AUDIT_LOGS_COLLECTION
from app.models.donation import DONATIONS_COLLECTION
from app.models.donation_request import DONATION_REQUESTS_COLLECTION
from app.models.user import USERS_COLLECTION
from app.models.volunteer_task import VOLUNTEER_TASKS_COLLECTION
from app.schemas.admin import (
    AdminActionReason,
    AdminActivityItem,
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
    VolunteerTaskStatus,
)
from app.schemas.user import UserResponse
from app.services.audit_service import list_audit_logs_for_target, record_admin_audit
from app.services.notification_service import create_notifications
from app.utils.datetime_utils import ensure_utc, utc_now

ADMIN_CANCELLABLE_DONATION_STATUSES = {
    DonationStatus.AVAILABLE.value,
    DonationStatus.REQUESTED.value,
    DonationStatus.APPROVED.value,
}


def _parse_object_id(raw_id: str, label: str) -> ObjectId:
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} ID format.",
        )
    return ObjectId(raw_id)


async def get_admin_dashboard(database: AsyncDatabase) -> AdminDashboardResponse:
    """Compute real-time platform statistics and recent activity from MongoDB."""
    users_col = database[USERS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    tasks_col = database[VOLUNTEER_TASKS_COLLECTION]
    audits_col = database[ADMIN_AUDIT_LOGS_COLLECTION]

    total_users = await users_col.count_documents({})
    active_users = await users_col.count_documents({"is_active": True})
    inactive_users = await users_col.count_documents({"is_active": False})

    users_by_role: dict[str, int] = {}
    for role in UserRole:
        users_by_role[role.value] = await users_col.count_documents(
            {"role": role.value}
        )

    total_donations = await donations_col.count_documents({})
    donations_by_status: dict[str, int] = {}
    for d_status in DonationStatus:
        donations_by_status[d_status.value] = await donations_col.count_documents(
            {"status": d_status.value}
        )
    completed_donations = donations_by_status.get(
        DonationStatus.DELIVERED.value, 0
    )

    total_requests = await requests_col.count_documents({})
    requests_by_status: dict[str, int] = {}
    for r_status in DonationRequestStatus:
        requests_by_status[r_status.value] = await requests_col.count_documents(
            {"status": r_status.value}
        )

    total_tasks = await tasks_col.count_documents({})

    activity: list[AdminActivityItem] = []

    recent_donations = await (
        donations_col.find({}).sort("created_at", DESCENDING).limit(5).to_list(5)
    )
    for don in recent_donations:
        activity.append(
            AdminActivityItem(
                id=f"don-{don['_id']}",
                activity_type="donation",
                title=f"Donation listed: {don['food_name']}",
                description=(
                    f"{don['quantity']} {don['quantity_unit']} • {don['food_category']}"
                ),
                status=don.get("status"),
                timestamp=ensure_utc(don["created_at"]),
            )
        )

    recent_requests = await (
        requests_col.find({}).sort("requested_at", DESCENDING).limit(5).to_list(5)
    )
    for req in recent_requests:
        activity.append(
            AdminActivityItem(
                id=f"req-{req['_id']}",
                activity_type="request",
                title="Donation request submitted",
                description=req.get("request_message") or "No message provided",
                status=req.get("status"),
                timestamp=ensure_utc(req["requested_at"]),
            )
        )

    recent_audits = await (
        audits_col.find({}).sort("created_at", DESCENDING).limit(5).to_list(5)
    )
    for log in recent_audits:
        activity.append(
            AdminActivityItem(
                id=f"audit-{log['_id']}",
                activity_type="admin_action",
                title=f"Admin action: {log['action'].replace('_', ' ')}",
                description=log.get("reason") or f"Target {log['target_type']}",
                status=None,
                timestamp=ensure_utc(log["created_at"]),
            )
        )

    activity.sort(key=lambda item: item.timestamp, reverse=True)

    return AdminDashboardResponse(
        total_users=total_users,
        active_users=active_users,
        inactive_users=inactive_users,
        users_by_role=users_by_role,
        total_donations=total_donations,
        completed_donations=completed_donations,
        donations_by_status=donations_by_status,
        total_requests=total_requests,
        requests_by_status=requests_by_status,
        total_tasks=total_tasks,
        recent_activity=activity[:10],
    )


async def list_admin_users(
    database: AsyncDatabase,
    *,
    search: str | None = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
    page: int = 1,
    page_size: int = 10,
) -> PaginatedAdminUsersResponse:
    """List users with search, role/active filtering, and pagination."""
    filter_query: dict = {}
    if role is not None:
        filter_query["role"] = role.value
    if is_active is not None:
        filter_query["is_active"] = is_active
    if search and search.strip():
        pattern = re.escape(search.strip())
        filter_query["$or"] = [
            {"full_name": {"$regex": pattern, "$options": "i"}},
            {"email": {"$regex": pattern, "$options": "i"}},
        ]

    users_col = database[USERS_COLLECTION]
    total = await users_col.count_documents(filter_query)
    total_pages = math.ceil(total / page_size) if total > 0 else 0
    skip = (page - 1) * page_size

    docs = await (
        users_col.find(filter_query)
        .sort("created_at", DESCENDING)
        .skip(skip)
        .limit(page_size)
        .to_list(length=page_size)
    )
    items = [UserResponse.model_validate(doc) for doc in docs]

    return PaginatedAdminUsersResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        has_next=page < total_pages,
        has_prev=page > 1 and total_pages > 0,
    )


async def get_admin_user_detail(
    user_id: str,
    database: AsyncDatabase,
) -> AdminUserDetailResponse:
    """Return a single user profile (without password hash) and audit history."""
    user_oid = _parse_object_id(user_id, "user")
    user_doc = await database[USERS_COLLECTION].find_one({"_id": user_oid})
    if user_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    audit_logs = await list_audit_logs_for_target(
        database, target_type="user", target_id=user_oid
    )
    return AdminUserDetailResponse(
        user=UserResponse.model_validate(user_doc),
        audit_logs=audit_logs,
    )


async def update_admin_user_status(
    user_id: str,
    payload: AdminUserStatusUpdate,
    admin_user: UserResponse,
    database: AsyncDatabase,
) -> UserResponse:
    """Activate or deactivate a user account, blocking self-deactivation."""
    user_oid = _parse_object_id(user_id, "user")
    users_col = database[USERS_COLLECTION]
    target_doc = await users_col.find_one({"_id": user_oid})
    if target_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    if str(user_oid) == str(admin_user.id) and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate their own account.",
        )

    previous_active = bool(target_doc.get("is_active", True))
    if previous_active == payload.is_active:
        return UserResponse.model_validate(target_doc)

    await users_col.update_one(
        {"_id": user_oid},
        {"$set": {"is_active": payload.is_active}},
    )
    updated_doc = await users_col.find_one({"_id": user_oid})

    action = "user_activated" if payload.is_active else "user_deactivated"
    await record_admin_audit(
        database,
        admin_id=admin_user.id,
        admin_email=str(admin_user.email),
        action=action,
        target_type="user",
        target_id=user_oid,
        reason=payload.reason,
        previous_state={"is_active": previous_active},
        new_state={"is_active": payload.is_active},
    )

    return UserResponse.model_validate(updated_doc)


async def _enrich_donations_for_admin(
    donation_docs: list[dict],
    database: AsyncDatabase,
) -> list[AdminDonationSummary]:
    if not donation_docs:
        return []
    donor_ids = list({doc["donor_id"] for doc in donation_docs})
    donors = await database[USERS_COLLECTION].find(
        {"_id": {"$in": donor_ids}}
    ).to_list(length=None)
    donors_by_id = {u["_id"]: u for u in donors}

    results: list[AdminDonationSummary] = []
    for doc in donation_docs:
        donor = donors_by_id.get(doc["donor_id"], {})
        results.append(
            AdminDonationSummary.model_validate(
                {
                    **doc,
                    "donor_name": donor.get("full_name", "Donor"),
                    "donor_organization": donor.get("organization_name"),
                }
            )
        )
    return results


async def list_admin_donations(
    database: AsyncDatabase,
    *,
    search: str | None = None,
    status_filter: DonationStatus | None = None,
    category: str | None = None,
    donor_id: str | None = None,
    page: int = 1,
    page_size: int = 10,
) -> PaginatedAdminDonationsResponse:
    """List all platform donations with search, filtering, and pagination."""
    filter_query: dict = {}
    if status_filter is not None:
        filter_query["status"] = status_filter.value
    if category and category.strip():
        escaped_cat = re.escape(category.strip())
        filter_query["food_category"] = {
            "$regex": f"^{escaped_cat}$",
            "$options": "i",
        }
    if donor_id and donor_id.strip():
        filter_query["donor_id"] = _parse_object_id(donor_id.strip(), "donor")
    if search and search.strip():
        pattern = re.escape(search.strip())
        filter_query["$or"] = [
            {"food_name": {"$regex": pattern, "$options": "i"}},
            {"food_category": {"$regex": pattern, "$options": "i"}},
            {"pickup_address": {"$regex": pattern, "$options": "i"}},
        ]

    donations_col = database[DONATIONS_COLLECTION]
    total = await donations_col.count_documents(filter_query)
    total_pages = math.ceil(total / page_size) if total > 0 else 0
    skip = (page - 1) * page_size

    docs = await (
        donations_col.find(filter_query)
        .sort("created_at", DESCENDING)
        .skip(skip)
        .limit(page_size)
        .to_list(length=page_size)
    )
    items = await _enrich_donations_for_admin(docs, database)

    return PaginatedAdminDonationsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        has_next=page < total_pages,
        has_prev=page > 1 and total_pages > 0,
    )


async def _enrich_requests_for_admin(
    req_docs: list[dict],
    database: AsyncDatabase,
) -> list[AdminDonationRequestSummary]:
    if not req_docs:
        return []

    donation_ids = list({doc["donation_id"] for doc in req_docs})
    donations = await database[DONATIONS_COLLECTION].find(
        {"_id": {"$in": donation_ids}}
    ).to_list(length=None)
    donations_by_id = {d["_id"]: d for d in donations}

    user_ids = list(
        {doc["ngo_id"] for doc in req_docs}
        | {d["donor_id"] for d in donations}
    )
    users = await database[USERS_COLLECTION].find(
        {"_id": {"$in": user_ids}}
    ).to_list(length=None)
    users_by_id = {u["_id"]: u for u in users}

    results: list[AdminDonationRequestSummary] = []
    for req_doc in req_docs:
        don = donations_by_id.get(req_doc["donation_id"])
        if don is None:
            continue
        ngo = users_by_id.get(req_doc["ngo_id"], {})
        donor = users_by_id.get(don["donor_id"], {})
        results.append(
            AdminDonationRequestSummary.model_validate(
                {
                    **req_doc,
                    "food_name": don["food_name"],
                    "food_category": don["food_category"],
                    "quantity": don["quantity"],
                    "quantity_unit": don["quantity_unit"],
                    "collection_deadline": don["collection_deadline"],
                    "donation_status": don["status"],
                    "donor_name": donor.get("full_name", "Donor"),
                    "ngo_name": ngo.get("full_name", "Partner NGO"),
                    "ngo_organization": ngo.get("organization_name"),
                }
            )
        )
    return results


async def get_admin_donation_detail(
    donation_id: str,
    database: AsyncDatabase,
) -> AdminDonationDetailResponse:
    """Return full donation detail, related NGO requests, and audit history."""
    donation_oid = _parse_object_id(donation_id, "donation")
    don_doc = await database[DONATIONS_COLLECTION].find_one({"_id": donation_oid})
    if don_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )

    enriched_don = (await _enrich_donations_for_admin([don_doc], database))[0]
    req_docs = await (
        database[DONATION_REQUESTS_COLLECTION]
        .find({"donation_id": donation_oid})
        .sort("requested_at", DESCENDING)
        .to_list(length=None)
    )
    enriched_reqs = await _enrich_requests_for_admin(req_docs, database)
    audit_logs = await list_audit_logs_for_target(
        database, target_type="donation", target_id=donation_oid
    )

    return AdminDonationDetailResponse(
        donation=enriched_don,
        requests=enriched_reqs,
        audit_logs=audit_logs,
    )


async def cancel_admin_donation(
    donation_id: str,
    payload: AdminActionReason,
    admin_user: UserResponse,
    database: AsyncDatabase,
) -> AdminDonationSummary:
    """Cancel an eligible donation while preserving history and audit trail."""
    now = utc_now()
    donation_oid = _parse_object_id(donation_id, "donation")
    donations_col = database[DONATIONS_COLLECTION]
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    tasks_col = database[VOLUNTEER_TASKS_COLLECTION]

    don_doc = await donations_col.find_one({"_id": donation_oid})
    if don_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation not found.",
        )

    previous_status = don_doc.get("status")
    if previous_status not in ADMIN_CANCELLABLE_DONATION_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Donations with status '{previous_status}' cannot be cancelled "
                "by an administrator."
            ),
        )

    updated_doc = await donations_col.find_one_and_update(
        {
            "_id": donation_oid,
            "status": {"$in": list(ADMIN_CANCELLABLE_DONATION_STATUSES)},
        },
        {"$set": {"status": DonationStatus.CANCELLED.value, "updated_at": now}},
        return_document=ReturnDocument.AFTER,
    )
    if updated_doc is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Donation status changed and can no longer be cancelled.",
        )

    affected_reqs = await requests_col.find(
        {
            "donation_id": donation_oid,
            "status": {
                "$in": [
                    DonationRequestStatus.PENDING.value,
                    DonationRequestStatus.APPROVED.value,
                ]
            },
        }
    ).to_list(length=None)

    await requests_col.update_many(
        {
            "donation_id": donation_oid,
            "status": {
                "$in": [
                    DonationRequestStatus.PENDING.value,
                    DonationRequestStatus.APPROVED.value,
                ]
            },
        },
        {
            "$set": {
                "status": DonationRequestStatus.CANCELLED.value,
                "updated_at": now,
            }
        },
    )

    assigned_task = await tasks_col.find_one(
        {
            "donation_id": donation_oid,
            "status": VolunteerTaskStatus.ASSIGNED.value,
        }
    )
    if assigned_task is not None:
        await tasks_col.update_one(
            {"_id": assigned_task["_id"]},
            {"$set": {"status": VolunteerTaskStatus.CANCELLED.value}},
        )

    await record_admin_audit(
        database,
        admin_id=admin_user.id,
        admin_email=str(admin_user.email),
        action="donation_cancelled",
        target_type="donation",
        target_id=donation_oid,
        reason=payload.reason,
        previous_state={"status": previous_status},
        new_state={"status": DonationStatus.CANCELLED.value},
    )

    notifications: list[tuple[ObjectId, str, str]] = [
        (
            don_doc["donor_id"],
            "Donation Cancelled by Admin",
            f"Your donation '{don_doc['food_name']}' was cancelled by an "
            f"administrator. Reason: {payload.reason}",
        )
    ]
    for req in affected_reqs:
        notifications.append(
            (
                req["ngo_id"],
                "Donation Cancelled",
                f"The donation '{don_doc['food_name']}' you requested was "
                f"cancelled by an administrator. Reason: {payload.reason}",
            )
        )
    if assigned_task is not None:
        notifications.append(
            (
                assigned_task["volunteer_id"],
                "Assigned Task Cancelled",
                f"Your delivery task for '{don_doc['food_name']}' was cancelled.",
            )
        )
    await create_notifications(database, notifications)

    return (await _enrich_donations_for_admin([updated_doc], database))[0]


async def list_admin_requests(
    database: AsyncDatabase,
    *,
    status_filter: DonationRequestStatus | None = None,
    donation_id: str | None = None,
    ngo_id: str | None = None,
    page: int = 1,
    page_size: int = 10,
) -> PaginatedAdminRequestsResponse:
    """List all donation requests with status filtering and pagination."""
    filter_query: dict = {}
    if status_filter is not None:
        filter_query["status"] = status_filter.value
    if donation_id and donation_id.strip():
        filter_query["donation_id"] = _parse_object_id(
            donation_id.strip(), "donation"
        )
    if ngo_id and ngo_id.strip():
        filter_query["ngo_id"] = _parse_object_id(ngo_id.strip(), "ngo")

    requests_col = database[DONATION_REQUESTS_COLLECTION]
    total = await requests_col.count_documents(filter_query)
    total_pages = math.ceil(total / page_size) if total > 0 else 0
    skip = (page - 1) * page_size

    docs = await (
        requests_col.find(filter_query)
        .sort("requested_at", DESCENDING)
        .skip(skip)
        .limit(page_size)
        .to_list(length=page_size)
    )
    items = await _enrich_requests_for_admin(docs, database)

    return PaginatedAdminRequestsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        has_next=page < total_pages,
        has_prev=page > 1 and total_pages > 0,
    )


async def get_admin_request_detail(
    request_id: str,
    database: AsyncDatabase,
) -> AdminRequestDetailResponse:
    """Return full request detail, linked volunteer task, and audit trail."""
    request_oid = _parse_object_id(request_id, "request")
    req_doc = await database[DONATION_REQUESTS_COLLECTION].find_one(
        {"_id": request_oid}
    )
    if req_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation request not found.",
        )

    enriched = await _enrich_requests_for_admin([req_doc], database)
    if not enriched:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated donation not found.",
        )

    task_doc = await database[VOLUNTEER_TASKS_COLLECTION].find_one(
        {"donation_id": req_doc["donation_id"]}
    )
    volunteer_name = None
    if task_doc is not None:
        vol_doc = await database[USERS_COLLECTION].find_one(
            {"_id": task_doc["volunteer_id"]}
        )
        volunteer_name = vol_doc.get("full_name") if vol_doc else None

    audit_logs = await list_audit_logs_for_target(
        database, target_type="donation_request", target_id=request_oid
    )

    return AdminRequestDetailResponse(
        request=enriched[0],
        has_volunteer_task=task_doc is not None,
        volunteer_task_status=task_doc.get("status") if task_doc else None,
        assigned_volunteer_name=volunteer_name,
        audit_logs=audit_logs,
    )


async def intervene_admin_request(
    request_id: str,
    payload: AdminRequestIntervention,
    admin_user: UserResponse,
    database: AsyncDatabase,
) -> AdminDonationRequestSummary:
    """Perform audited administrative intervention (reject/cancel) on a request."""
    now = utc_now()
    request_oid = _parse_object_id(request_id, "request")
    requests_col = database[DONATION_REQUESTS_COLLECTION]
    donations_col = database[DONATIONS_COLLECTION]
    tasks_col = database[VOLUNTEER_TASKS_COLLECTION]

    req_doc = await requests_col.find_one({"_id": request_oid})
    if req_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Donation request not found.",
        )

    don_doc = await donations_col.find_one({"_id": req_doc["donation_id"]})
    if don_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated donation not found.",
        )

    donation_status = don_doc.get("status")
    if donation_status in {
        DonationStatus.COLLECTED.value,
        DonationStatus.DELIVERED.value,
        DonationStatus.CANCELLED.value,
    }:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot intervene on a request when the donation status is "
                f"'{donation_status}'."
            ),
        )

    previous_req_status = req_doc.get("status")
    if payload.action == "reject":
        if previous_req_status != DonationRequestStatus.PENDING.value:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Only pending requests can be rejected.",
            )
        new_req_status = DonationRequestStatus.REJECTED.value
    else:
        if previous_req_status not in {
            DonationRequestStatus.PENDING.value,
            DonationRequestStatus.APPROVED.value,
        }:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Requests with status '{previous_req_status}' cannot be "
                    "cancelled."
                ),
            )
        new_req_status = DonationRequestStatus.CANCELLED.value

    await requests_col.update_one(
        {"_id": request_oid},
        {"$set": {"status": new_req_status, "updated_at": now}},
    )

    assigned_task = None
    if previous_req_status == DonationRequestStatus.APPROVED.value:
        assigned_task = await tasks_col.find_one(
            {
                "request_id": request_oid,
                "status": VolunteerTaskStatus.ASSIGNED.value,
            }
        )
        if assigned_task is not None:
            await tasks_col.update_one(
                {"_id": assigned_task["_id"]},
                {"$set": {"status": VolunteerTaskStatus.CANCELLED.value}},
            )

    pending_remaining = await requests_col.count_documents(
        {
            "donation_id": don_doc["_id"],
            "status": DonationRequestStatus.PENDING.value,
        }
    )

    new_donation_status = donation_status
    if ensure_utc(don_doc["collection_deadline"]) > now:
        if pending_remaining > 0 and donation_status == DonationStatus.APPROVED.value:
            new_donation_status = DonationStatus.REQUESTED.value
        elif pending_remaining == 0 and donation_status in {
            DonationStatus.REQUESTED.value,
            DonationStatus.APPROVED.value,
        }:
            new_donation_status = DonationStatus.AVAILABLE.value

    if new_donation_status != donation_status:
        await donations_col.update_one(
            {"_id": don_doc["_id"]},
            {"$set": {"status": new_donation_status, "updated_at": now}},
        )

    await record_admin_audit(
        database,
        admin_id=admin_user.id,
        admin_email=str(admin_user.email),
        action=f"request_{new_req_status}",
        target_type="donation_request",
        target_id=request_oid,
        reason=payload.reason,
        previous_state={
            "request_status": previous_req_status,
            "donation_status": donation_status,
        },
        new_state={
            "request_status": new_req_status,
            "donation_status": new_donation_status,
        },
    )

    notifications: list[tuple[ObjectId, str, str]] = [
        (
            req_doc["ngo_id"],
            f"Donation Request {new_req_status.title()} by Admin",
            f"Your request for '{don_doc['food_name']}' was {new_req_status} by "
            f"an administrator. Reason: {payload.reason}",
        ),
        (
            don_doc["donor_id"],
            "Donation Request Updated by Admin",
            f"A request for '{don_doc['food_name']}' was {new_req_status} by an "
            f"administrator. Reason: {payload.reason}",
        ),
    ]
    if assigned_task is not None:
        notifications.append(
            (
                assigned_task["volunteer_id"],
                "Assigned Task Cancelled",
                f"Your delivery task for '{don_doc['food_name']}' was cancelled.",
            )
        )
    await create_notifications(database, notifications)

    updated_req = await requests_col.find_one({"_id": request_oid})
    return (await _enrich_requests_for_admin([updated_req], database))[0]
