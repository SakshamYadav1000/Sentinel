
from pydantic import BaseModel, Field


class TransactionResult(BaseModel):
    transaction_number: int
    prediction: int
    fraud_probability: float = Field(ge=0, le=1)


class ResultsPage(BaseModel):
    result_id: str
    total_transactions: int
    page: int
    page_size: int
    total_pages: int
    items: list[TransactionResult]


class ResultSummary(BaseModel):
    total_transactions: int
    fraudulent_transactions: int
    legitimate_transactions: int
    predicted_fraud_percentage: float


class ResultData(BaseModel):
    result_id: str
    summary: ResultSummary
    results: ResultsPage
