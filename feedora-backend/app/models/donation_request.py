from pydantic import Field

from app.models.base import MongoDocumentModel
from app.schemas.common import DonationRequestStatus, PyObjectId, UTCDatetime
from app.utils.datetime_utils import utc_now

DONATION_REQUESTS_COLLECTION = "donation_requests"


class DonationRequestModel(MongoDocumentModel):
    """MongoDB document model for the `donation_requests` collection."""

    donation_id: PyObjectId
    ngo_id: PyObjectId
    request_message: str = Field(default="", max_length=500)
    status: DonationRequestStatus = DonationRequestStatus.PENDING
    requested_at: UTCDatetime = Field(default_factory=utc_now)
    updated_at: UTCDatetime = Field(default_factory=utc_now)
