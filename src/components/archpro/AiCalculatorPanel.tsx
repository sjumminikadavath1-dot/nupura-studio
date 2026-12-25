import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import {
  AI_EXAMPLE_PROMPTS,
  parseAiPrompt,
  type AiParsedResult,
} from '../../lib/aiCalcParser';

export function AiCalculatorPanel() {
  const [prompt, setPrompt] = useState('2000 sqft luxury house cost');
  const [result, setResult] = useState<AiParsedResult | null>(() =>
    parseAiPrompt('2000 sqft luxury house cost'),
  );

  const run = (value: string) => {
    setPrompt(value);
    setResult(parseAiPrompt(value));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setResult(parseAiPrompt(prompt));
  };

  return (
    <div className="tool-detail-grid" style={{ paddingBottom: '2rem' }}>
      <div className="tool-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Sparkles size={16} strokeWidth={1.6} className="text-brass" />
          <h2 className="display" style={{ fontSize: '1.85rem' }}>AI Calculator</h2>
        </div>
        <p style={{ marginTop: '0.45rem', fontSize: '0.92rem', color: 'var(--muted-foreground)' }}>
          Describe your requirement in plain words — runs instantly on-device with zero external redirect.
        </p>

        <form onSubmit={onSubmit} style={{ marginTop: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <input
            type="text"
            className="input-box"
            style={{ flex: '1 1 260px' }}
            placeholder="e.g. 2000 sqft luxury house cost"
            aria-label="Describe calculation"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button type="submit" className="btn-brass">
            Estimate
          </button>
        </form>

        <div style={{ marginTop: '1.75rem' }}>
          <p className="eyebrow text-muted">Try an example</p>
          <div className="filter-tabs" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
            {AI_EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                className={`filter-tab ${prompt === ex ? 'active' : ''}`}
                style={{ height: 'auto', padding: '0.5rem 0.8rem', textTransform: 'none', letterSpacing: '0.02em', fontSize: '0.82rem' }}
                onClick={() => run(ex)}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="tool-result-panel" aria-live="polite">
        {result ? (
          <>
            <p className="eyebrow text-brass">{result.title}</p>
            <p className="result-primary">{result.output.primaryValue}</p>
            <p style={{ marginTop: '0.4rem', color: 'var(--muted-foreground)' }}>
              {result.output.primaryLabel}
            </p>
            <p className="callout-brass" style={{ marginTop: '1.1rem' }}>
              {result.summary}
            </p>

            <dl className="result-dl">
              {result.output.rows.map((r) => (
                <div key={r.label} className="result-dl-row">
                  <dt>{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>

            <div className="tool-actions-row">
              <Link to={`/tools/${result.slug}`} className="btn-brass">
                <span>Review &amp; edit inputs</span>
                <ArrowUpRight size={14} strokeWidth={1.6} />
              </Link>
            </div>
          </>
        ) : (
          <p className="text-muted">Enter a short prompt to calculate instantly.</p>
        )}
      </aside>
    </div>
  );
}
