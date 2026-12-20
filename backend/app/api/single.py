
import asyncio

import pandas as pd
from fastapi import APIRouter, Request

from app.ml.model_service import predict_transactions
from app.schemas.common import APIResponse
from app.schemas.single import (
    SingleTransactionRequest,
    SingleTransactionResult,
)


router = APIRouter()


def get_risk_indicator(probability: float) -> str:
    """Convert fraud probability into a descriptive display category."""

    if probability < 0.30:
        return "Low"

    if probability < 0.70:
        return "Moderate"

    return "High"


@router.post("/analyze/single", response_model=APIResponse)
async def analyze_single(
    transaction: SingleTransactionRequest,
    request: Request,
):
    submitted_features = transaction.model_dump()

    # Preserve the exact feature order expected by the existing model.
    transaction_df = pd.DataFrame([submitted_features])

    prediction_result = await asyncio.to_thread(
        predict_transactions,
        request.app.state.model,
        transaction_df,
    )

    prediction = prediction_result[0]["prediction"]
    probability = prediction_result[0]["fraud_probability"]

    result = SingleTransactionResult(
        prediction=prediction,
        classification=(
            "Fraudulent" if prediction == 1 else "Legitimate"
        ),
        fraud_probability=probability,
        risk_indicator=get_risk_indicator(probability),
        submitted_features=submitted_features,
    )

    return APIResponse(
        success=True,
        data=result.model_dump(),
    )
