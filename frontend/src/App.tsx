import { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowRight, Check, FileSpreadsheet, Moon, ScanSearch, ShieldCheck, Sun,
} from 'lucide-react';
import { BatchWorkspace } from './batch/BatchWorkspace';
import { SingleWorkspace } from './batch/SingleWorkspace';
import { useAppNavigation } from './navigation';
import './App.css';

type AnalysisMethod = 'batch' | 'single';

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { route, navigate, returnTo } = useAppNavigation();
  const screen = route.screen;
  const selectedMethod: AnalysisMethod | null = screen === 'methods' ? null : screen;
  const [visitedBatch, setVisitedBatch] = useState(false);
  const [visitedSingle, setVisitedSingle] = useState(false);
  const methodHeading = useRef<HTMLHeadingElement>(null);
  const previousScreen = useRef<typeof screen>('methods');

  useEffect(() => {
    if (screen === 'methods' && previousScreen.current !== 'methods') {
      methodHeading.current?.focus();
    }
    previousScreen.current = screen;
  }, [screen]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const openMethod = (method: AnalysisMethod) => {
    if (method === 'batch') {
      setVisitedBatch(true);
      navigate({ screen: 'batch', step: 'prepare' });
    } else {
      setVisitedSingle(true);
      navigate({ screen: 'single', step: 'input' });
    }
  };

  const toggleTheme = () => setTheme((current) => current === 'light' ? 'dark' : 'light');
  const goToMethods = () => {
    returnTo({ screen: 'methods' });
  };

  return (
    <div className={`app-shell ${screen !== 'methods' ? 'workspace-active' : ''}`}>
      <header className="topbar">
        <button
          className="brand"
          type="button"
          aria-label="Sentinel home"
          onClick={goToMethods}
        >
          <span className="brand-mark">
            <ShieldCheck size={21} strokeWidth={1.8} />
          </span>
          <span className="brand-name">
            Sentinel<span>.</span>
          </span>
        </button>

        <div className="topbar-right">
          <div className="system-status">
            <span className="status-dot" />
            <span>Frontend workspace</span>
          </div>

          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="intro-section">
          <div className="intro-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              INTELLIGENCE & ANALYSIS
            </div>

            <h1 className="display-font">
              See beyond
              <br />
              {' '}the <span className="heading-accent">transaction.</span>
            </h1>

            <p className="intro-description">
              An analytical environment for examining transaction
              patterns and identifying potential fraudulent activity.
            </p>
          </div>

          <div className="intro-aside">
            <div className="aside-index">01 / OVERVIEW</div>
            <div className="aside-rule" />
            <p>
              Precision in analysis.
              <br />
              Clarity in every result.
            </p>
          </div>
        </section>

        <section className="workspace-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">YOUR WORKSPACE</span>
              <h2 className="display-font">Analysis workspace</h2>
            </div>

            <div className="workspace-indicator">
              <Activity size={15} strokeWidth={1.8} />
              <span>DEMO MODE</span>
            </div>
          </div>

          {screen === 'methods' && (
            <div className="analysis-panel glass-surface">
              <div className="analysis-panel-heading">
                <div>
                  <span className="placeholder-label">Sentinel / 001</span>
                  <h3 className="display-font" ref={methodHeading} tabIndex={-1}>
                    Choose your analysis method.
                  </h3>
                  <p>
                    Select how you want to examine transaction data.
                    Choose a batch or enter one transaction at a time.
                  </p>
                </div>

                <span className="method-count">02 METHODS</span>
              </div>

              <div className="method-grid">
                <button
                  type="button"
                  className={`method-card ${selectedMethod === 'batch' ? 'selected' : ''}`}
                  onClick={() => openMethod('batch')}
                  aria-pressed={selectedMethod === 'batch'}
                >
                  <div className="method-card-top">
                    <span className="method-icon">
                      <FileSpreadsheet size={24} strokeWidth={1.5} />
                    </span>
                    <span className="method-number">01</span>
                  </div>

                  <div className="method-card-content">
                    <span className="method-category">
                      MULTIPLE TRANSACTIONS
                    </span>
                    <h4 className="display-font">Batch Analysis</h4>
                    <p>
                      Examine multiple transactions together using
                      a CSV file or the built-in demonstration dataset.
                    </p>
                  </div>

                  <div className="method-card-bottom">
                    <span>CSV INPUT · BULK PREDICTION</span>
                    <span className="method-arrow">
                      <ArrowRight size={17} />
                    </span>
                  </div>

                  {selectedMethod === 'batch' && (
                    <span className="selection-check">
                      <Check size={14} />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className={`method-card ${selectedMethod === 'single' ? 'selected' : ''}`}
                  onClick={() => openMethod('single')}
                  aria-pressed={selectedMethod === 'single'}
                >
                  <div className="method-card-top">
                    <span className="method-icon">
                      <ScanSearch size={24} strokeWidth={1.5} />
                    </span>
                    <span className="method-number">02</span>
                  </div>

                  <div className="method-card-content">
                    <span className="method-category">
                      INDIVIDUAL TRANSACTION
                    </span>
                    <h4 className="display-font">Single Transaction</h4>
                    <p>
                      Enter the 30 numerical model features manually
                      and evaluate an individual transaction.
                    </p>
                  </div>

                  <div className="method-card-bottom">
                    <span>MANUAL INPUT · SINGLE PREDICTION</span>
                    <span className="method-arrow">
                      <ArrowRight size={17} />
                    </span>
                  </div>

                  {selectedMethod === 'single' && (
                    <span className="selection-check">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              </div>

              <div className="method-selection-footer">
                <div className="selection-description" aria-live="polite">
                  {selectedMethod ? (
                    <>
                      <span className="selection-status-dot" />
                      <span>
                        {selectedMethod === 'batch'
                          ? 'Batch Analysis selected'
                          : 'Single Transaction Analysis selected'}
                      </span>
                    </>
                  ) : (
                    <span>Select a method to begin.</span>
                  )}
                </div>

                <span className="selection-note">
                  DEMO MODE · LOCAL WORKSPACE
                </span>
              </div>
            </div>
          )}


          {visitedBatch && <div hidden={screen !== 'batch'}>
            <BatchWorkspace
              active={screen === 'batch'}
              step={route.screen === 'batch' ? route.step : 'prepare'}
              onBack={goToMethods}
              onNavigate={(step) => navigate({ screen: 'batch', step }, {
                screen: 'batch', step: step === 'preview' ? 'prepare' : 'preview',
              })}
              onReturn={(step) => returnTo({ screen: 'batch', step })}
            />
          </div>}
          {visitedSingle && <div hidden={screen !== 'single'}>
            <SingleWorkspace
              active={screen === 'single'}
              step={route.screen === 'single' ? route.step : 'input'}
              onBack={goToMethods}
              onResults={() => navigate({ screen: 'single', step: 'results' }, { screen: 'single', step: 'input' })}
              onInput={() => returnTo({ screen: 'single', step: 'input' })}
            />
          </div>}
        </section>

        <footer className="app-footer">
          <span>Sentinel © 2026</span>
          <span>TRANSACTION INTELLIGENCE</span>
          <span>BUILT FOR CLARITY.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
