
import asyncio

from fastapi import APIRouter, File, Request, UploadFile
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.schemas.common import APIResponse
from app.services.batch_analysis_service import analyze_transactions
from app.services.csv_service import CSVValidationError, validate_csv


router = APIRouter()


@router.post("/analyze/batch", response_model=APIResponse)
async def analyze_batch(
    request: Request,
    file: UploadFile = File(...),
):
    try:
        if not file.filename or not file.filename.lower().endswith(".csv"):
            return JSONResponse(
                status_code=400,
                content=APIResponse(
                    success=False,
                    error={"message": "Please upload a CSV file."},
                ).model_dump(),
            )

        file_content = await file.read(settings.max_upload_size + 1)

        if len(file_content) > settings.max_upload_size:
            return JSONResponse(
                status_code=413,
                content=APIResponse(
                    success=False,
                    error={
                        "message": "File exceeds the 50 MB upload limit."
                    },
                ).model_dump(),
            )

        transactions = validate_csv(file_content)

        response_data = await asyncio.to_thread(
            analyze_transactions,
            transactions,
            request.app.state.model,
        )

        return APIResponse(
            success=True,
            data=response_data.model_dump(),
        )

    except CSVValidationError as exc:
        return JSONResponse(
            status_code=400,
            content=APIResponse(
                success=False,
                error={"message": str(exc)},
            ).model_dump(),
        )

    finally:
        await file.close()
