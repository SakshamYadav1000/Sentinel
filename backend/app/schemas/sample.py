
from pydantic import BaseModel

from app.schemas.batch import TransactionPreview


class SamplePreviewData(BaseModel):
    total_transactions: int
    columns: list[str]
    transactions: list[dict[str, float]]


class SampleAnalysisData(BaseModel):
    result_id: str
    total_transactions: int
    preview: list[TransactionPreview]
