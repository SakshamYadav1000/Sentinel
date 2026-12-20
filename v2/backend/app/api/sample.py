
import asyncio

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from app.schemas.common import APIResponse
from app.schemas.sample import SamplePreviewData
from app.services.batch_analysis_service import analyze_transactions
from app.services.sample_service import load_sample_transactions
from app.services.csv_service import CSVValidationError


router = APIRouter()


@router.get("/sample/preview", response_model=APIResponse)
async def sample_preview():
    try:
        transactions = await asyncio.to_thread(load_sample_transactions)

        response_data = SamplePreviewData(
            total_transactions=len(transactions),
            columns=list(transactions.columns),
            transactions=transactions.to_dict(orient="records"),
        )

        return APIResponse(
            success=True,
            data=response_data.model_dump(),
        )

    except (CSVValidationError, FileNotFoundError):
        return JSONResponse(
            status_code=500,
            content=APIResponse(
                success=False,
                error={"message": "Built-in sample dataset is unavailable."},
            ).model_dump(),
        )


@router.post("/analyze/sample", response_model=APIResponse)
async def analyze_sample(request: Request):
    try:
        transactions = await asyncio.to_thread(load_sample_transactions)

        response_data = await asyncio.to_thread(
            analyze_transactions,
            transactions,
            request.app.state.model,
        )

        return APIResponse(
            success=True,
            data=response_data.model_dump(),
        )

    except (CSVValidationError, FileNotFoundError):
        return JSONResponse(
            status_code=500,
            content=APIResponse(
                success=False,
                error={"message": "Built-in sample dataset is unavailable."},
            ).model_dump(),
        )
