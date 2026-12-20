
import { requestJson } from './client';

export interface SingleAnalysisData {
  prediction: number;
  classification: 'Fraudulent' | 'Legitimate';
  fraud_probability: number;
  risk_indicator: 'Low' | 'Moderate' | 'High';
  submitted_features: Record<string, number>;
}

export async function analyzeSingle(
  features: Record<string, number>,
): Promise<SingleAnalysisData> {
  return requestJson<SingleAnalysisData>('/analyze/single', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(features),
  });
}
