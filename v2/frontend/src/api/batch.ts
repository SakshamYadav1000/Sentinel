
import { getApiUrl, requestJson } from './client';
import { FEATURE_COLUMNS } from '../batch/data';
import type { Dataset } from '../batch/data';

export interface SamplePreviewData {
  total_transactions: number;
  columns: string[];
  transactions: Record<string, number>[];
}

export interface BatchSummary {
  total_transactions: number;
  fraudulent_transactions: number;
  legitimate_transactions: number;
  predicted_fraud_percentage: number;
}

export interface TransactionPrediction {
  transaction_number: number;
  prediction: number;
  fraud_probability: number;
}

export interface BatchAnalysisData {
  result_id: string;
  summary: BatchSummary;
  preview: TransactionPrediction[];
}

export interface ResultsPage {
  result_id: string;
  total_transactions: number;
  page: number;
  page_size: number;
  total_pages: number;
  items: TransactionPrediction[];
}

export interface BatchResultsData {
  result_id: string;
  summary: BatchSummary;
  results: ResultsPage;
}

export type PredictionFilter =
  | 'all'
  | 'fraudulent'
  | 'legitimate';

// const API_BASE_URL =
//   import.meta.env.VITE_API_BASE_URL ??
//   'http://127.0.0.1:8000/api/v1';

export async function getSamplePreview(): Promise<Dataset> {
  const data = await requestJson<SamplePreviewData>('/sample/preview');

  if (
    data.columns.length !== FEATURE_COLUMNS.length ||
    !FEATURE_COLUMNS.every((column) => data.columns.includes(column))
  ) {
    throw new Error(
      'The sample dataset has an unexpected feature structure.',
    );
  }

  if (data.transactions.length !== data.total_transactions) {
    throw new Error(
      'The sample dataset returned an inconsistent transaction count.',
    );
  }

  return {
    name: 'Sentinel sample dataset',
    size: null,
    source: 'sample',
    rows: data.transactions.map((transaction) =>
      FEATURE_COLUMNS.map((column) => {
        const value = transaction[column];

        if (typeof value !== 'number' || !Number.isFinite(value)) {
          throw new Error(
            `Invalid numerical value in feature ${column}.`,
          );
        }

        return value;
      }),
    ),
  };
}

export async function analyzeSample(): Promise<BatchAnalysisData> {
  return requestJson<BatchAnalysisData>('/analyze/sample', {
    method: 'POST',
  });
}

export async function analyzeBatch(
  file: File,
): Promise<BatchAnalysisData> {
  const formData = new FormData();
  formData.append('file', file);

  return requestJson<BatchAnalysisData>('/analyze/batch', {
    method: 'POST',
    body: formData,
  });
}

export async function getBatchResults(
  resultId: string,
  page: number,
  pageSize: number,
  filter: PredictionFilter,
  search: string,
  signal?: AbortSignal,
): Promise<BatchResultsData> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    prediction_filter: filter,
  });

  if (search.trim()) {
    params.set('search', search.trim());
  }

  return requestJson<BatchResultsData>(
    `/results/${encodeURIComponent(resultId)}?${params.toString()}`,
    { signal },
  );
}

export async function downloadBatchResults(
  resultId: string,
  fraudulentOnly: boolean,
): Promise<void> {
  const suffix = fraudulentOnly
    ? '/download/fraud'
    : '/download';

  const url = getApiUrl(
  `/results/${encodeURIComponent(resultId)}${suffix}`,
);

  let response: Response;

  try {
    response = await fetch(url);
  } catch {
    throw new Error(
      'Cannot connect to the Sentinel backend. Check that the backend is running.',
    );
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);

    if (
      typeof body === 'object' &&
      body !== null &&
      'detail' in body &&
      typeof body.detail === 'string'
    ) {
      throw new Error(body.detail);
    }

    throw new Error('The results CSV could not be downloaded.');
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = objectUrl;
  link.download = fraudulentOnly
    ? 'sentinel_fraud_results.csv'
    : 'sentinel_full_results.csv';

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
