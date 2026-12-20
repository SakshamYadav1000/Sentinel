from fastapi import APIRouter

from app.schemas.common import APIResponse

router = APIRouter()


@router.get("/health", response_model=APIResponse)
def health_check():
    return APIResponse(
        success=True,
        data={"status": "healthy"},
    )
