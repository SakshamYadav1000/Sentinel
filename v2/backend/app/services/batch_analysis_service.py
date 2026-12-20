
import pandas as pd

from app.ml.model_service import predict_transactions
from app.schemas.batch import (
    BatchAnalysisData,
    BatchSummary,
    TransactionPreview,
)
from app.services.result_storage import result_storage


def analyze_transactions(transactions: pd.DataFrame, model) -> BatchAnalysisData:
    predictions = predict_transactions(model, transactions)

    results = transactions.copy()
    results["prediction"] = [
        item["prediction"] for item in predictions
    ]
    results["fraud_probability"] = [
        item["fraud_probability"] for item in predictions
    ]

    total = len(results)
    fraudulent = int((results["prediction"] == 1).sum())
    legitimate = total - fraudulent
    fraud_percentage = (fraudulent / total) * 100

    result_id = result_storage.create_workspace()
    result_storage.save_results(result_id, results)

    preview = [
        TransactionPreview(
            transaction_number=index + 1,
            prediction=item["prediction"],
            fraud_probability=item["fraud_probability"],
        )
        for index, item in enumerate(predictions[:10])
    ]

    return BatchAnalysisData(
        result_id=result_id,
        summary=BatchSummary(
            total_transactions=total,
            fraudulent_transactions=fraudulent,
            legitimate_transactions=legitimate,
            predicted_fraud_percentage=round(fraud_percentage, 2),
        ),
        preview=preview,
    )
