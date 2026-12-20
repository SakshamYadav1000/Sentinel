
from pydantic import BaseModel, Field


class BatchSummary(BaseModel):
    total_transactions: int
    fraudulent_transactions: int
    legitimate_transactions: int
    predicted_fraud_percentage: float


class TransactionPreview(BaseModel):
    transaction_number: int
    prediction: int
    fraud_probability: float = Field(ge=0, le=1)


class BatchAnalysisData(BaseModel):
    result_id: str
    summary: BatchSummary
    preview: list[TransactionPreview]
