from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class DonationRecommendationRequest(BaseModel):
    """Optional parameters controlling how a donation is matched with ML NGO records."""

    model_config = ConfigDict(extra="forbid")

    diet_type: Literal["veg", "nonveg"] = "veg"
    pickup_required: int = Field(default=1, ge=0, le=1)
    top_n: int = Field(default=5, ge=1, le=20)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    quantity_kg: float | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_coordinate_pair(self) -> "DonationRecommendationRequest":
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Provide both latitude and longitude together, or omit both."
            )
        return self


class MlRecommendationItem(BaseModel):
    """Validated NGO recommendation entry returned by the ML service."""

    ngo_id: str
    ngo_name: str
    distance_km: float
    ml_probability: float
    operational_score: float
    recommendation_score: float
    available_capacity_kg: float
    pickup_eta_hours: float
    reasons: list[str] = Field(default_factory=list)


class MlServiceRecommendResponse(BaseModel):
    """Expected JSON response schema from Smart NGO Recommendation API POST /recommend."""

    success: bool
    total_recommendations: int
    recommendations: list[MlRecommendationItem]


class DonationRecommendationsResponse(BaseModel):
    """Feedora donor-facing recommendation response wrapping validated ML output."""

    donation_id: str
    ml_category_used: str
    diet_type_used: str
    pickup_required_used: int
    quantity_kg_used: float
    safe_hours_remaining: float
    total_recommendations: int
    recommendations: list[MlRecommendationItem]
    advisory_note: str
