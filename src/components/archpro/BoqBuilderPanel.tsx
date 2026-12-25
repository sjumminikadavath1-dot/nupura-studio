import { useMemo, useState } from 'react';
import { Bookmark, Download, Plus, Printer, X } from 'lucide-react';
import {
  addSavedEstimate,
  type RateLibraryItem,
} from '../../lib/archproStorage';
import { QuietSelect } from '../QuietSelect';

interface BoqRow {
  id: string;
  item: string;
  unit: string;
  qty: number;
  rate: number;
}

interface BoqBuilderPanelProps {
  rates: RateLibraryItem[];
  onSaved: () => void;
}

const inr = (v: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(v) ? v : 0);

export function BoqBuilderPanel({ rates, onSaved }: BoqBuilderPanelProps) {
  const [rows, setRows] = useState<BoqRow[]>([
    { id: 'row-1', item: 'Site preparation', unit: 'LS', qty: 1, rate: 45000 },
    { id: 'row-2', item: 'RCC M20 superstructure', unit: 'm³', qty: 42, rate: 7850 },
    { id: 'row-3', item: 'Exposed Kerala laterite masonry', unit: 'm³', qty: 28, rate: 6200 },
  ]);
  const [contingency, setContingency] = useState(5);
  const [gstPct, setGstPct] = useState(0);
  const [selectedRateId, setSelectedRateId] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const summary = useMemo(() => {
    const subtotal = rows.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.rate) || 0), 0);
    const cont = (subtotal * contingency) / 100;
    const beforeTax = subtotal + cont;
    const tax = (beforeTax * gstPct) / 100;
    return {
      subtotal,
      cont,
      beforeTax,
      tax,
      total: beforeTax + tax,
    };
  }, [contingency, gstPct, rows]);

  const updateRow = (id: string, patch: Partial<BoqRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addBlankRow = () => {
    setRows((prev) => [
      ...prev,
      { id: `row-${Date.now()}`, item: '', unit: 'sq.ft', qty: 1, rate: 0 },
    ]);
  };

  const addFromLibrary = () => {
    const found = rates.find((r) => r.id === selectedRateId);
    if (!found) return;
    setRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        item: found.name,
        unit: found.unit,
        qty: 1,
        rate: found.rate,
      },
    ]);
    setSelectedRateId('');
  };

  const handleSave = () => {
    addSavedEstimate({
      title: `BOQ estimate (${rows.length} items)`,
      calculatorSlug: 'boq',
      calculatorTitle: 'BOQ & project estimate',
      primaryValue: inr(summary.total),
      primaryLabel: 'Total BOQ estimate',
      rows: [
        ...rows.map((r, i) => ({
          label: `Line ${i + 1} · ${r.item || 'Untitled'} (${r.qty} ${r.unit})`,
          value: inr(r.qty * r.rate),
        })),
        { label: 'Item subtotal', value: inr(summary.subtotal) },
        { label: 'Contingency', value: inr(summary.cont) },
        { label: 'Tax allowance', value: inr(summary.tax) },
      ],
    });
    setSavedNotice(true);
    onSaved();
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const exportCsv = () => {
    const lines = [
      ['Item', 'Unit', 'Qty', 'Rate (INR)', 'Amount (INR)'],
      ...rows.map((r) => [r.item, r.unit, r.qty, r.rate, r.qty * r.rate]),
      ['Subtotal', '', '', '', summary.subtotal],
      [`Contingency (${contingency}%)`, '', '', '', summary.cont],
      [`Tax / GST (${gstPct}%)`, '', '', '', summary.tax],
      ['Total BOQ Estimate', '', '', '', summary.total],
    ];
    const csv = lines
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nupura-boq-estimate.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="tool-detail-grid" style={{ paddingBottom: '2rem' }}>
      <div className="tool-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h2 className="display" style={{ fontSize: '1.85rem' }}>Bill of quantities</h2>
            <p style={{ marginTop: '0.3rem', fontSize: '0.9rem', color: 'var(--muted-foreground)' }}>
              Build a multi-line project estimate using custom quantities or your rate library.
            </p>
          </div>
          <button type="button" className="btn-ghost-sm" onClick={addBlankRow}>
            <Plus size={13} strokeWidth={1.6} />
            <span>Add line item</span>
          </button>
        </div>

        {/* Rate Library Quick Add */}
        <div style={{ marginTop: '1.5rem', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '0.75rem', alignItems: 'end' }}>
          <div className="field-group">
            <label htmlFor="boq-rate-select" className="eyebrow text-muted">Rate library item</label>
            <QuietSelect
              id="boq-rate-select"
              label="Rate library item"
              placeholder="Choose rate library item"
              value={selectedRateId}
              options={rates.map((r) => ({ value: r.id, label: `${r.name} — ₹${r.rate}/${r.unit}` }))}
              onChange={setSelectedRateId}
            />
          </div>
          <button type="button" className="btn-outline" style={{ height: '3rem' }} onClick={addFromLibrary}>
            Add rate item
          </button>
        </div>

        {/* Line Items Table */}
        <div style={{ marginTop: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {rows.map((row) => (
            <div
              key={row.id}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(140px, 2fr) 76px 84px 104px 36px',
                gap: '0.5rem',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                className="input-box"
                placeholder="Work item"
                aria-label="BOQ item name"
                value={row.item}
                onChange={(e) => updateRow(row.id, { item: e.target.value })}
              />
              <input
                type="text"
                className="input-box"
                placeholder="Unit"
                aria-label="BOQ unit"
                value={row.unit}
                onChange={(e) => updateRow(row.id, { unit: e.target.value })}
              />
              <input
                type="number"
                className="input-box"
                aria-label="BOQ quantity"
                value={row.qty}
                min={0}
                step="any"
                onChange={(e) => updateRow(row.id, { qty: Number(e.target.value) || 0 })}
              />
              <input
                type="number"
                className="input-box"
                aria-label="BOQ rate"
                value={row.rate}
                min={0}
                step="any"
                onChange={(e) => updateRow(row.id, { rate: Number(e.target.value) || 0 })}
              />
              <button
                type="button"
                aria-label="Remove line item"
                onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                style={{ height: '3rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted-foreground)' }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="tool-inputs-grid" style={{ marginTop: '1.75rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
          <div className="field-group">
            <label htmlFor="boq-cont" className="eyebrow text-muted">Contingency (%)</label>
            <input
              id="boq-cont"
              type="number"
              className="input-box"
              value={contingency}
              min={0}
              onChange={(e) => setContingency(Number(e.target.value) || 0)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="boq-gst" className="eyebrow text-muted">Tax / GST (%)</label>
            <input
              id="boq-gst"
              type="number"
              className="input-box"
              value={gstPct}
              min={0}
              onChange={(e) => setGstPct(Number(e.target.value) || 0)}
            />
          </div>
        </div>
      </div>

      <aside className="tool-result-panel" aria-live="polite">
        <p className="eyebrow text-brass">Instant estimate</p>
        <p className="result-primary">{inr(summary.total)}</p>
        <p style={{ marginTop: '0.4rem', color: 'var(--muted-foreground)' }}>Total BOQ estimate</p>

        <dl className="result-dl">
          {rows.map((r, i) => (
            <div key={r.id} className="result-dl-row">
              <dt>Line {i + 1} · {r.item || 'Untitled'}</dt>
              <dd>{inr(r.qty * r.rate)}</dd>
            </div>
          ))}
          <div className="result-dl-row">
            <dt>Items ({rows.length}) subtotal</dt>
            <dd>{inr(summary.subtotal)}</dd>
          </div>
          <div className="result-dl-row">
            <dt>Contingency ({contingency}%)</dt>
            <dd>{inr(summary.cont)}</dd>
          </div>
          <div className="result-dl-row">
            <dt>Before tax</dt>
            <dd>{inr(summary.beforeTax)}</dd>
          </div>
          <div className="result-dl-row">
            <dt>Tax allowance ({gstPct}%)</dt>
            <dd>{inr(summary.tax)}</dd>
          </div>
        </dl>

        <div className="tool-actions-row">
          <button type="button" className="btn-ghost-sm" onClick={handleSave}>
            <Bookmark size={12} strokeWidth={1.6} />
            <span>{savedNotice ? 'Saved' : 'Save estimate'}</span>
          </button>
          <button type="button" className="btn-ghost-sm" onClick={() => window.print()}>
            <Printer size={12} strokeWidth={1.6} />
            <span>Print / PDF</span>
          </button>
          <button type="button" className="btn-ghost-sm" onClick={exportCsv}>
            <Download size={12} strokeWidth={1.6} />
            <span>BOQ CSV</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
