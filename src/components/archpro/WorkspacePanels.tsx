import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  clearWorkspaceData,
  DEFAULT_RATE_LIBRARY,
  exportWorkspaceBackup,
  importWorkspaceBackup,
  type RateLibraryItem,
  type SavedEstimate,
} from '../../lib/archproStorage';

interface RateLibraryPanelProps {
  rates: RateLibraryItem[];
  onChangeRates: (next: RateLibraryItem[]) => void;
}

export function RateLibraryPanel({ rates, onChangeRates }: RateLibraryPanelProps) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('sq.ft');
  const [rate, setRate] = useState('');
  const [category, setCategory] = useState('Custom');

  const add = () => {
    if (!name.trim()) return;
    const next: RateLibraryItem[] = [
      ...rates,
      {
        id: `r-${Date.now()}`,
        name: name.trim(),
        unit: unit.trim() || 'unit',
        rate: Number(rate) || 0,
        category: category.trim() || 'Custom',
      },
    ];
    onChangeRates(next);
    setName('');
    setRate('');
  };

  return (
    <div className="tool-panel" style={{ marginBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 className="display" style={{ fontSize: '1.85rem' }}>Rate library</h2>
          <p style={{ marginTop: '0.3rem', fontSize: '0.9rem', color: 'var(--muted-foreground)' }}>
            Saved locally on this device and available directly inside the BOQ Builder.
          </p>
        </div>
        <button type="button" className="btn-ghost-sm" onClick={() => onChangeRates(DEFAULT_RATE_LIBRARY)}>
          <RotateCcw size={12} strokeWidth={1.6} />
          <span>Reset defaults</span>
        </button>
      </div>

      <div
        style={{
          marginTop: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'minmax(160px, 2fr) 90px 110px 120px auto',
          gap: '0.6rem',
          alignItems: 'center',
        }}
      >
        <input className="input-box" placeholder="Material / work description" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input-box" placeholder="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
        <input className="input-box" type="number" placeholder="Rate ₹" value={rate} onChange={(e) => setRate(e.target.value)} />
        <input className="input-box" placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
        <button type="button" className="btn-brass" style={{ height: '3rem' }} onClick={add}>
          <Plus size={14} />
          <span>Add</span>
        </button>
      </div>

      <dl className="result-dl" style={{ marginTop: '1.75rem' }}>
        {rates.map((item) => (
          <div key={item.id} className="result-dl-row" style={{ alignItems: 'center' }}>
            <dt style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              <span style={{ color: 'var(--foreground)' }}>{item.name}</span>
              <span className="eyebrow" style={{ fontSize: '0.6rem', color: 'var(--muted-foreground)' }}>{item.category}</span>
            </dt>
            <dd style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span>₹{item.rate.toLocaleString('en-IN')} / {item.unit}</span>
              <button
                type="button"
                aria-label={`Delete ${item.name}`}
                onClick={() => onChangeRates(rates.filter((r) => r.id !== item.id))}
                style={{ color: 'var(--muted-foreground)' }}
              >
                <Trash2 size={14} />
              </button>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface SavedEstimatesPanelProps {
  estimates: SavedEstimate[];
  onDelete: (id: string) => void;
}

export function SavedEstimatesPanel({ estimates, onDelete }: SavedEstimatesPanelProps) {
  return (
    <div style={{ paddingBottom: '2rem' }}>
      {estimates.length === 0 ? (
        <div className="tool-panel">
          <h2 className="display" style={{ fontSize: '1.85rem' }}>No saved estimates yet.</h2>
          <p className="lead-copy" style={{ marginTop: '0.6rem', fontSize: '0.96rem' }}>
            Open any calculator or the BOQ Builder and press <strong>Save estimate</strong> to store results right here on this device.
          </p>
        </div>
      ) : (
        <div className="tools-grid">
          {estimates.map((est) => (
            <article key={est.id} className="tool-card" style={{ gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <p className="eyebrow text-brass">{est.calculatorTitle}</p>
                  <h3 className="tool-card-title" style={{ marginTop: '0.35rem' }}>{est.title}</h3>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${est.title}`}
                  onClick={() => onDelete(est.id)}
                  style={{ color: 'var(--muted-foreground)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="display" style={{ fontSize: '2rem' }}>{est.primaryValue}</p>
              <p className="eyebrow text-muted" style={{ letterSpacing: '0.14em' }}>
                {est.primaryLabel} · {new Date(est.savedAt).toLocaleDateString('en-IN')}
              </p>
              <Link to={`/tools/${est.calculatorSlug}`} className="eyebrow link-quiet text-brass">
                Open calculator
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

interface DataBackupPanelProps {
  ratesCount: number;
  estimatesCount: number;
  onRestored: (rates: RateLibraryItem[], estimates: SavedEstimate[]) => void;
  onCleared: () => void;
}

export function DataBackupPanel({
  ratesCount,
  estimatesCount,
  onRestored,
  onCleared,
}: DataBackupPanelProps) {
  const [status, setStatus] = useState('');

  const handleDownload = () => {
    const blob = new Blob([exportWorkspaceBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nupura-archpro-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Backup downloaded.');
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = importWorkspaceBackup(String(reader.result || '{}'));
        onRestored(res.rates, res.estimates);
        setStatus(`Restored ${res.rates.length} rate items and ${res.estimates.length} saved estimates.`);
      } catch {
        setStatus('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleClear = () => {
    clearWorkspaceData();
    onCleared();
    setStatus('Local workspace reset to defaults.');
  };

  return (
    <div className="tool-panel" style={{ maxWidth: '48rem', marginBottom: '2rem' }}>
      <h2 className="display" style={{ fontSize: '1.85rem' }}>Data backup</h2>
      <p className="lead-copy" style={{ fontSize: '0.95rem', marginTop: '0.6rem' }}>
        Currently holding {ratesCount} rate library items and {estimatesCount} saved estimates locally on this browser. Export a JSON snapshot anytime or restore an earlier file.
      </p>

      <div className="tool-actions-row" style={{ marginTop: '1.75rem' }}>
        <button type="button" className="btn-brass" onClick={handleDownload}>
          <Download size={14} strokeWidth={1.6} />
          <span>Export JSON backup</span>
        </button>

        <label className="btn-outline" style={{ cursor: 'pointer' }}>
          <Upload size={14} strokeWidth={1.6} />
          <span>Import backup</span>
          <input type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
        </label>

        <button type="button" className="btn-ghost-sm" style={{ height: '3rem' }} onClick={handleClear}>
          <RotateCcw size={13} strokeWidth={1.6} />
          <span>Clear local data</span>
        </button>
      </div>

      {status && (
        <p className="callout-brass" style={{ marginTop: '1.5rem' }}>
          {status}
        </p>
      )}
    </div>
  );
}
