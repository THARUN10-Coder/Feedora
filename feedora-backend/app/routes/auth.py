from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.config.database import get_db
from app.middleware.auth import get_current_user
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserCreate, UserProfileUpdate, UserResponse
from app.services.auth_service import (
    authenticate_user,
    register_user,
    update_user_profile,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    payload: UserCreate,
    database: AsyncDatabase = Depends(get_db),
) -> UserResponse:
    """Register a new donor, NGO, or volunteer account."""
    return await register_user(payload, database)


@router.post(
    "/login",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
)
async def login(
    payload: LoginRequest,
    database: AsyncDatabase = Depends(get_db),
) -> TokenResponse:
    """Authenticate with email and password and receive a JWT access token."""
    return await authenticate_user(payload, database)


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
)
async def read_current_user(
    current_user: UserResponse = Depends(get_current_user),
) -> UserResponse:
    """Return the currently authenticated user profile."""
    return current_user


@router.patch(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
)
async def update_current_user_profile(
    payload: UserProfileUpdate,
    current_user: UserResponse = Depends(get_current_user),
    database: AsyncDatabase = Depends(get_db),
) -> UserResponse:
    """Update the authenticated user's profile without allowing role changes."""
    return await update_user_profile(str(current_user.id), payload, database)
