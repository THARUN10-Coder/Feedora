from datetime import datetime

from fastapi import HTTPException, status

from app.utils.datetime_utils import ensure_utc, utc_now


def is_deadline_passed(
    collection_deadline: datetime,
    *,
    now: datetime | None = None,
) -> bool:
    """Return True when the collection deadline is at or before server UTC now."""
    reference = ensure_utc(now) if now is not None else utc_now()
    return ensure_utc(collection_deadline) <= reference


def active_deadline_filter(*, now: datetime | None = None) -> dict[str, datetime]:
    """Return a MongoDB filter requiring collection_deadline > server UTC now."""
    reference = ensure_utc(now) if now is not None else utc_now()
    return {"$gt": reference}


def validate_donation_timeline(
    preparation_time: datetime,
    packing_time: datetime,
    collection_deadline: datetime,
    *,
    require_future_deadline: bool = True,
    now: datetime | None = None,
) -> tuple[datetime, datetime, datetime]:
    """Validate chronological order and optional future deadline in UTC."""
    prep_utc = ensure_utc(preparation_time)
    pack_utc = ensure_utc(packing_time)
    deadline_utc = ensure_utc(collection_deadline)

    if pack_utc < prep_utc:
        raise ValueError("Packing time must not be earlier than preparation time.")
    if deadline_utc <= pack_utc:
        raise ValueError("Collection deadline must be later than packing time.")
    if require_future_deadline and is_deadline_passed(deadline_utc, now=now):
        raise ValueError("Collection deadline must be in the future (UTC).")

    return prep_utc, pack_utc, deadline_utc


def ensure_deadline_not_passed(
    collection_deadline: datetime,
    *,
    action: str,
    now: datetime | None = None,
) -> None:
    """Raise HTTP 409 Conflict if the donation's collection deadline has passed."""
    if is_deadline_passed(collection_deadline, now=now):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Collection deadline has passed; this donation is no longer "
                f"eligible to {action}."
            ),
        )
