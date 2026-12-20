
import asyncio
import math

import pandas as pd
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from app.schemas.common import APIResponse
from app.schemas.results import (
    ResultData,
    ResultSummary,
    ResultsPage,
    TransactionResult,
)
from app.services.result_storage import (
    ResultNotFoundError,
    result_storage,
)


router = APIRouter()


@router.get("/results/{result_id}", response_model=APIResponse)
async def get_results(
    result_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    prediction_filter: str = Query("all", pattern="^(all|fraudulent|legitimate)$"),
    search: str | None = Query(None, max_length=30),
):
    try:
        file_path = result_storage.get_file(result_id, "results.csv")

        results = await asyncio.to_thread(pd.read_csv, file_path)

        if prediction_filter == "fraudulent":
            results = results[results["prediction"] == 1]
        elif prediction_filter == "legitimate":
            results = results[results["prediction"] == 0]

        if search:
            if not search.isdigit():
                raise HTTPException(
                    status_code=400,
                    detail="Search must be a transaction number.",
                )

            transaction_number = int(search)

            if transaction_number < 1:
                raise HTTPException(
                    status_code=400,
                    detail="Transaction number must be positive.",
                )

            results = results[
                (results.index + 1) == transaction_number
            ]

        total_filtered = len(results)
        total_pages = math.ceil(total_filtered / page_size)

        start = (page - 1) * page_size
        end = start + page_size

        page_results = results.iloc[start:end]

        items = [
            TransactionResult(
                transaction_number=int(index + 1),
                prediction=int(row["prediction"]),
                fraud_probability=float(row["fraud_probability"]),
            )
            for index, row in page_results.iterrows()
        ]

        # Calculate summary statistics from the complete dataset,
        # not from the filtered or paginated results.
        full_results = await asyncio.to_thread(pd.read_csv, file_path)

        total = len(full_results)
        fraudulent = int((full_results["prediction"] == 1).sum())
        legitimate = total - fraudulent

        data = ResultData(
            result_id=result_id,
            summary=ResultSummary(
                total_transactions=total,
                fraudulent_transactions=fraudulent,
                legitimate_transactions=legitimate,
                predicted_fraud_percentage=round(
                    (fraudulent / total) * 100, 2
                ) if total else 0.0,
            ),
            results=ResultsPage(
                result_id=result_id,
                total_transactions=total_filtered,
                page=page,
                page_size=page_size,
                total_pages=total_pages,
                items=items,
            ),
        )

        return APIResponse(
            success=True,
            data=data.model_dump(),
        )

    except ResultNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Analysis result not found or expired.",
        )


@router.get("/results/{result_id}/download")
async def download_full_results(result_id: str):
    try:
        file_path = result_storage.get_file(result_id, "results.csv")

        return FileResponse(
            path=file_path,
            media_type="text/csv",
            filename="sentinel_full_results.csv",
        )

    except ResultNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Analysis result not found or expired.",
        )


@router.get("/results/{result_id}/download/fraud")
async def download_fraud_results(result_id: str):
    try:
        file_path = result_storage.get_file(result_id, "fraud_only.csv")

        return FileResponse(
            path=file_path,
            media_type="text/csv",
            filename="sentinel_fraud_results.csv",
        )

    except ResultNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Analysis result not found or expired.",
        )
