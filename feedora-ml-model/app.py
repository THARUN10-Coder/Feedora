
import os
import joblib
import pandas as pd
import numpy as np

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# --------------------------------
# LOAD MODEL AND DATA
# --------------------------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

model = joblib.load(
    os.path.join(BASE_DIR, "ngo_model.pkl")
)

FEATURE_COLUMNS = joblib.load(
    os.path.join(BASE_DIR, "feature_columns.pkl")
)

ngos = pd.read_csv(
    os.path.join(BASE_DIR, "ngos.csv")
)

app = FastAPI(
    title="Smart NGO Recommendation API",
    description="Hybrid ML-based NGO recommendation system",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to frontend origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------
# REQUEST MODEL
# --------------------------------

class DonationRequest(BaseModel):

    food_category: str
    diet_type: str

    quantity_kg: float = Field(gt=0)

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    safe_hours_remaining: float = Field(gt=0)

    pickup_required: int = Field(ge=0, le=1)

    top_n: int = Field(default=5, ge=1, le=20)


# --------------------------------
# DISTANCE CALCULATION
# --------------------------------

def calculate_distance(lat1, lon1, lat2, lon2):

    R = 6371

    lat1, lon1, lat2, lon2 = map(
        np.radians,
        [lat1, lon1, lat2, lon2]
    )

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        np.sin(dlat / 2) ** 2
        + np.cos(lat1) * np.cos(lat2)
        * np.sin(dlon / 2) ** 2
    )

    return 2 * R * np.arctan2(
        np.sqrt(a),
        np.sqrt(1 - a)
    )


# --------------------------------
# RECOMMENDATION ENGINE
# --------------------------------

def generate_recommendations(donation):

    results = []

    for _, ngo in ngos.iterrows():

        distance = calculate_distance(
            donation.latitude,
            donation.longitude,
            ngo.latitude,
            ngo.longitude
        )

        accepted_categories = [
            x.strip().lower()
            for x in ngo.accepted_categories.split(",")
        ]

        accepted_diets = [
            x.strip().lower()
            for x in ngo.accepted_diet_types.split(",")
        ]

        category_match = int(
            donation.food_category.strip().lower()
            in accepted_categories
        )

        diet_match = int(
            donation.diet_type.strip().lower()
            in accepted_diets
        )

        capacity = float(ngo.available_capacity_kg)

        # Mandatory eligibility filters

        if category_match != 1 or diet_match != 1:
            continue

        if capacity < donation.quantity_kg:
            continue

        if distance > float(ngo.max_distance_km):
            continue

        if donation.pickup_required == 1:

            if int(ngo.pickup_available) != 1:
                continue

            if float(ngo.pickup_eta_hours) > (
                donation.safe_hours_remaining
            ):
                continue

        capacity_fit = min(
            capacity / donation.quantity_kg,
            1.0
        )

        features = {
            "distance_km": distance,
            "category_compatibility": category_match,
            "diet_compatibility": diet_match,
            "quantity_kg": donation.quantity_kg,
            "available_capacity_kg": capacity,
            "capacity_fit": capacity_fit,
            "pickup_available": int(ngo.pickup_available),
            "pickup_required": donation.pickup_required,
            "pickup_eta_hours": float(ngo.pickup_eta_hours),
            "safe_hours_remaining": donation.safe_hours_remaining,
            "historical_acceptance_rate":
                float(ngo.historical_acceptance_rate)
        }

        X = pd.DataFrame(
            [features],
            columns=FEATURE_COLUMNS
        )

        ml_probability = float(
            model.predict_proba(X)[0][1]
        )

        distance_score = max(
            0,
            1 - distance / max(float(ngo.max_distance_km), 0.01)
        )

        capacity_score = capacity_fit

        if donation.pickup_required == 1:
            time_score = max(
                0,
                1 - float(ngo.pickup_eta_hours)
                / donation.safe_hours_remaining
            )
        else:
            time_score = 1.0

        history_score = float(
            ngo.historical_acceptance_rate
        )

        operational_score = (
            0.30 * distance_score
            + 0.30 * capacity_score
            + 0.20 * time_score
            + 0.20 * history_score
        )

        final_score = (
            0.70 * ml_probability
            + 0.30 * operational_score
        )

        reasons = [
            "Food category compatible",
            "Diet preference compatible",
            "Sufficient available capacity",
            "Within NGO service distance"
        ]

        if donation.pickup_required == 1:
            reasons.append(
                "Pickup feasible before deadline"
            )
        else:
            reasons.append("Donor delivery selected")

        results.append({
            "ngo_id": str(ngo.ngo_id),
            "ngo_name": str(ngo.ngo_name),
            "distance_km": round(float(distance), 2),
            "ml_probability": round(ml_probability * 100, 2),
            "operational_score": round(
                operational_score * 100, 2
            ),
            "recommendation_score": round(
                final_score * 100, 2
            ),
            "available_capacity_kg": capacity,
            "pickup_eta_hours": float(ngo.pickup_eta_hours),
            "reasons": reasons
        })

    results.sort(
        key=lambda x: x["recommendation_score"],
        reverse=True
    )

    return results[:donation.top_n]


# --------------------------------
# API ROUTES
# --------------------------------

@app.get("/")
def home():

    return {
        "message": "Smart NGO Recommendation API is running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "ngo_records": len(ngos)
    }


@app.post("/recommend")
def recommend(donation: DonationRequest):

    try:

        recommendations = generate_recommendations(
            donation
        )

        return {
            "success": True,
            "total_recommendations": len(recommendations),
            "recommendations": recommendations
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
