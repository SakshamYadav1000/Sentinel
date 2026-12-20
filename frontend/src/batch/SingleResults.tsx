
import { FEATURE_COLUMNS } from './data';
import type { SingleAnalysisData } from '../api/single';

interface SingleResultsProps {
  result: SingleAnalysisData;
}

export function SingleResults({ result }: SingleResultsProps) {
  const percentage = result.fraud_probability * 100;

  return (
    <>
      <div className="batch-heading">
        <span className="placeholder-label">
          Sentinel / SINGLE · RESULTS
        </span>
        <h3 className="display-font">Analysis results.</h3>
        <p>
          The model has completed inference on the submitted transaction.
        </p>
      </div>

      <div className="demo-notice" role="note">
        Model output · This is a prediction, not confirmation that a
        transaction is fraudulent or legitimate.
      </div>

      <div className="result-metrics">
        <div className="metric-card">
          <span>Classification</span>
          <strong
            className={`classification ${result.classification.toLowerCase()}`}
          >
            {result.classification}
          </strong>
        </div>

        <div className="metric-card">
          <span>Fraud probability</span>
          <strong className="technical-font">
            {percentage.toFixed(2)}%
          </strong>
        </div>

        <div className="metric-card">
          <span>Risk indicator</span>
          <strong>{result.risk_indicator}</strong>
        </div>
      </div>

      <section className="distribution" aria-label="Fraud probability">
        <h4 className="display-font">Model probability</h4>

        <div
          className="distribution-bar"
          role="img"
          aria-label={`Fraud probability ${percentage.toFixed(2)} percent`}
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
          <span>Fraud probability · {percentage.toFixed(2)}%</span>
          <span>Legitimate probability · {(100 - percentage).toFixed(2)}%</span>
        </div>
      </section>

      <div className="preview-table-heading">
        <div>
          <h4 className="display-font">Submitted features</h4>
          <p>Values received and evaluated by the backend model.</p>
        </div>
      </div>

      <div
        className="preview-table-wrap"
        tabIndex={0}
        role="region"
        aria-label="Submitted transaction features"
      >
        <table className="preview-table result-table">
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Submitted value</th>
            </tr>
          </thead>

          <tbody>
            {FEATURE_COLUMNS.map((column) => (
              <tr key={column}>
                <td>{column}</td>
                <td className="technical-font">
                  {result.submitted_features[column] ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
