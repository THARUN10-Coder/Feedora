from fastapi import APIRouter, Depends, status

from app.middleware.auth import (
    require_admin,
    require_donor,
    require_ngo,
    require_volunteer,
)
from app.schemas.user import UserResponse

router = APIRouter(tags=["Role Access"])


def _access_payload(current_user: UserResponse) -> dict:
    return {
        "authorized": True,
        "role": current_user.role.value,
        "user_id": str(current_user.id),
        "message": f"Access granted for {current_user.role.value} role.",
    }


@router.get("/donor/access", status_code=status.HTTP_200_OK)
async def verify_donor_access(
    current_user: UserResponse = Depends(require_donor),
) -> dict:
    """Verify donor-only access."""
    return _access_payload(current_user)


@router.get("/ngo/access", status_code=status.HTTP_200_OK)
async def verify_ngo_access(
    current_user: UserResponse = Depends(require_ngo),
) -> dict:
    """Verify NGO-only access."""
    return _access_payload(current_user)


@router.get("/volunteer/access", status_code=status.HTTP_200_OK)
async def verify_volunteer_access(
    current_user: UserResponse = Depends(require_volunteer),
) -> dict:
    """Verify volunteer-only access."""
    return _access_payload(current_user)


@router.get("/admin/access", status_code=status.HTTP_200_OK)
async def verify_admin_access(
    current_user: UserResponse = Depends(require_admin),
) -> dict:
    """Verify admin-only access."""
    return _access_payload(current_user)
