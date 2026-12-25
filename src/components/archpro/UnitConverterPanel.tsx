import { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Printer } from 'lucide-react';
import { QuietSelect } from '../QuietSelect';

type MeasureType = 'length' | 'area' | 'volume' | 'mass' | 'angle';

interface UnitDef {
  id: string;
  label: string;
  factor: number; // to base unit
}

const MEASURES: Record<
  MeasureType,
  {
    label: string;
    units: UnitDef[];
    quick: Array<{ label: string; from: string; to: string }>;
  }
> = {
  length: {
    label: 'Length',
    units: [
      { id: 'km', label: 'Kilometre (km)', factor: 1000 },
      { id: 'm', label: 'Metre (m)', factor: 1 },
      { id: 'cm', label: 'Centimetre (cm)', factor: 0.01 },
      { id: 'mm', label: 'Millimetre (mm)', factor: 0.001 },
      { id: 'um', label: 'Micrometre (µm)', factor: 1e-6 },
      { id: 'nm', label: 'Nanometre (nm)', factor: 1e-9 },
      { id: 'mi', label: 'Mile (mi)', factor: 1609.344 },
      { id: 'yd', label: 'Yard (yd)', factor: 0.9144 },
      { id: 'ft', label: 'Foot (ft)', factor: 0.3048 },
      { id: 'in', label: 'Inch (in)', factor: 0.0254 },
      { id: 'nmi', label: 'Nautical mile (nmi)', factor: 1852 },
    ],
    quick: [
      { label: 'cm to in', from: 'cm', to: 'in' },
      { label: 'in to cm', from: 'in', to: 'cm' },
      { label: 'mm to in', from: 'mm', to: 'in' },
      { label: 'ft to m', from: 'ft', to: 'm' },
      { label: 'm to ft', from: 'm', to: 'ft' },
      { label: 'ft to in', from: 'ft', to: 'in' },
    ],
  },
  area: {
    label: 'Area',
    units: [
      { id: 'm2', label: 'Square metre (m²)', factor: 1 },
      { id: 'ft2', label: 'Square foot (ft²)', factor: 0.09290304 },
      { id: 'in2', label: 'Square inch (in²)', factor: 0.00064516 },
      { id: 'yd2', label: 'Square yard (yd²)', factor: 0.83612736 },
      { id: 'cm2', label: 'Square cm (cm²)', factor: 0.0001 },
      { id: 'mm2', label: 'Square mm (mm²)', factor: 1e-6 },
      { id: 'cent', label: 'Cent (435.6 ft²)', factor: 40.468564224 },
      { id: 'acre', label: 'Acre', factor: 4046.8564224 },
      { id: 'ha', label: 'Hectare (ha)', factor: 10000 },
      { id: 'ground', label: 'Ground (2,400 sq.ft)', factor: 222.967296 },
    ],
    quick: [
      { label: 'cent to ft²', from: 'cent', to: 'ft2' },
      { label: 'ft² to m²', from: 'ft2', to: 'm2' },
      { label: 'm² to ft²', from: 'm2', to: 'ft2' },
      { label: 'acre to cent', from: 'acre', to: 'cent' },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'm3', label: 'Cubic metre (m³)', factor: 1 },
      { id: 'ft3', label: 'Cubic foot (ft³)', factor: 0.0283168466 },
      { id: 'in3', label: 'Cubic inch (in³)', factor: 1.6387064e-5 },
      { id: 'yd3', label: 'Cubic yard (yd³)', factor: 0.764554858 },
      { id: 'L', label: 'Litre (L)', factor: 0.001 },
      { id: 'mL', label: 'Millilitre (mL)', factor: 1e-6 },
      { id: 'usgal', label: 'US gallon', factor: 0.00378541178 },
      { id: 'impgal', label: 'Imperial gallon', factor: 0.00454609 },
    ],
    quick: [
      { label: 'm³ to ft³', from: 'm3', to: 'ft3' },
      { label: 'ft³ to m³', from: 'ft3', to: 'm3' },
      { label: 'L to m³', from: 'L', to: 'm3' },
      { label: 'm³ to L', from: 'm3', to: 'L' },
    ],
  },
  mass: {
    label: 'Mass / weight',
    units: [
      { id: 't', label: 'Metric tonne (t)', factor: 1000 },
      { id: 'kg', label: 'Kilogram (kg)', factor: 1 },
      { id: 'g', label: 'Gram (g)', factor: 0.001 },
      { id: 'mg', label: 'Milligram (mg)', factor: 1e-6 },
      { id: 'lb', label: 'Pound (lb)', factor: 0.45359237 },
      { id: 'oz', label: 'Ounce (oz)', factor: 0.0283495231 },
    ],
    quick: [
      { label: 'kg to lb', from: 'kg', to: 'lb' },
      { label: 'lb to kg', from: 'lb', to: 'kg' },
      { label: 't to kg', from: 't', to: 'kg' },
      { label: 'kg to g', from: 'kg', to: 'g' },
    ],
  },
  angle: {
    label: 'Angle',
    units: [
      { id: 'deg', label: 'Degree (°)', factor: 1 },
      { id: 'rad', label: 'Radian (rad)', factor: 180 / Math.PI },
      { id: 'gon', label: 'Gradian (gon)', factor: 0.9 },
      { id: 'arcmin', label: 'Arcminute (′)', factor: 1 / 60 },
      { id: 'arcsec', label: 'Arcsecond (″)', factor: 1 / 3600 },
    ],
    quick: [
      { label: '° to rad', from: 'deg', to: 'rad' },
      { label: 'rad to °', from: 'rad', to: 'deg' },
    ],
  },
};

export function UnitConverterPanel() {
  const [measure, setMeasure] = useState<MeasureType>('length');
  const [fromUnit, setFromUnit] = useState('m');
  const [toUnit, setToUnit] = useState('ft');
  const [amount, setAmount] = useState(3.15);
  const [copied, setCopied] = useState(false);

  const def = MEASURES[measure];

  const handleMeasureChange = (next: MeasureType) => {
    setMeasure(next);
    setFromUnit(MEASURES[next].units[1]?.id || MEASURES[next].units[0].id);
    setToUnit(MEASURES[next].quick[0]?.to || MEASURES[next].units[0].id);
  };

  const result = useMemo(() => {
    const f = def.units.find((u) => u.id === fromUnit) ?? def.units[0];
    const t = def.units.find((u) => u.id === toUnit) ?? def.units[1] ?? def.units[0];
    const base = amount * f.factor;
    const out = base / t.factor;
    let feetInches = '';
    if (measure === 'length') {
      const totalInches = base / 0.0254;
      const ft = Math.floor(totalInches / 12);
      const inch = totalInches - ft * 12;
      feetInches = `${ft}′ ${inch.toFixed(2)}″`;
    }
    return {
      value: out,
      formatted: new Intl.NumberFormat('en-IN', { maximumFractionDigits: 5 }).format(out),
      fromLabel: f.label,
      toLabel: t.label,
      feetInches,
    };
  }, [amount, def.units, fromUnit, measure, toUnit]);

  const swap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${amount} ${fromUnit} = ${result.formatted} ${toUnit}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard optional in sandbox
    }
  };

  return (
    <div className="tool-detail-grid" style={{ paddingBottom: '2rem' }}>
      <div className="tool-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <h2 className="display" style={{ fontSize: '1.85rem' }}>Unit converter</h2>
          <button type="button" className="btn-ghost-sm" onClick={swap}>
            <ArrowLeftRight size={13} strokeWidth={1.6} />
            <span>Swap units</span>
          </button>
        </div>

        <div className="tool-inputs-grid">
          <div className="field-group" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="uc-measure" className="eyebrow text-muted">Measurement type</label>
            <QuietSelect
              id="uc-measure"
              label="Measurement type"
              value={measure}
              options={Object.entries(MEASURES).map(([k, v]) => ({ value: k, label: v.label }))}
              onChange={(v) => handleMeasureChange(v as MeasureType)}
            />
          </div>

          <div className="field-group" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="uc-amount" className="eyebrow text-muted">Value to convert</label>
            <input
              id="uc-amount"
              type="number"
              className="input-box"
              value={amount}
              step="any"
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="uc-from" className="eyebrow text-muted">From</label>
            <QuietSelect
              id="uc-from"
              label="From unit"
              value={fromUnit}
              options={def.units.map((u) => ({ value: u.id, label: u.label }))}
              onChange={setFromUnit}
            />
          </div>

          <div className="field-group">
            <label htmlFor="uc-to" className="eyebrow text-muted">To</label>
            <QuietSelect
              id="uc-to"
              label="To unit"
              value={toUnit}
              options={def.units.map((u) => ({ value: u.id, label: u.label }))}
              onChange={setToUnit}
            />
          </div>
        </div>

        <div style={{ marginTop: '1.75rem' }}>
          <p className="eyebrow text-muted">Quick conversions</p>
          <div className="filter-tabs" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
            {def.quick.map((q) => (
              <button
                key={q.label}
                type="button"
                className={`filter-tab ${fromUnit === q.from && toUnit === q.to ? 'active' : ''}`}
                style={{ height: '2.1rem', paddingInline: '0.85rem' }}
                onClick={() => {
                  setFromUnit(q.from);
                  setToUnit(q.to);
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="tool-result-panel" aria-live="polite">
        <p className="eyebrow text-brass">Converted result</p>
        <p className="result-primary">{result.formatted}</p>
        <p style={{ marginTop: '0.45rem', color: 'var(--muted-foreground)' }}>{result.toLabel}</p>

        <dl className="result-dl">
          <div className="result-dl-row">
            <dt>From</dt>
            <dd>{amount} · {result.fromLabel}</dd>
          </div>
          {result.feetInches && (
            <div className="result-dl-row">
              <dt>Feet + inches</dt>
              <dd>{result.feetInches}</dd>
            </div>
          )}
        </dl>

        <div className="tool-actions-row">
          <button type="button" className="btn-ghost-sm" onClick={copy}>
            {copied ? <Check size={12} strokeWidth={1.6} /> : <Copy size={12} strokeWidth={1.6} />}
            <span>{copied ? 'Copied' : 'Copy result'}</span>
          </button>
          <button type="button" className="btn-ghost-sm" onClick={() => window.print()}>
            <Printer size={12} strokeWidth={1.6} />
            <span>Print / PDF</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
