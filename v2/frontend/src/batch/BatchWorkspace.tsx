
import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  LoaderCircle,
  Upload,
  X,
} from 'lucide-react';
import {
  FEATURE_COLUMNS,
  formatSize,
  MAX_FILE_BYTES,
  readCsv,
} from './data';
import {
  getSamplePreview,
  analyzeBatch,
  analyzeSample,
} from '../api/batch';
import type { Dataset } from './data';
import { Results } from './Results';
import type { BatchStep } from '../navigation';

type Source = 'upload' | 'sample';

const PREVIEW_PAGE_SIZE = 10;

interface BatchWorkspaceProps {
  active: boolean;
  step: BatchStep;
  onBack: () => void;
  onNavigate: (step: 'preview' | 'results') => void;
  onReturn: (step: BatchStep) => void;
}

export function BatchWorkspace({
  active,
  step,
  onBack,
  onNavigate,
  onReturn,
}: BatchWorkspaceProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [source, setSource] = useState<Source>('sample');
  const [file, setFile] = useState<File | null>(null);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);

  const busy = useRef(false);
  const panel = useRef<HTMLDivElement>(null);

  const previewPages = dataset
    ? Math.max(1, Math.ceil(dataset.rows.length / PREVIEW_PAGE_SIZE))
    : 1;

  const currentPreviewPage = Math.min(previewPage, previewPages);
  const previewStartIndex = (currentPreviewPage - 1) * PREVIEW_PAGE_SIZE;

  const previewRows = dataset
    ? dataset.rows.slice(
        previewStartIndex,
        previewStartIndex + PREVIEW_PAGE_SIZE,
      )
    : [];

  const previewEndIndex = dataset
    ? Math.min(previewStartIndex + PREVIEW_PAGE_SIZE, dataset.rows.length)
    : 0;

  useEffect(() => {
    if (active) panel.current?.focus();
  }, [active, step, analyzing]);

  const chooseFile = (next: File | undefined) => {
    if (!next || busy.current) return;

    setError('');
    setFile(null);
    setResultId(null);

    if (!next.name.toLowerCase().endsWith('.csv')) {
      setError('Choose a file with a .csv extension.');
      return;
    }

    if (next.size > MAX_FILE_BYTES) {
      setError('CSV exceeds the 50 MB file limit.');
      return;
    }

    setFile(next);
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);

    if (event.dataTransfer.files.length > 1) {
      setError('Choose one CSV file at a time.');
      return;
    }

    chooseFile(event.dataTransfer.files[0]);
  };

  const preview = async () => {
    if (busy.current || (source === 'upload' && !file)) return;

    busy.current = true;
    setReading(true);
    setError('');

    try {
      const next =
        source === 'sample'
          ? await getSamplePreview()
          : await readCsv(file!);

      setDataset(next);
      setResultId(null);
      setPreviewPage(1);
      onNavigate('preview');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to read this CSV.',
      );
    } finally {
      busy.current = false;
      setReading(false);
    }
  };

  const analyze = async () => {
    if (!dataset || busy.current) return;

    busy.current = true;
    setError('');
    setAnalyzing(true);

    try {
      const response =
        dataset.source === 'sample'
          ? await analyzeSample()
          : file
            ? await analyzeBatch(file)
            : null;

      if (!response) {
        throw new Error('The uploaded CSV file is unavailable.');
      }

      setResultId(response.result_id);
      onNavigate('results');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Analysis could not be completed. Please try again.',
      );
    } finally {
      busy.current = false;
      setAnalyzing(false);
    }
  };

  return (
    <div
      className="batch-panel glass-surface"
      ref={panel}
      tabIndex={-1}
      role="region"
      aria-label="Batch analysis workspace"
    >
      {step === 'prepare' && (
        <>
          <button
            className="back-button"
            type="button"
            onClick={onBack}
            disabled={reading}
          >
            <ArrowLeft size={16} /> Back to methods
          </button>

          <div className="batch-heading">
            <span className="placeholder-label">
              Sentinel / 002 · BATCH ANALYSIS
            </span>
            <h3 className="display-font">Prepare your dataset.</h3>
            <p>
              Upload transaction data or explore the workflow with the
              built-in sample dataset.
            </p>
          </div>

          <div className="source-tabs" aria-label="Dataset source">
            <button
              type="button"
              aria-pressed={source === 'upload'}
              className={`source-tab ${source === 'upload' ? 'active' : ''}`}
              disabled={reading}
              onClick={() => {
                setSource('upload');
                setError('');
              }}
            >
              <Upload size={16} /> Upload CSV
            </button>

            <button
              type="button"
              aria-pressed={source === 'sample'}
              className={`source-tab ${source === 'sample' ? 'active' : ''}`}
              disabled={reading}
              onClick={() => {
                setSource('sample');
                setError('');
              }}
            >
              <FileSpreadsheet size={16} /> Sample dataset
            </button>
          </div>

          <div className="source-content">
            {source === 'upload' ? (
              <>
                <label
                  className={`upload-zone ${dragging ? 'dragging' : ''}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                >
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    disabled={reading}
                    onChange={(event) => {
                      chooseFile(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />

                  <span className="upload-icon">
                    <Upload size={25} />
                  </span>

                  <strong>
                    {file
                      ? 'Choose a different CSV'
                      : 'Drop your CSV here or browse'}
                  </strong>

                  <span>
                    CSV format · Up to 50 MB · 100,000 transactions
                  </span>
                </label>

                {file && (
                  <div className="selected-file">
                    <FileSpreadsheet size={19} />

                    <div>
                      <strong>{file.name}</strong>
                      <span>{formatSize(file.size)}</span>
                    </div>

                    <button
                      type="button"
                      className="remove-file-button"
                      disabled={reading}
                      aria-label="Remove selected file"
                      onClick={() => {
                        setFile(null);
                        setResultId(null);
                        setError('');
                      }}
                    >
                      <X size={17} />
                    </button>
                  </div>
                )}

                <p className="upload-guidance">
                  Use a header row with exactly 30 numerical features, Time,
                  V1–V28 and Amount. Column order may vary. Exclude Class and
                  other columns. Values must be finite numbers.
                </p>
              </>
            ) : (
              <>
                <div className="sample-dataset-card">
                  <div className="sample-card-icon">
                    <FileSpreadsheet size={24} />
                  </div>

                  <div className="sample-card-info">
                    <span className="method-category">
                      BUILT-IN SAMPLE DATASET
                    </span>
                    <h4 className="display-font">Sample transactions</h4>
                    <p>
                      A backend-provided dataset containing transaction
                      feature values. No classification labels are exposed
                      in the preview.
                    </p>
                  </div>

                  <span className="sample-count">100 ROWS</span>
                </div>

                <div className="sample-notice">
                  <Check size={16} /> 100 transactions · 30 numerical
                  features · No labels
                </div>
              </>
            )}
          </div>

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <div className="batch-footer">
            <span className="selection-note">
              {source === 'sample'
                ? 'BUILT-IN SAMPLE DATA'
                : 'CSV DATA SOURCE'}
            </span>

            <button
              className="continue-button"
              type="button"
              disabled={reading || (source === 'upload' && !file)}
              onClick={() => void preview()}
            >
              {reading ? 'Reading CSV…' : 'Preview dataset'}
              <ArrowRight size={17} />
            </button>
          </div>
        </>
      )}

      {step === 'preview' && !analyzing && dataset && (
        <>
          <button
            className="back-button"
            type="button"
            onClick={() => {
              setError('');
              onReturn('prepare');
            }}
          >
            <ArrowLeft size={16} /> Back to dataset selection
          </button>

          <div className="preview-heading">
            <div>
              <span className="placeholder-label">
                Sentinel / 003 · DATASET PREVIEW
              </span>
              <h3 className="display-font">Inspect your data.</h3>
              <p>
                Review the transaction features before continuing to
                analysis.
              </p>
            </div>

            <span className="preview-status">
              <span className="selection-status-dot" /> READY FOR REVIEW
            </span>
          </div>

          {dataset.source === 'sample' && (
            <div className="demo-notice">
              Built-in sample dataset · Actual transaction feature values
              supplied by the backend.
            </div>
          )}

          <div className="dataset-summary">
            {[
              ['DATASET', dataset.name],
              ['TRANSACTIONS', dataset.rows.length.toLocaleString()],
              ['FEATURES', '30'],
              [
                'SIZE',
                dataset.size === null
                  ? 'Not applicable'
                  : formatSize(dataset.size),
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong title={value}>{value}</strong>
              </div>
            ))}
          </div>

          <div className="preview-table-heading">
            <div>
              <h4 className="display-font">Transaction data</h4>
              <p>
                Showing {previewStartIndex + 1}–{previewEndIndex} of{' '}
                {dataset.rows.length.toLocaleString()} transactions · Scroll
                horizontally for all features
              </p>
            </div>

            <span>30 FEATURES</span>
          </div>

          <div
            className="preview-table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Dataset feature preview"
          >
            <table className="preview-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  {FEATURE_COLUMNS.map((column) => (
                    <th scope="col" key={column}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {previewRows.map((row, index) => (
                  <tr key={previewStartIndex + index}>
                    <td>{previewStartIndex + index + 1}</td>
                    {row.map((value, column) => (
                      <td key={column}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {previewPages > 1 && (
            <div className="pagination">
              <span>
                Page {currentPreviewPage} of {previewPages}
              </span>

              <div>
                <button
                  type="button"
                  disabled={currentPreviewPage <= 1}
                  onClick={() =>
                    setPreviewPage((page) => Math.max(1, page - 1))
                  }
                  aria-label="Previous preview page"
                >
                  <ChevronLeft size={17} />
                </button>

                <button
                  type="button"
                  disabled={currentPreviewPage >= previewPages}
                  onClick={() =>
                    setPreviewPage((page) =>
                      Math.min(previewPages, page + 1),
                    )
                  }
                  aria-label="Next preview page"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <p className="preview-disclaimer">
            Review the feature values before submitting the dataset for
            analysis.
          </p>

          <div className="batch-footer">
            <span className="selection-note">
              DATA REVIEW · STEP 02 OF 03
            </span>

            <button
              className="continue-button"
              type="button"
              onClick={() => void analyze()}
            >
              Continue to Analysis <ArrowRight size={17} />
            </button>
          </div>
        </>
      )}

      {step === 'preview' && analyzing && (
        <div className="loading-panel" role="status" aria-live="polite">
          <LoaderCircle className="spinner" size={32} />
          <h3 className="display-font">Analyzing transactions.</h3>
          <p>
            Processing{' '}
            {dataset?.rows.length.toLocaleString()} transactions.
          </p>
        </div>
      )}

      {step === 'results' && dataset && (
        <>
          <div className="results-navigation">
            <button
              className="back-button"
              type="button"
              onClick={() => onReturn('preview')}
            >
              <ArrowLeft size={16} /> Back to dataset preview
            </button>

            <button
              className="back-button"
              type="button"
              onClick={() => {
                setError('');
                setResultId(null);
                onReturn('prepare');
              }}
            >
              Start another analysis
            </button>
          </div>

          {resultId && (
            <Results dataset={dataset} resultId={resultId} />
          )}
        </>
      )}
    </div>
  );
}
