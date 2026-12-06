from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import get_current_active_user
from app.schemas.notification import NotificationResponse
from app.schemas.user import UserResponse
from app.services.notification_service import (
    list_user_notifications,
    mark_notification_read,
)

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get(
    "",
    response_model=list[NotificationResponse],
    status_code=status.HTTP_200_OK,
)
async def get_my_notifications(
    current_user: UserResponse = Depends(get_current_active_user),
    database: AsyncDatabase = Depends(get_db),
) -> list[NotificationResponse]:
    """List notifications addressed to the authenticated user."""
    return await list_user_notifications(current_user.id, database)


@router.patch(
    "/{notification_id}/read",
    response_model=NotificationResponse,
    status_code=status.HTTP_200_OK,
)
async def read_notification(
    notification_id: str,
    current_user: UserResponse = Depends(get_current_active_user),
    database: AsyncDatabase = Depends(get_db),
) -> NotificationResponse:
    """Mark one notification owned by the authenticated user as read."""
    return await mark_notification_read(
        notification_id, current_user.id, database
    )
