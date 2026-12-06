from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_volunteer
from app.schemas.user import UserResponse
from app.schemas.volunteer_task import VolunteerTaskDetailResponse
from app.services.volunteer_task_service import (
    get_volunteer_task_detail,
    list_volunteer_tasks,
    mark_task_collected,
    mark_task_delivered,
)

router = APIRouter(prefix="/volunteer/tasks", tags=["Volunteer Tasks"])


@router.get(
    "",
    response_model=list[VolunteerTaskDetailResponse],
    status_code=status.HTTP_200_OK,
)
async def get_my_tasks(
    current_user: UserResponse = Depends(require_volunteer),
    database: AsyncDatabase = Depends(get_db),
) -> list[VolunteerTaskDetailResponse]:
    """List all pickup/delivery tasks assigned to the logged-in volunteer."""
    return await list_volunteer_tasks(current_user.id, database)


@router.get(
    "/{task_id}",
    response_model=VolunteerTaskDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def get_task_detail(
    task_id: str,
    current_user: UserResponse = Depends(require_volunteer),
    database: AsyncDatabase = Depends(get_db),
) -> VolunteerTaskDetailResponse:
    """View details for a task assigned to the logged-in volunteer."""
    return await get_volunteer_task_detail(task_id, current_user.id, database)


@router.patch(
    "/{task_id}/collect",
    response_model=VolunteerTaskDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def collect_task(
    task_id: str,
    current_user: UserResponse = Depends(require_volunteer),
    database: AsyncDatabase = Depends(get_db),
) -> VolunteerTaskDetailResponse:
    """Mark an assigned task as collected."""
    return await mark_task_collected(task_id, current_user.id, database)


@router.patch(
    "/{task_id}/deliver",
    response_model=VolunteerTaskDetailResponse,
    status_code=status.HTTP_200_OK,
)
async def deliver_task(
    task_id: str,
    current_user: UserResponse = Depends(require_volunteer),
    database: AsyncDatabase = Depends(get_db),
) -> VolunteerTaskDetailResponse:
    """Mark a collected task as delivered."""
    return await mark_task_delivered(task_id, current_user.id, database)
