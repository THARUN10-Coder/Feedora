from collections.abc import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.schemas.common import UserRole
from app.schemas.user import UserResponse
from app.services.auth_service import get_user_by_id
from app.utils.security import decode_access_token

_bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    database: AsyncDatabase = Depends(get_db),
) -> UserResponse:
    """Validate Bearer JWT token and return the authenticated active user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Authentication credentials were not provided.")

    try:
        payload = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise _unauthorized(str(exc)) from exc

    user_doc = await get_user_by_id(str(payload["sub"]), database)
    if user_doc is None:
        raise _unauthorized("User associated with token no longer exists.")

    if not user_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive. Please contact an administrator.",
        )

    return UserResponse.model_validate(user_doc)


async def get_current_active_user(
    current_user: UserResponse = Depends(get_current_user),
) -> UserResponse:
    """Ensure the authenticated user account is active."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive. Please contact an administrator.",
        )
    return current_user


def require_roles(*allowed_roles: UserRole) -> Callable:
    """Return a dependency enforcing that the authenticated user has an allowed role."""

    async def role_dependency(
        current_user: UserResponse = Depends(get_current_active_user),
    ) -> UserResponse:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return current_user

    return role_dependency


require_donor = require_roles(UserRole.DONOR)
require_ngo = require_roles(UserRole.NGO)
require_volunteer = require_roles(UserRole.VOLUNTEER)
require_admin = require_roles(UserRole.ADMIN)
