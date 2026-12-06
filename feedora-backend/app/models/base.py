from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import PyObjectId


class MongoDocumentModel(BaseModel):
    """Base model representing a MongoDB document with ObjectId _id handling."""

    id: PyObjectId | None = Field(default=None, alias="_id")

    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True,
    )

    def to_mongo(self) -> dict:
        """Convert the model to a PyMongo-ready dictionary."""
        data = self.model_dump(by_alias=True, exclude_none=False)
        if data.get("_id") is None:
            data.pop("_id", None)
        return data
