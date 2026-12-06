from bson import ObjectId
from fastapi import HTTPException, status
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.models.user import USERS_COLLECTION, UserModel
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.common import UserRole
from app.schemas.user import UserCreate, UserProfileUpdate, UserResponse
from app.utils.datetime_utils import utc_now
from app.utils.security import (
    create_access_token,
    hash_password,
    verify_password,
)

PUBLIC_REGISTRATION_ROLES = {
    UserRole.DONOR,
    UserRole.NGO,
    UserRole.VOLUNTEER,
}


async def get_user_by_id(user_id: str, database: AsyncDatabase) -> dict | None:
    """Fetch a user document by its ObjectId string."""
    if not ObjectId.is_valid(user_id):
        return None
    return await database[USERS_COLLECTION].find_one({"_id": ObjectId(user_id)})


async def register_user(
    payload: UserCreate, database: AsyncDatabase
) -> UserResponse:
    """Register a new donor, NGO, or volunteer account."""
    if payload.role not in PUBLIC_REGISTRATION_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Admin accounts cannot be created via public registration. "
                "Allowed roles: donor, ngo, volunteer."
            ),
        )

    users_collection = database[USERS_COLLECTION]
    existing_user = await users_collection.find_one({"email": payload.email})
    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user_model = UserModel(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        phone=payload.phone,
        role=payload.role,
        address=payload.address,
        location=payload.location,
        organization_name=payload.organization_name,
    )

    document = user_model.to_mongo()
    try:
        result = await users_collection.insert_one(document)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    document["_id"] = result.inserted_id
    return UserResponse.model_validate(document)


async def authenticate_user(
    payload: LoginRequest, database: AsyncDatabase
) -> TokenResponse:
    """Verify credentials, ensure account is active, and issue a JWT token."""
    users_collection = database[USERS_COLLECTION]
    user_doc = await users_collection.find_one({"email": payload.email})

    if user_doc is None or not verify_password(
        payload.password, user_doc.get("hashed_password", "")
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive. Please contact an administrator.",
        )

    user_response = UserResponse.model_validate(user_doc)
    access_token, expires_in = create_access_token(
        subject=str(user_doc["_id"]),
        role=user_response.role.value,
    )

    return TokenResponse(
        access_token=access_token,
        expires_in=expires_in,
        user=user_response,
    )


_ALLOWED_PROFILE_FIELDS = {
    "full_name",
    "phone",
    "address",
    "location",
    "organization_name",
}


async def update_user_profile(
    user_id: str,
    payload: UserProfileUpdate,
    database: AsyncDatabase,
) -> UserResponse:
    """Update mutable self-profile fields while blocking role or status changes."""
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    raw_updates = payload.model_dump(exclude_unset=True)
    safe_updates = {
        key: value
        for key, value in raw_updates.items()
        if key in _ALLOWED_PROFILE_FIELDS
    }

    users_collection = database[USERS_COLLECTION]
    if safe_updates:
        safe_updates["updated_at"] = utc_now()
        await users_collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": safe_updates},
        )

    updated_doc = await users_collection.find_one({"_id": ObjectId(user_id)})
    if updated_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    return UserResponse.model_validate(updated_doc)
