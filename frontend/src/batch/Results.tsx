
import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  LoaderCircle,
} from 'lucide-react';
import {
  getBatchResults,
  downloadBatchResults,
} from '../api/batch';
import type {
  BatchResultsData,
  PredictionFilter,
} from '../api/batch';
import type { Dataset } from './data';

interface ResultsProps {
  dataset: Dataset;
  resultId: string;
}

type Filter = 'All' | 'Fraudulent' | 'Legitimate';

const PAGE_SIZE = 10;

export function Results({ dataset, resultId }: ResultsProps) {
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BatchResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadResults = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await getBatchResults(
          resultId,
          page,
          PAGE_SIZE,
          filter.toLowerCase() as PredictionFilter,
          search,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setData(response);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Unable to retrieve analysis results.',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadResults();

    return () => controller.abort();
  }, [resultId, page, filter, search]);

  const handleDownload = async (fraudulentOnly: boolean) => {
    if (downloading) return;

    setDownloading(true);
    setError('');

    try {
      await downloadBatchResults(resultId, fraudulentOnly);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to download the results.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const summary = data?.summary;
  const results = data?.results;
  const items = results?.items ?? [];
  const totalPages = results?.total_pages ?? 1;
  const currentPage = results?.page ?? page;
  const fraudulent = summary?.fraudulent_transactions ?? 0;
  const legitimate = summary?.legitimate_transactions ?? 0;
  const percentage = summary?.predicted_fraud_percentage ?? 0;

  return (
    <>
      <div className="batch-heading">
        <span className="placeholder-label">
          Sentinel / 004 · RESULTS
        </span>
        <h3 className="display-font">Analysis results.</h3>
        <p>
          Review the model-generated classifications for {dataset.name}.
        </p>
      </div>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {loading && !data ? (
        <div className="loading-panel" role="status" aria-live="polite">
          <LoaderCircle className="spinner" size={32} />
          <h3 className="display-font">Retrieving results.</h3>
          <p>Loading predictions from the Sentinel backend.</p>
        </div>
      ) : (
        <>
          {summary && (
            <>
              <div className="result-metrics">
                {[
                  [
                    'Total transactions',
                    summary.total_transactions.toLocaleString(),
                  ],
                  [
                    'Predicted fraudulent',
                    fraudulent.toLocaleString(),
                  ],
                  [
                    'Predicted legitimate',
                    legitimate.toLocaleString(),
                  ],
                  [
                    'Predicted fraud percentage',
                    `${percentage.toFixed(1)}%`,
                  ],
                ].map(([label, value]) => (
                  <div className="metric-card" key={label}>
                    <span>{label}</span>
                    <strong className="technical-font">{value}</strong>
                  </div>
                ))}
              </div>

              <section
                className="distribution"
                aria-label="Classification distribution"
              >
                <h4 className="display-font">
                  Transaction distribution
                </h4>

                <div
                  className="distribution-bar"
                  role="img"
                  aria-label={`${percentage.toFixed(1)}% predicted fraudulent, ${(100 - percentage).toFixed(1)}% predicted legitimate`}
                >
                  <span
                    className="fraud-segment"
                    style={{ width: `${percentage}%` }}
                  />
                  <span
                    className="legit-segment"
                    style={{ width: `${100 - percentage}%` }}
                  />
                </div>

                <div className="distribution-legend">
                  <span>
                    <i className="legend-fraud" />
                    Fraudulent · {fraudulent.toLocaleString()}
                  </span>
                  <span>
                    <i className="legend-legit" />
                    Legitimate · {legitimate.toLocaleString()}
                  </span>
                </div>
              </section>
            </>
          )}

          <div className="preview-table-heading">
            <div>
              <h4 className="display-font">Transaction results</h4>
              <p>
                {results?.total_transactions.toLocaleString() ?? '0'} matching
                transactions
              </p>
            </div>
          </div>

          <div className="result-controls">
            <div
              className="filter-group"
              aria-label="Filter classifications"
            >
              {(['All', 'Fraudulent', 'Legitimate'] as const).map(
                (item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={filter === item}
                    className={filter === item ? 'active' : ''}
                    onClick={() => {
                      setFilter(item);
                      setPage(1);
                    }}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>

            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                inputMode="numeric"
                placeholder="Transaction number"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value.replace(/\D/g, ''));
                  setPage(1);
                }}
                aria-label="Search transaction number"
              />
            </label>
          </div>

          <div
            className="preview-table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Transaction results table"
          >
            <table className="preview-table result-table">
              <thead>
                <tr>
                  <th scope="col">Transaction</th>
                  <th scope="col">Classification</th>
                  <th scope="col">Fraud probability</th>
                </tr>
              </thead>

              <tbody>
                {items.map((row) => {
                  const classification =
                    row.prediction === 1 ? 'Fraudulent' : 'Legitimate';

                  return (
                    <tr key={row.transaction_number}>
                      <td>#{row.transaction_number}</td>
                      <td>
                        <span
                          className={`classification ${classification.toLowerCase()}`}
                        >
                          {classification}
                        </span>
                      </td>
                      <td>
                        {(row.fraud_probability * 100).toFixed(2)}%
                      </td>
                    </tr>
                  );
                })}

                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={3}>No matching transactions.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span>
              Page {currentPage} of {totalPages}
            </span>

            <div>
              <button
                type="button"
                disabled={currentPage <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                type="button"
                disabled={currentPage >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          <div className="download-actions">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownload(false)}
            >
              <Download size={16} />
              Download all results CSV
            </button>

            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownload(true)}
            >
              <Download size={16} />
              Download fraudulent CSV
            </button>
          </div>
        </>
      )}
    </>
  );
}
