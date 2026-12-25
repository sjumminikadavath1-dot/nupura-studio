import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Check, Copy, Download, Printer, RotateCcw } from 'lucide-react';
import { getCalculatorBySlug } from '../data/calculators';
import { addSavedEstimate } from '../lib/archproStorage';
import { getToolIcon } from '../lib/toolIcons';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { QuietSelect } from '../components/QuietSelect';

export function ToolDetailPage() {
  const { slug } = useParams();
  const calc = getCalculatorBySlug(slug);

  useDocumentMeta(
    calc
      ? `${calc.title} — ArchPro tools | .nupura`
      : 'Calculator not found — ArchPro tools | .nupura',
    calc?.description || 'Architecture and construction calculator.',
  );

  const defaults = useMemo(() => {
    const out: Record<string, string | number> = {};
    calc?.fields.forEach((f) => {
      out[f.key] = f.defaultValue;
    });
    return out;
  }, [calc]);

  const [values, setValues] = useState<Record<string, string | number>>(defaults);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Reset form values cleanly whenever navigating between different calculator slugs
  useEffect(() => {
    setValues(defaults);
    setCopied(false);
    setSavedNotice(false);
  }, [slug, defaults]);

  // Sync defaults when navigating between calculator slugs
  const currentValues = useMemo(() => {
    const merged: Record<string, string | number> = { ...defaults };
    Object.keys(defaults).forEach((k) => {
      if (values[k] !== undefined) merged[k] = values[k];
    });
    return merged;
  }, [defaults, values]);

  if (!calc) {
    return (
      <section className="container-editorial page-hero" style={{ minHeight: '60svh' }}>
        <p className="eyebrow text-brass">ArchPro tools</p>
        <h1 className="display heading-xl" style={{ marginTop: '0.85rem' }}>
          Calculator not found.
        </h1>
        <div style={{ marginTop: '2rem' }}>
          <Link to="/tools" className="btn-brass">
            Browse all calculators
          </Link>
        </div>
      </section>
    );
  }

  const output = calc.compute(currentValues);

  const handleReset = () => {
    setValues(defaults);
  };

  const handleCopy = async () => {
    const summary = [
      `${calc.title} — ${output.primaryValue} (${output.primaryLabel})`,
      ...output.rows.map((r) => `${r.label}: ${r.value}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  const handleExportCsv = () => {
    const lines = [
      ['Metric', 'Value'],
      [output.primaryLabel, output.primaryValue],
      ...output.rows.map((r) => [r.label, r.value]),
    ];
    const csv = lines
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nupura-${calc.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container-editorial">
      <div className="page-hero" style={{ paddingBottom: '2.5rem' }}>
        <Link to="/tools" className="eyebrow link-quiet text-muted back-link">
          <ArrowLeft size={13} strokeWidth={1.6} aria-hidden="true" />
          <span>All calculators</span>
        </Link>

        {(() => {
          const ToolIcon = getToolIcon(calc.slug);
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', marginTop: '2rem' }}>
              <span className="tool-icon-box tool-icon-box-lg" aria-hidden="true">
                <ToolIcon size={22} strokeWidth={1.45} />
              </span>
              <div>
                <p className="eyebrow text-brass">{calc.categoryLabel}</p>
                <h1 className="display heading-xl" style={{ marginTop: '0.35rem' }}>
                  {calc.title}
                </h1>
              </div>
            </div>
          );
        })()}
        <p className="lead-copy" style={{ maxWidth: '58ch' }}>
          {calc.description}
        </p>
      </div>

      <div className="tool-detail-grid">
        {/* Left: Inputs */}
        <div className="tool-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <h2 className="display" style={{ fontSize: '1.85rem' }}>
                Project inputs
              </h2>
              <p style={{ marginTop: '0.35rem', fontSize: '0.9rem', color: 'var(--muted-foreground)' }}>
                Enter or adjust values for your project.
              </p>
            </div>

            <button type="button" className="btn-ghost-sm" onClick={handleReset}>
              <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="tool-inputs-grid">
            {calc.fields.map((field) => (
              <div key={field.key} className="field-group">
                <label
                  htmlFor={`calc-field-${field.key}`}
                  className="eyebrow text-muted"
                >
                  {field.label}
                </label>

                {field.type === 'select' && field.options ? (
                  <QuietSelect
                    id={`calc-field-${field.key}`}
                    label={field.label}
                    value={String(currentValues[field.key] ?? field.defaultValue)}
                    options={field.options}
                    onChange={(val) =>
                      setValues((prev) => ({ ...prev, [field.key]: val }))
                    }
                  />
                ) : (
                  <input
                    id={`calc-field-${field.key}`}
                    type="number"
                    className="input-box"
                    value={currentValues[field.key] ?? ''}
                    min={field.min}
                    step={field.step ?? 'any'}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: e.target.value === '' ? '' : Number(e.target.value),
                      }))
                    }
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sticky live estimate */}
        <aside className="tool-result-panel" aria-live="polite">
          <p className="eyebrow text-brass">Instant estimate</p>
          <p className="result-primary">{output.primaryValue}</p>
          <p style={{ marginTop: '0.45rem', color: 'var(--muted-foreground)', fontSize: '0.95rem' }}>
            {output.primaryLabel}
          </p>

          <dl className="result-dl">
            {output.rows.map((row) => (
              <div key={row.label} className="result-dl-row">
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>

          <p className="callout-brass" style={{ marginTop: '1.5rem' }}>
            {output.disclaimer ||
              calc.disclaimer ||
              'Estimates are a starting point for planning, not a structural specification or project quotation.'}
          </p>

          <div className="tool-actions-row">
            <button
              type="button"
              className="btn-ghost-sm"
              onClick={() => {
                addSavedEstimate({
                  title: calc.title,
                  calculatorSlug: calc.slug,
                  calculatorTitle: calc.title,
                  primaryValue: output.primaryValue,
                  primaryLabel: output.primaryLabel,
                  rows: output.rows,
                });
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2000);
              }}
            >
              <Bookmark size={12} strokeWidth={1.6} />
              <span>{savedNotice ? 'Saved' : 'Save estimate'}</span>
            </button>
            <button type="button" className="btn-ghost-sm" onClick={handleCopy}>
              {copied ? <Check size={12} strokeWidth={1.6} /> : <Copy size={12} strokeWidth={1.6} />}
              <span>{copied ? 'Copied' : 'Copy result'}</span>
            </button>
            <button type="button" className="btn-ghost-sm" onClick={() => window.print()}>
              <Printer size={12} strokeWidth={1.6} />
              <span>Print / PDF</span>
            </button>
            <button type="button" className="btn-ghost-sm" onClick={handleExportCsv}>
              <Download size={12} strokeWidth={1.6} />
              <span>Export CSV</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
