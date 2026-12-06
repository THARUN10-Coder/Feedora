from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import require_admin
from app.schemas.user import UserResponse
from app.schemas.volunteer_task import (
    AdminAssignVolunteerRequest,
    VolunteerTaskDetailResponse,
)
from app.services.volunteer_task_service import (
    assign_volunteer_task,
    list_all_tasks_for_admin,
)

router = APIRouter(prefix="/admin/tasks", tags=["Admin Tasks"])


@router.post(
    "",
    response_model=VolunteerTaskDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def assign_task(
    payload: AdminAssignVolunteerRequest,
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> VolunteerTaskDetailResponse:
    """Assign an active volunteer to an approved donation request."""
    return await assign_volunteer_task(payload, database)


@router.get(
    "",
    response_model=list[VolunteerTaskDetailResponse],
    status_code=status.HTTP_200_OK,
)
async def list_tasks(
    _current_user: UserResponse = Depends(require_admin),
    database: AsyncDatabase = Depends(get_db),
) -> list[VolunteerTaskDetailResponse]:
    """List all volunteer delivery tasks across the platform."""
    return await list_all_tasks_for_admin(database)
