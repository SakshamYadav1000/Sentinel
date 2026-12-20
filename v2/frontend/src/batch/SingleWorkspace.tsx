
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, LoaderCircle } from 'lucide-react';
import { FEATURE_COLUMNS } from './data';
import { analyzeSingle } from '../api/single';
import type { SingleAnalysisData } from '../api/single';
import { SingleResults } from './SingleResults';
import type { SingleStep } from '../navigation';
import './SingleWorkspace.css';

interface SingleWorkspaceProps {
  active: boolean;
  step: SingleStep;
  onBack: () => void;
  onResults: () => void;
  onInput: () => void;
}

export function SingleWorkspace({
  active,
  step,
  onBack,
  onResults,
  onInput,
}: SingleWorkspaceProps) {
  const [values, setValues] = useState<string[]>(
    () => FEATURE_COLUMNS.map(() => ''),
  );

  const [result, setResult] = useState<SingleAnalysisData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const busy = useRef(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (active) panel.current?.focus();
  }, [active, step]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (busy.current) return;

    if (
      values.some(
        (value) =>
          !value.trim() || !Number.isFinite(Number(value)),
      )
    ) {
      setError('Enter a finite number for every feature.');
      return;
    }

    const features = Object.fromEntries(
      FEATURE_COLUMNS.map((column, index) => [
        column,
        Number(values[index]),
      ]),
    );

    busy.current = true;
    setLoading(true);
    setError('');

    try {
      const response = await analyzeSingle(features);

      setResult(response);
      onResults();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Analysis could not be completed. Please try again.',
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const renderField = (index: number) => {
    const column = FEATURE_COLUMNS[index];

    return (
      <label key={column} className="single-field">
        <span>{column}</span>
        <input
          type="number"
          step="any"
          required
          value={values[index]}
          disabled={loading}
          onChange={(event) =>
            setValues((current) =>
              current.map((value, i) =>
                i === index ? event.target.value : value,
              ),
            )
          }
        />
      </label>
    );
  };

  return (
    <div
      className="batch-panel glass-surface single-workspace"
      ref={panel}
      tabIndex={-1}
      aria-label="Single analysis workspace"
      role="region"
    >
      <button
        className="back-button"
        type="button"
        onClick={step === 'results' ? onInput : onBack}
        disabled={loading}
      >
        <ArrowLeft size={16} />
        {step === 'results' ? 'Back to input' : 'Back to methods'}
      </button>

      {step === 'results' && result ? (
        <div className="single-results">
          <SingleResults result={result} />
        </div>
      ) : (
        <>
          <div className="batch-heading single-heading">
            <span className="placeholder-label">
              Sentinel / SINGLE TRANSACTION
            </span>
            <h3 className="display-font">
              Enter transaction features.
            </h3>
            <p>
              Provide the 30 numerical features for analysis by the
              Sentinel fraud detection model.
            </p>
          </div>

          <form onSubmit={(event) => void submit(event)}>
            <fieldset className="single-section">
              <legend className="single-section-title display-font">
                Time and amount
              </legend>
              <p className="single-section-description">
                Enter the two named numerical features.
              </p>

              <div className="single-primary-grid">
                {renderField(0)}
                {renderField(FEATURE_COLUMNS.length - 1)}
              </div>
            </fieldset>

            <fieldset className="single-section">
              <legend className="single-section-title display-font">
                Anonymized features
              </legend>
              <p className="single-section-description">
                V1–V28 are numerical model features. Their individual
                meanings are anonymized.
              </p>

              <div className="single-feature-grid">
                {FEATURE_COLUMNS.slice(1, -1).map((_, index) =>
                  renderField(index + 1),
                )}
              </div>
            </fieldset>

            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}

            <div className="batch-footer single-footer">
              <span className="selection-note">
                MODEL INFERENCE
              </span>

              <button
                className="continue-button"
                disabled={loading}
                type="submit"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="spinner" size={17} />
                    Analyzing…
                  </>
                ) : (
                  <>
                    Analyze transaction <ArrowRight size={17} />
                  </>
                )}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
