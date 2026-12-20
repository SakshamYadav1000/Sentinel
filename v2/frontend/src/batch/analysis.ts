import type { Dataset, Prediction } from './data';

// Local simulation boundary. Replace with the real API adapter in a later task.
// Scores are illustrative and have no predictive or operational meaning.
export async function runDemoAnalysis(dataset: Dataset): Promise<Prediction[]> {
  await new Promise<void>((resolve) => window.setTimeout(resolve, 700));
  return dataset.rows.map((_, index) => {
    const fraction = ((index + 1) * 37 % 101) / 100;
    const probability = fraction >= 0.87
      ? 0.55 + (fraction - 0.87) * 3.4
      : fraction * 0.43;
    return {
      transaction: index + 1,
      classification: probability >= 0.5 ? 'Fraudulent' : 'Legitimate',
      probability: Number(probability.toFixed(4)),
    };
  });
}

export function downloadPredictions(predictions: Prediction[], fraudulentOnly: boolean): void {
  const selected = fraudulentOnly
    ? predictions.filter((row) => row.classification === 'Fraudulent')
    : predictions;
  const csv = [
    'Transaction,Classification,FraudProbability',
    ...selected.map((row) => `${row.transaction},${row.classification},${row.probability}`),
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fraudulentOnly ? 'sentinel-demo-fraudulent.csv' : 'sentinel-demo-results.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
