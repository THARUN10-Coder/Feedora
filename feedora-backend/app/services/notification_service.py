from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING, ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase

from app.models.notification import NOTIFICATIONS_COLLECTION, NotificationModel
from app.schemas.notification import NotificationResponse
from app.utils.datetime_utils import utc_now


async def create_notification(
    database: AsyncDatabase,
    *,
    user_id: ObjectId,
    title: str,
    message: str,
) -> None:
    """Persist a UTC-timestamped notification for a target user."""
    notification = NotificationModel(
        user_id=user_id,
        title=title,
        message=message,
        is_read=False,
        created_at=utc_now(),
    )
    await database[NOTIFICATIONS_COLLECTION].insert_one(notification.to_mongo())


async def create_notifications(
    database: AsyncDatabase,
    items: list[tuple[ObjectId, str, str]],
) -> None:
    """Persist multiple user notifications."""
    for user_id, title, message in items:
        await create_notification(
            database, user_id=user_id, title=title, message=message
        )


async def list_user_notifications(
    user_id: ObjectId,
    database: AsyncDatabase,
) -> list[NotificationResponse]:
    """Return notifications belonging to the authenticated user, newest first."""
    docs = await (
        database[NOTIFICATIONS_COLLECTION]
        .find({"user_id": user_id})
        .sort("created_at", DESCENDING)
        .limit(50)
        .to_list(length=50)
    )
    return [NotificationResponse.model_validate(doc) for doc in docs]


async def mark_notification_read(
    notification_id: str,
    user_id: ObjectId,
    database: AsyncDatabase,
) -> NotificationResponse:
    """Mark an owned notification as read."""
    if not ObjectId.is_valid(notification_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid notification ID format.",
        )

    notif_oid = ObjectId(notification_id)
    notifications_col = database[NOTIFICATIONS_COLLECTION]
    updated = await notifications_col.find_one_and_update(
        {"_id": notif_oid, "user_id": user_id},
        {"$set": {"is_read": True}},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        existing = await notifications_col.find_one({"_id": notif_oid})
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to update this notification.",
            )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )

    return NotificationResponse.model_validate(updated)
