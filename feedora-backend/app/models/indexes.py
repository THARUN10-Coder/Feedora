from pymongo import ASCENDING, DESCENDING, IndexModel
from pymongo.asynchronous.database import AsyncDatabase

from app.models.audit_log import ADMIN_AUDIT_LOGS_COLLECTION
from app.models.donation import DONATIONS_COLLECTION
from app.models.donation_request import DONATION_REQUESTS_COLLECTION
from app.models.notification import NOTIFICATIONS_COLLECTION
from app.models.user import USERS_COLLECTION
from app.models.volunteer_task import VOLUNTEER_TASKS_COLLECTION

COLLECTION_INDEXES: dict[str, list[IndexModel]] = {
    USERS_COLLECTION: [
        IndexModel([("email", ASCENDING)], unique=True, name="uq_users_email"),
        IndexModel(
            [("role", ASCENDING), ("is_active", ASCENDING)],
            name="idx_users_role_active",
        ),
    ],
    DONATIONS_COLLECTION: [
        IndexModel([("donor_id", ASCENDING)], name="idx_donations_donor_id"),
        IndexModel(
            [("status", ASCENDING), ("collection_deadline", ASCENDING)],
            name="idx_donations_status_deadline",
        ),
        IndexModel(
            [("collection_deadline", ASCENDING)],
            name="idx_donations_collection_deadline",
        ),
        IndexModel([("created_at", DESCENDING)], name="idx_donations_created_at"),
    ],
    DONATION_REQUESTS_COLLECTION: [
        IndexModel(
            [("donation_id", ASCENDING)],
            name="idx_donation_requests_donation_id",
        ),
        IndexModel([("ngo_id", ASCENDING)], name="idx_donation_requests_ngo_id"),
        IndexModel(
            [("donation_id", ASCENDING), ("ngo_id", ASCENDING)],
            unique=True,
            name="uq_donation_requests_donation_ngo",
        ),
        IndexModel(
            [("donation_id", ASCENDING), ("status", ASCENDING)],
            name="idx_donation_requests_donation_status",
        ),
        IndexModel(
            [("status", ASCENDING), ("requested_at", DESCENDING)],
            name="idx_donation_requests_status_requested_at",
        ),
    ],
    VOLUNTEER_TASKS_COLLECTION: [
        IndexModel(
            [("donation_id", ASCENDING)],
            unique=True,
            name="uq_volunteer_tasks_donation_id",
        ),
        IndexModel(
            [("request_id", ASCENDING)],
            unique=True,
            name="uq_volunteer_tasks_request_id",
        ),
        IndexModel(
            [("volunteer_id", ASCENDING), ("status", ASCENDING)],
            name="idx_volunteer_tasks_volunteer_status",
        ),
        IndexModel(
            [("assigned_at", DESCENDING)],
            name="idx_volunteer_tasks_assigned_at",
        ),
    ],
    NOTIFICATIONS_COLLECTION: [
        IndexModel(
            [("user_id", ASCENDING), ("is_read", ASCENDING), ("created_at", DESCENDING)],
            name="idx_notifications_user_read_created",
        ),
    ],
    ADMIN_AUDIT_LOGS_COLLECTION: [
        IndexModel(
            [("created_at", DESCENDING)],
            name="idx_admin_audit_logs_created_at",
        ),
        IndexModel(
            [("target_type", ASCENDING), ("target_id", ASCENDING)],
            name="idx_admin_audit_logs_target",
        ),
    ],
}


async def ensure_indexes(database: AsyncDatabase) -> None:
    """Create MongoDB indexes for all application collections."""
    for collection_name, indexes in COLLECTION_INDEXES.items():
        await database[collection_name].create_indexes(indexes)
