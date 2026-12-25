export type CalcCategoryId =
  | 'land'
  | 'structure'
  | 'masonry'
  | 'finishes'
  | 'mep'
  | 'finance';

export interface CalcCategory {
  id: CalcCategoryId;
  title: string;
  count: number;
}

export interface CalcFieldOption {
  label: string;
  value: string;
}

export interface CalcField {
  key: string;
  label: string;
  type: 'number' | 'select';
  defaultValue: string | number;
  unit?: string;
  min?: number;
  step?: number;
  options?: CalcFieldOption[];
}

export interface CalcRow {
  label: string;
  value: string;
}

export interface CalcOutput {
  primaryValue: string;
  primaryLabel: string;
  rows: CalcRow[];
  disclaimer?: string;
}

export interface CalculatorDef {
  slug: string;
  category: CalcCategoryId;
  categoryLabel: string;
  title: string;
  description: string;
  fields: CalcField[];
  compute: (values: Record<string, string | number>) => CalcOutput;
  disclaimer?: string;
}

export const CALC_CATEGORIES: CalcCategory[] = [
  { id: 'land', title: 'Land & planning', count: 15 },
  { id: 'structure', title: 'Structure & earthwork', count: 11 },
  { id: 'masonry', title: 'Masonry & materials', count: 9 },
  { id: 'finishes', title: 'Finishes & interiors', count: 12 },
  { id: 'mep', title: 'MEP & services', count: 7 },
  { id: 'finance', title: 'Estimation & finance', count: 12 },
];

const n = (v: string | number | undefined, fallback = 0): number => {
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const s = (v: string | number | undefined, fallback = ''): string =>
  v === undefined ? fallback : String(v);

const fmt = (val: number, maxDecimals = 2): string => {
  if (!Number.isFinite(val)) return '0';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: maxDecimals,
    minimumFractionDigits: 0,
  }).format(val);
};

const inr = (val: number): string => {
  if (!Number.isFinite(val)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
};

const LAND_UNITS: Record<string, { label: string; toSqft: number }> = {
  sqft: { label: 'Square feet', toSqft: 1 },
  sqm: { label: 'Square metres', toSqft: 10.7639104167 },
  cent: { label: 'Cent', toSqft: 435.6 },
  acre: { label: 'Acre', toSqft: 43560 },
  hectare: { label: 'Hectare', toSqft: 107639.104167 },
  ground: { label: 'Ground (2,400 sq.ft)', toSqft: 2400 },
};

const LAND_UNIT_OPTIONS: CalcFieldOption[] = Object.entries(LAND_UNITS).map(
  ([value, meta]) => ({ value, label: meta.label }),
);

const LENGTH_UNITS: Record<string, { label: string; toMetre: number }> = {
  m: { label: 'Metres (m)', toMetre: 1 },
  ft: { label: 'Feet (ft)', toMetre: 0.3048 },
  cm: { label: 'Centimetres (cm)', toMetre: 0.01 },
  in: { label: 'Inches (in)', toMetre: 0.0254 },
  mm: { label: 'Millimetres (mm)', toMetre: 0.001 },
  yd: { label: 'Yards (yd)', toMetre: 0.9144 },
};

const LENGTH_UNIT_OPTIONS: CalcFieldOption[] = Object.entries(LENGTH_UNITS).map(
  ([value, meta]) => ({ value, label: meta.label }),
);

export const CALCULATORS: CalculatorDef[] = [
  /* ─── 1. Land & planning (15) ───────────────────────────────────────── */
  {
    slug: 'land',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Land area converter',
    description:
      'Convert land areas instantly between the measurement units used in design and property planning.',
    disclaimer: 'Conversions are for area, not boundary or legal survey verification.',
    fields: [
      { key: 'area', label: 'Land area', type: 'number', defaultValue: 5, min: 0, step: 0.1 },
      { key: 'unit', label: 'Input unit', type: 'select', defaultValue: 'cent', options: LAND_UNIT_OPTIONS },
    ],
    compute: (v) => {
      const sqft = n(v.area, 5) * (LAND_UNITS[s(v.unit, 'cent')]?.toSqft ?? 435.6);
      return {
        primaryValue: `${fmt(sqft, 2)} sq.ft`,
        primaryLabel: 'Converted land area',
        rows: [
          { label: 'Square metres', value: fmt(sqft / 10.7639104167, 4) },
          { label: 'Cent', value: fmt(sqft / 435.6, 4) },
          { label: 'Acre', value: fmt(sqft / 43560, 5) },
          { label: 'Hectare', value: fmt(sqft / 107639.104167, 5) },
          { label: 'Ground (2,400 sq.ft)', value: fmt(sqft / 2400, 4) },
        ],
      };
    },
  },
  {
    slug: 'building',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Building area',
    description: 'Estimate built-up, carpet and super built-up areas from floor footprints.',
    fields: [
      { key: 'footprint', label: 'Ground footprint (sq.ft)', type: 'number', defaultValue: 1400, min: 0 },
      { key: 'floors', label: 'Number of floors', type: 'number', defaultValue: 2, min: 1, step: 1 },
      { key: 'efficiency', label: 'Carpet ratio (%)', type: 'number', defaultValue: 78, min: 40, max: 95 } as CalcField,
      { key: 'loading', label: 'Common area loading (%)', type: 'number', defaultValue: 12, min: 0 },
    ],
    compute: (v) => {
      const bua = n(v.footprint) * Math.max(1, n(v.floors, 1));
      const carpet = bua * (n(v.efficiency, 78) / 100);
      const sbua = bua * (1 + n(v.loading, 12) / 100);
      return {
        primaryValue: `${fmt(bua, 0)} sq.ft`,
        primaryLabel: 'Total built-up area',
        rows: [
          { label: 'Built-up area (sq.m)', value: `${fmt(bua * 0.092903, 1)} sq.m` },
          { label: 'Estimated carpet area', value: `${fmt(carpet, 0)} sq.ft` },
          { label: 'Super built-up area', value: `${fmt(sbua, 0)} sq.ft` },
          { label: 'Per floor average', value: `${fmt(n(v.footprint), 0)} sq.ft` },
        ],
      };
    },
  },
  {
    slug: 'coverage',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'FAR / FSI & coverage',
    description: 'Check permissible floor area and ground coverage against plot size.',
    fields: [
      { key: 'plotArea', label: 'Plot area (sq.m)', type: 'number', defaultValue: 300, min: 1 },
      { key: 'groundFloor', label: 'Ground floor coverage (sq.m)', type: 'number', defaultValue: 140, min: 0 },
      { key: 'totalBuilt', label: 'Total built-up area (sq.m)', type: 'number', defaultValue: 280, min: 0 },
      { key: 'maxFar', label: 'Allowable FAR / FSI', type: 'number', defaultValue: 2.0, min: 0.1, step: 0.1 },
    ],
    compute: (v) => {
      const plot = Math.max(1, n(v.plotArea, 300));
      const far = n(v.totalBuilt) / plot;
      const cov = (n(v.groundFloor) / plot) * 100;
      const maxBuild = plot * n(v.maxFar, 2);
      return {
        primaryValue: `${fmt(far, 2)} FAR`,
        primaryLabel: 'Achieved floor area ratio',
        rows: [
          { label: 'Ground coverage', value: `${fmt(cov, 1)} %` },
          { label: 'Open-to-sky area', value: `${fmt(Math.max(0, plot - n(v.groundFloor)), 1)} sq.m` },
          { label: 'Max permissible built-up', value: `${fmt(maxBuild, 1)} sq.m` },
          { label: 'Remaining FAR margin', value: `${fmt(maxBuild - n(v.totalBuilt), 1)} sq.m` },
        ],
      };
    },
  },
  {
    slug: 'stairs',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Staircase geometry',
    description: 'Calculate comfortable riser count, riser height, tread depth and flight run.',
    fields: [
      { key: 'floorHeight', label: 'Floor-to-floor height (mm)', type: 'number', defaultValue: 3150, min: 1000, step: 10 },
      { key: 'targetRiser', label: 'Preferred riser (mm)', type: 'number', defaultValue: 175, min: 140, step: 5 },
      { key: 'tread', label: 'Tread depth (mm)', type: 'number', defaultValue: 280, min: 220, step: 5 },
    ],
    compute: (v) => {
      const h = n(v.floorHeight, 3150);
      const risers = Math.max(2, Math.round(h / Math.max(120, n(v.targetRiser, 175))));
      const actualRiser = h / risers;
      const tread = n(v.tread, 280);
      const runMm = (risers - 1) * tread;
      const blondel = 2 * actualRiser + tread;
      return {
        primaryValue: `${risers} risers`,
        primaryLabel: 'Recommended riser count',
        rows: [
          { label: 'Exact riser height', value: `${fmt(actualRiser, 1)} mm` },
          { label: 'Number of treads', value: `${risers - 1}` },
          { label: 'Horizontal run (straight)', value: `${fmt(runMm / 1000, 2)} m` },
          { label: '2R + T comfort rule', value: `${fmt(blondel, 0)} mm (ideal 600–640)` },
        ],
      };
    },
  },
  {
    slug: 'rectangle',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Rectangular plot',
    description: 'Find plot area, perimeter and diagonal length for a rectangular site.',
    fields: [
      { key: 'length', label: 'Length (ft)', type: 'number', defaultValue: 60, min: 1 },
      { key: 'width', label: 'Width (ft)', type: 'number', defaultValue: 40, min: 1 },
    ],
    compute: (v) => {
      const l = n(v.length, 60);
      const w = n(v.width, 40);
      const area = l * w;
      const perim = 2 * (l + w);
      const diag = Math.hypot(l, w);
      return {
        primaryValue: `${fmt(area, 1)} sq.ft`,
        primaryLabel: 'Rectangular plot area',
        rows: [
          { label: 'Area in cents', value: fmt(area / 435.6, 3) },
          { label: 'Area in sq.m', value: `${fmt(area * 0.092903, 2)} sq.m` },
          { label: 'Perimeter', value: `${fmt(perim, 1)} ft` },
          { label: 'Diagonal check', value: `${fmt(diag, 2)} ft` },
        ],
      };
    },
  },
  {
    slug: 'triangle',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Triangular plot',
    description: 'Compute triangular site area using Heron’s three-side formula.',
    fields: [
      { key: 'a', label: 'Side A (ft)', type: 'number', defaultValue: 45, min: 0.1 },
      { key: 'b', label: 'Side B (ft)', type: 'number', defaultValue: 55, min: 0.1 },
      { key: 'c', label: 'Side C (ft)', type: 'number', defaultValue: 60, min: 0.1 },
    ],
    compute: (v) => {
      const a = n(v.a); const b = n(v.b); const c = n(v.c);
      const sp = (a + b + c) / 2;
      const sq = sp * (sp - a) * (sp - b) * (sp - c);
      const area = sq > 0 ? Math.sqrt(sq) : 0;
      return {
        primaryValue: sq > 0 ? `${fmt(area, 1)} sq.ft` : 'Invalid sides',
        primaryLabel: 'Triangular plot area',
        rows: [
          { label: 'Area in cents', value: fmt(area / 435.6, 3) },
          { label: 'Area in sq.m', value: `${fmt(area * 0.092903, 2)} sq.m` },
          { label: 'Perimeter', value: `${fmt(a + b + c, 1)} ft` },
          { label: 'Semi-perimeter', value: `${fmt(sp, 1)} ft` },
        ],
      };
    },
  },
  {
    slug: 'trapezoid',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Trapezoid plot',
    description: 'Calculate area for tapered plots with two parallel boundaries.',
    fields: [
      { key: 'base1', label: 'Front boundary (ft)', type: 'number', defaultValue: 42, min: 0 },
      { key: 'base2', label: 'Rear boundary (ft)', type: 'number', defaultValue: 54, min: 0 },
      { key: 'depth', label: 'Perpendicular depth (ft)', type: 'number', defaultValue: 65, min: 0 },
    ],
    compute: (v) => {
      const area = ((n(v.base1) + n(v.base2)) / 2) * n(v.depth);
      return {
        primaryValue: `${fmt(area, 1)} sq.ft`,
        primaryLabel: 'Trapezoid plot area',
        rows: [
          { label: 'Average width', value: `${fmt((n(v.base1) + n(v.base2)) / 2, 2)} ft` },
          { label: 'Area in cents', value: fmt(area / 435.6, 3) },
          { label: 'Area in sq.m', value: `${fmt(area * 0.092903, 2)} sq.m` },
        ],
      };
    },
  },
  {
    slug: 'polygon',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Irregular plot area',
    description: 'Approximate a four-sided irregular site using opposite side averages.',
    fields: [
      { key: 'north', label: 'North side (ft)', type: 'number', defaultValue: 48, min: 0 },
      { key: 'south', label: 'South side (ft)', type: 'number', defaultValue: 52, min: 0 },
      { key: 'east', label: 'East side (ft)', type: 'number', defaultValue: 62, min: 0 },
      { key: 'west', label: 'West side (ft)', type: 'number', defaultValue: 58, min: 0 },
    ],
    compute: (v) => {
      const avgNS = (n(v.north) + n(v.south)) / 2;
      const avgEW = (n(v.east) + n(v.west)) / 2;
      const area = avgNS * avgEW;
      return {
        primaryValue: `${fmt(area, 1)} sq.ft`,
        primaryLabel: 'Estimated irregular area',
        rows: [
          { label: 'Area in cents', value: fmt(area / 435.6, 3) },
          { label: 'Area in sq.m', value: `${fmt(area * 0.092903, 2)} sq.m` },
          { label: 'Boundary perimeter', value: `${fmt(n(v.north) + n(v.south) + n(v.east) + n(v.west), 1)} ft` },
        ],
      };
    },
  },
  {
    slug: 'slope',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Site slope & gradient',
    description: 'Evaluate vertical rise, percentage grade, angle and ratio across a sloped plot.',
    fields: [
      { key: 'rise', label: 'Elevation rise (m)', type: 'number', defaultValue: 1.8, min: 0, step: 0.1 },
      { key: 'run', label: 'Horizontal run (m)', type: 'number', defaultValue: 15, min: 0.1, step: 0.5 },
    ],
    compute: (v) => {
      const rise = n(v.rise); const run = Math.max(0.1, n(v.run));
      const pct = (rise / run) * 100;
      const deg = (Math.atan(rise / run) * 180) / Math.PI;
      return {
        primaryValue: `${fmt(pct, 2)}% grade`,
        primaryLabel: 'Slope gradient',
        rows: [
          { label: 'Angle', value: `${fmt(deg, 2)}°` },
          { label: 'Ratio (1 : N)', value: rise > 0 ? `1 : ${fmt(run / rise, 1)}` : 'Flat' },
          { label: 'Slope length', value: `${fmt(Math.hypot(rise, run), 2)} m` },
        ],
      };
    },
  },
  {
    slug: 'setback',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Setback envelope',
    description: 'Determine buildable footprint after subtracting front, rear and side setbacks.',
    fields: [
      { key: 'length', label: 'Plot length (m)', type: 'number', defaultValue: 18, min: 1 },
      { key: 'width', label: 'Plot width (m)', type: 'number', defaultValue: 12, min: 1 },
      { key: 'front', label: 'Front setback (m)', type: 'number', defaultValue: 3, min: 0, step: 0.25 },
      { key: 'rear', label: 'Rear setback (m)', type: 'number', defaultValue: 1.5, min: 0, step: 0.25 },
      { key: 'sideL', label: 'Left setback (m)', type: 'number', defaultValue: 1.2, min: 0, step: 0.25 },
      { key: 'sideR', label: 'Right setback (m)', type: 'number', defaultValue: 1.2, min: 0, step: 0.25 },
    ],
    compute: (v) => {
      const bl = Math.max(0, n(v.length) - n(v.front) - n(v.rear));
      const bw = Math.max(0, n(v.width) - n(v.sideL) - n(v.sideR));
      const area = bl * bw;
      return {
        primaryValue: `${fmt(area, 1)} sq.m`,
        primaryLabel: 'Buildable envelope area',
        rows: [
          { label: 'Buildable dimensions', value: `${fmt(bl, 2)} m × ${fmt(bw, 2)} m` },
          { label: 'Buildable area (sq.ft)', value: `${fmt(area * 10.7639, 0)} sq.ft` },
          { label: 'Coverage of plot', value: `${fmt((area / Math.max(1, n(v.length) * n(v.width))) * 100, 1)} %` },
        ],
      };
    },
  },
  {
    slug: 'room',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Room area & perimeter',
    description: 'Calculate floor area, wall surface area and skirting length for any room.',
    fields: [
      { key: 'length', label: 'Room length (ft)', type: 'number', defaultValue: 16, min: 1 },
      { key: 'width', label: 'Room width (ft)', type: 'number', defaultValue: 12, min: 1 },
      { key: 'height', label: 'Ceiling height (ft)', type: 'number', defaultValue: 10.5, min: 7, step: 0.5 },
    ],
    compute: (v) => {
      const l = n(v.length); const w = n(v.width); const h = n(v.height);
      const area = l * w;
      const perim = 2 * (l + w);
      return {
        primaryValue: `${fmt(area, 1)} sq.ft`,
        primaryLabel: 'Floor & ceiling area',
        rows: [
          { label: 'Floor area (sq.m)', value: `${fmt(area * 0.092903, 2)} sq.m` },
          { label: 'Skirting / perimeter', value: `${fmt(perim, 1)} rft` },
          { label: 'Gross wall area', value: `${fmt(perim * h, 0)} sq.ft` },
          { label: 'Room volume', value: `${fmt(area * h, 0)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'parking',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Parking bay area',
    description: 'Estimate area required for resident and visitor car bays plus drive aisle.',
    fields: [
      { key: 'bays', label: 'Number of car bays', type: 'number', defaultValue: 2, min: 1, step: 1 },
      { key: 'bayArea', label: 'Area per bay (sq.m)', type: 'number', defaultValue: 15, min: 10, step: 0.5 },
      { key: 'aislePct', label: 'Driveway allowance (%)', type: 'number', defaultValue: 35, min: 0 },
    ],
    compute: (v) => {
      const net = n(v.bays) * n(v.bayArea);
      const total = net * (1 + n(v.aislePct) / 100);
      return {
        primaryValue: `${fmt(total, 1)} sq.m`,
        primaryLabel: 'Total parking allocation',
        rows: [
          { label: 'Net stall area', value: `${fmt(net, 1)} sq.m` },
          { label: 'Total in sq.ft', value: `${fmt(total * 10.7639, 0)} sq.ft` },
          { label: 'Average per car (incl. aisle)', value: `${fmt(total / Math.max(1, n(v.bays)), 1)} sq.m` },
        ],
      };
    },
  },
  {
    slug: 'ramp',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Ramp geometry',
    description: 'Check driveway or barrier-free ramp length and slope percentage.',
    fields: [
      { key: 'rise', label: 'Vertical rise (m)', type: 'number', defaultValue: 0.6, min: 0.05, step: 0.05 },
      { key: 'ratio', label: 'Target ratio (1 : N)', type: 'number', defaultValue: 12, min: 4, step: 1 },
    ],
    compute: (v) => {
      const rise = n(v.rise); const ratio = Math.max(1, n(v.ratio));
      const run = rise * ratio;
      const slopeLen = Math.hypot(rise, run);
      return {
        primaryValue: `${fmt(run, 2)} m`,
        primaryLabel: 'Required horizontal run',
        rows: [
          { label: 'Inclined surface length', value: `${fmt(slopeLen, 2)} m` },
          { label: 'Gradient percentage', value: `${fmt((1 / ratio) * 100, 2)} %` },
          { label: 'Angle', value: `${fmt((Math.atan(1 / ratio) * 180) / Math.PI, 2)}°` },
        ],
      };
    },
  },
  {
    slug: 'scale',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Drawing scale',
    description: 'Convert sheet measurements directly to real-world dimensions at architectural scales.',
    fields: [
      { key: 'paperMm', label: 'Measured on drawing (mm)', type: 'number', defaultValue: 45, min: 0 },
      { key: 'scaleRatio', label: 'Drawing scale (1 : X)', type: 'number', defaultValue: 100, min: 1 },
    ],
    compute: (v) => {
      const realMm = n(v.paperMm) * n(v.scaleRatio, 100);
      const realM = realMm / 1000;
      return {
        primaryValue: `${fmt(realM, 2)} m`,
        primaryLabel: 'Actual site dimension',
        rows: [
          { label: 'In feet', value: `${fmt(realM * 3.28084, 2)} ft` },
          { label: 'In centimetres', value: `${fmt(realMm / 10, 1)} cm` },
          { label: 'In millimetres', value: `${fmt(realMm, 0)} mm` },
        ],
      };
    },
  },
  {
    slug: 'convert',
    category: 'land',
    categoryLabel: 'Land & planning',
    title: 'Unit converter',
    description: 'Convert common site lengths between metric and imperial architectural units.',
    fields: [
      { key: 'value', label: 'Measurement', type: 'number', defaultValue: 10, min: 0, step: 0.1 },
      { key: 'unit', label: 'From unit', type: 'select', defaultValue: 'm', options: LENGTH_UNIT_OPTIONS },
    ],
    compute: (v) => {
      const m = n(v.value) * (LENGTH_UNITS[s(v.unit, 'm')]?.toMetre ?? 1);
      return {
        primaryValue: `${fmt(m * 3.28084, 3)} ft`,
        primaryLabel: 'Length in feet',
        rows: [
          { label: 'Metres (m)', value: fmt(m, 4) },
          { label: 'Centimetres (cm)', value: fmt(m * 100, 2) },
          { label: 'Millimetres (mm)', value: fmt(m * 1000, 1) },
          { label: 'Inches (in)', value: fmt(m / 0.0254, 2) },
          { label: 'Yards (yd)', value: fmt(m / 0.9144, 3) },
        ],
      };
    },
  },

  /* ─── 2. Structure & earthwork (11) ─────────────────────────────────── */
  {
    slug: 'excavation',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Excavation volume',
    description: 'Estimate earthwork volume with optional soil bulking factor for cart-away.',
    fields: [
      { key: 'length', label: 'Length (m)', type: 'number', defaultValue: 10, min: 0 },
      { key: 'width', label: 'Width (m)', type: 'number', defaultValue: 8, min: 0 },
      { key: 'depth', label: 'Depth (m)', type: 'number', defaultValue: 1.5, min: 0, step: 0.1 },
      { key: 'bulk', label: 'Bulking factor (%)', type: 'number', defaultValue: 25, min: 0 },
    ],
    compute: (v) => {
      const vol = n(v.length) * n(v.width) * n(v.depth);
      const loose = vol * (1 + n(v.bulk) / 100);
      return {
        primaryValue: `${fmt(vol, 2)} m³`,
        primaryLabel: 'In-situ excavation volume',
        rows: [
          { label: 'In cubic feet', value: `${fmt(vol * 35.3147, 1)} cu.ft` },
          { label: 'Loose haulage volume', value: `${fmt(loose, 2)} m³` },
          { label: 'Tipper loads (approx. 6 m³)', value: `${Math.ceil(loose / 6)}` },
        ],
      };
    },
  },
  {
    slug: 'trench',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Foundation trench',
    description: 'Calculate trench excavation across total running foundation length.',
    fields: [
      { key: 'run', label: 'Total trench length (m)', type: 'number', defaultValue: 45, min: 0 },
      { key: 'width', label: 'Trench width (m)', type: 'number', defaultValue: 0.9, min: 0, step: 0.05 },
      { key: 'depth', label: 'Trench depth (m)', type: 'number', defaultValue: 1.2, min: 0, step: 0.05 },
    ],
    compute: (v) => {
      const vol = n(v.run) * n(v.width) * n(v.depth);
      return {
        primaryValue: `${fmt(vol, 2)} m³`,
        primaryLabel: 'Total trench volume',
        rows: [
          { label: 'In cubic feet', value: `${fmt(vol * 35.3147, 1)} cu.ft` },
          { label: 'PCC bed thickness (0.1 m)', value: `${fmt(n(v.run) * n(v.width) * 0.1, 2)} m³` },
        ],
      };
    },
  },
  {
    slug: 'backfill',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Backfill quantity',
    description: 'Net soil volume required around completed foundation elements.',
    fields: [
      { key: 'excavated', label: 'Excavated volume (m³)', type: 'number', defaultValue: 120, min: 0 },
      { key: 'concrete', label: 'Substructure concrete (m³)', type: 'number', defaultValue: 32, min: 0 },
      { key: 'compact', label: 'Compaction allowance (%)', type: 'number', defaultValue: 15, min: 0 },
    ],
    compute: (v) => {
      const net = Math.max(0, n(v.excavated) - n(v.concrete));
      const required = net * (1 + n(v.compact) / 100);
      return {
        primaryValue: `${fmt(required, 2)} m³`,
        primaryLabel: 'Required loose backfill',
        rows: [
          { label: 'Net compacted volume', value: `${fmt(net, 2)} m³` },
          { label: 'Surplus to cart away', value: `${fmt(Math.max(0, n(v.excavated) - required), 2)} m³` },
        ],
      };
    },
  },
  {
    slug: 'levelFill',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Plot filling & levelling',
    description: 'Estimate earth fill required to raise a low-lying plot to road or plinth level.',
    fields: [
      { key: 'areaSqft', label: 'Plot area (sq.ft)', type: 'number', defaultValue: 2178, min: 0 },
      { key: 'depthFt', label: 'Average fill depth (ft)', type: 'number', defaultValue: 2.5, min: 0, step: 0.25 },
      { key: 'settlement', label: 'Settlement factor (%)', type: 'number', defaultValue: 15, min: 0 },
    ],
    compute: (v) => {
      const netCuft = n(v.areaSqft) * n(v.depthFt);
      const totalCuft = netCuft * (1 + n(v.settlement) / 100);
      return {
        primaryValue: `${fmt(totalCuft / 35.3147, 1)} m³`,
        primaryLabel: 'Total earth fill required',
        rows: [
          { label: 'Fill in cubic feet', value: `${fmt(totalCuft, 0)} cu.ft` },
          { label: 'Loads (100 cu.ft unit)', value: `${fmt(totalCuft / 100, 1)} units` },
          { label: 'Approx. 6 m³ tipper trips', value: `${Math.ceil(totalCuft / 35.3147 / 6)}` },
        ],
      };
    },
  },
  {
    slug: 'footing',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Isolated footing concrete',
    description: 'Compute concrete volume for rectangular pad footings.',
    fields: [
      { key: 'count', label: 'Number of footings', type: 'number', defaultValue: 12, min: 1, step: 1 },
      { key: 'length', label: 'Length (m)', type: 'number', defaultValue: 1.5, min: 0, step: 0.1 },
      { key: 'width', label: 'Width (m)', type: 'number', defaultValue: 1.5, min: 0, step: 0.1 },
      { key: 'depth', label: 'Thickness (m)', type: 'number', defaultValue: 0.45, min: 0, step: 0.05 },
    ],
    compute: (v) => {
      const vol = n(v.count) * n(v.length) * n(v.width) * n(v.depth);
      return {
        primaryValue: `${fmt(vol, 2)} m³`,
        primaryLabel: 'Wet concrete volume',
        rows: [
          { label: 'Volume per footing', value: `${fmt(n(v.length) * n(v.width) * n(v.depth), 3)} m³` },
          { label: 'In cubic feet', value: `${fmt(vol * 35.3147, 1)} cu.ft` },
          { label: 'With 5% wastage', value: `${fmt(vol * 1.05, 2)} m³` },
        ],
      };
    },
  },
  {
    slug: 'column',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'RCC column concrete',
    description: 'Estimate concrete volume across identical rectangular structural columns.',
    fields: [
      { key: 'count', label: 'Column count', type: 'number', defaultValue: 12, min: 1, step: 1 },
      { key: 'b', label: 'Width (mm)', type: 'number', defaultValue: 230, min: 100 },
      { key: 'd', label: 'Depth (mm)', type: 'number', defaultValue: 380, min: 100 },
      { key: 'h', label: 'Clear height (m)', type: 'number', defaultValue: 3.15, min: 0.5, step: 0.05 },
    ],
    compute: (v) => {
      const one = (n(v.b) / 1000) * (n(v.d) / 1000) * n(v.h);
      const total = one * n(v.count);
      return {
        primaryValue: `${fmt(total, 2)} m³`,
        primaryLabel: 'Total column concrete',
        rows: [
          { label: 'Per column volume', value: `${fmt(one, 3)} m³` },
          { label: 'Formwork area (all sides)', value: `${fmt(2 * ((n(v.b) + n(v.d)) / 1000) * n(v.h) * n(v.count), 1)} m²` },
          { label: 'Estimated steel (~2%)', value: `${fmt(total * 157, 0)} kg` },
        ],
      };
    },
  },
  {
    slug: 'beam',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'RCC beam concrete',
    description: 'Concrete quantity and shuttering contact area for floor or plinth beams.',
    fields: [
      { key: 'length', label: 'Total beam length (m)', type: 'number', defaultValue: 40, min: 0 },
      { key: 'b', label: 'Beam width (mm)', type: 'number', defaultValue: 230, min: 100 },
      { key: 'd', label: 'Beam depth (mm)', type: 'number', defaultValue: 450, min: 150 },
    ],
    compute: (v) => {
      const b = n(v.b) / 1000; const d = n(v.d) / 1000; const l = n(v.length);
      const vol = l * b * d;
      return {
        primaryValue: `${fmt(vol, 2)} m³`,
        primaryLabel: 'Total beam concrete',
        rows: [
          { label: 'Soffit + sides formwork', value: `${fmt(l * (b + 2 * d), 1)} m²` },
          { label: 'Estimated steel (~1.5%)', value: `${fmt(vol * 118, 0)} kg` },
          { label: 'In cubic feet', value: `${fmt(vol * 35.3147, 1)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'slab',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'RCC slab concrete',
    description: 'Calculate wet slab volume, dry mix ratio and ready-mix allowance.',
    fields: [
      { key: 'areaSqft', label: 'Slab area (sq.ft)', type: 'number', defaultValue: 1400, min: 0 },
      { key: 'thicknessMm', label: 'Slab thickness (mm)', type: 'number', defaultValue: 125, min: 75, step: 5 },
    ],
    compute: (v) => {
      const areaM2 = n(v.areaSqft) * 0.092903;
      const vol = areaM2 * (n(v.thicknessMm) / 1000);
      return {
        primaryValue: `${fmt(vol, 2)} m³`,
        primaryLabel: 'Wet concrete volume',
        rows: [
          { label: 'With 5% pump wastage', value: `${fmt(vol * 1.05, 2)} m³` },
          { label: 'Approx. M20 cement bags', value: `${Math.ceil(vol * 8)} bags` },
          { label: 'Approx. reinforcement (~1%)', value: `${fmt(vol * 78.5, 0)} kg` },
        ],
      };
    },
  },
  {
    slug: 'steel',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Reinforcement steel weight',
    description: 'Calculate rebar weight using the standard D²/162 formula.',
    fields: [
      { key: 'dia', label: 'Bar diameter (mm)', type: 'select', defaultValue: '12', options: [
        { value: '8', label: '8 mm' }, { value: '10', label: '10 mm' }, { value: '12', label: '12 mm' },
        { value: '16', label: '16 mm' }, { value: '20', label: '20 mm' }, { value: '25', label: '25 mm' },
      ] },
      { key: 'length', label: 'Length per bar (m)', type: 'number', defaultValue: 12, min: 0 },
      { key: 'count', label: 'Number of bars', type: 'number', defaultValue: 20, min: 1, step: 1 },
    ],
    compute: (v) => {
      const d = n(v.dia, 12);
      const unitWt = (d * d) / 162.2;
      const total = unitWt * n(v.length) * n(v.count);
      return {
        primaryValue: `${fmt(total, 1)} kg`,
        primaryLabel: 'Total steel weight',
        rows: [
          { label: 'Unit weight (kg/m)', value: `${fmt(unitWt, 3)} kg/m` },
          { label: 'Total running length', value: `${fmt(n(v.length) * n(v.count), 1)} m` },
          { label: 'Metric tonnes', value: `${fmt(total / 1000, 3)} MT` },
        ],
      };
    },
  },
  {
    slug: 'barSchedule',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Bar bending schedule',
    description: 'Quick cutting length estimate for straight bars with hook/lap allowance.',
    fields: [
      { key: 'span', label: 'Clear span (m)', type: 'number', defaultValue: 4.5, min: 0.5, step: 0.1 },
      { key: 'spacing', label: 'Bar spacing (mm c/c)', type: 'number', defaultValue: 150, min: 75, step: 25 },
      { key: 'width', label: 'Distribution width (m)', type: 'number', defaultValue: 3.6, min: 0.5, step: 0.1 },
      { key: 'dia', label: 'Bar diameter (mm)', type: 'number', defaultValue: 10, min: 6 },
    ],
    compute: (v) => {
      const count = Math.ceil((n(v.width) * 1000) / Math.max(50, n(v.spacing))) + 1;
      const cutLen = n(v.span) + 0.08 * (n(v.dia) / 10);
      const totalLen = count * cutLen;
      const wt = totalLen * ((n(v.dia) * n(v.dia)) / 162.2);
      return {
        primaryValue: `${fmt(wt, 1)} kg`,
        primaryLabel: 'Scheduled steel weight',
        rows: [
          { label: 'Number of bars', value: `${count}` },
          { label: 'Cut length per bar', value: `${fmt(cutLen, 2)} m` },
          { label: 'Total running metres', value: `${fmt(totalLen, 1)} m` },
        ],
      };
    },
  },
  {
    slug: 'formwork',
    category: 'structure',
    categoryLabel: 'Structure & earthwork',
    title: 'Formwork & shuttering',
    description: 'Estimate contact surface area and plywood sheets required for slab/beam shuttering.',
    fields: [
      { key: 'areaSqft', label: 'Slab / surface area (sq.ft)', type: 'number', defaultValue: 1200, min: 0 },
      { key: 'edgeAdd', label: 'Beam/edge factor (%)', type: 'number', defaultValue: 20, min: 0 },
    ],
    compute: (v) => {
      const totalSqft = n(v.areaSqft) * (1 + n(v.edgeAdd) / 100);
      const sheets = Math.ceil(totalSqft / 32);
      return {
        primaryValue: `${fmt(totalSqft, 0)} sq.ft`,
        primaryLabel: 'Total shuttering contact area',
        rows: [
          { label: 'In square metres', value: `${fmt(totalSqft * 0.092903, 1)} sq.m` },
          { label: '8×4 ft plywood sheets', value: `${sheets} sheets` },
        ],
      };
    },
  },

  /* ─── 3. Masonry & materials (9) ────────────────────────────────────── */
  {
    slug: 'material',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Material estimator',
    description: 'Quick thumb-rule material breakdown for residential construction.',
    fields: [
      { key: 'buaSqft', label: 'Built-up area (sq.ft)', type: 'number', defaultValue: 2000, min: 100 },
    ],
    compute: (v) => {
      const a = n(v.buaSqft, 2000);
      return {
        primaryValue: `${Math.ceil(a * 0.4)} bags`,
        primaryLabel: 'Estimated cement (50 kg bags)',
        rows: [
          { label: 'Reinforcement steel', value: `${fmt(a * 3.8, 0)} kg` },
          { label: 'M-sand / river sand', value: `${fmt(a * 1.8, 0)} cu.ft` },
          { label: 'Coarse aggregate', value: `${fmt(a * 1.35, 0)} cu.ft` },
          { label: 'Paint (2 coats)', value: `${fmt(a * 0.18, 0)} L` },
        ],
      };
    },
  },
  {
    slug: 'brick',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Brick / block count',
    description: 'Estimate masonry units and mortar for solid or laterite block walls.',
    fields: [
      { key: 'wallArea', label: 'Net wall area (sq.ft)', type: 'number', defaultValue: 400, min: 0 },
      { key: 'unitType', label: 'Unit size', type: 'select', defaultValue: 'laterite', options: [
        { value: 'laterite', label: 'Laterite block (35×20×15 cm)' },
        { value: 'solid8', label: 'Solid concrete block 8"' },
        { value: 'solid6', label: 'Solid concrete block 6"' },
        { value: 'brick9', label: 'Clay brick 9" wall' },
      ] },
      { key: 'waste', label: 'Breakage / wastage (%)', type: 'number', defaultValue: 5, min: 0 },
    ],
    compute: (v) => {
      const areaM2 = n(v.wallArea) * 0.092903;
      const perM2: Record<string, number> = { laterite: 13.5, solid8: 12.5, solid6: 12.5, brick9: 112 };
      const count = Math.ceil(areaM2 * (perM2[s(v.unitType, 'laterite')] ?? 13.5) * (1 + n(v.waste) / 100));
      return {
        primaryValue: `${fmt(count, 0)} units`,
        primaryLabel: 'Estimated masonry units',
        rows: [
          { label: 'Wall area (sq.m)', value: `${fmt(areaM2, 2)} sq.m` },
          { label: 'Approx. mortar cement', value: `${Math.ceil(areaM2 * 0.22)} bags` },
        ],
      };
    },
  },
  {
    slug: 'wallVolume',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Wall volume',
    description: 'Gross and net masonry volume after subtracting doors and windows.',
    fields: [
      { key: 'length', label: 'Wall length (m)', type: 'number', defaultValue: 12, min: 0 },
      { key: 'height', label: 'Wall height (m)', type: 'number', defaultValue: 3.15, min: 0 },
      { key: 'thickness', label: 'Wall thickness (mm)', type: 'number', defaultValue: 200, min: 75 },
      { key: 'openings', label: 'Openings area (m²)', type: 'number', defaultValue: 4.2, min: 0 },
    ],
    compute: (v) => {
      const netArea = Math.max(0, n(v.length) * n(v.height) - n(v.openings));
      const vol = netArea * (n(v.thickness) / 1000);
      return {
        primaryValue: `${fmt(vol, 2)} m³`,
        primaryLabel: 'Net masonry volume',
        rows: [
          { label: 'Net wall face area', value: `${fmt(netArea, 2)} m²` },
          { label: 'In cubic feet', value: `${fmt(vol * 35.3147, 1)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'concreteMix',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Concrete mix ratios',
    description: 'Cement bags, sand and aggregate quantities for M15, M20 or M25 concrete.',
    fields: [
      { key: 'wetVol', label: 'Wet concrete volume (m³)', type: 'number', defaultValue: 10, min: 0.1, step: 0.5 },
      { key: 'grade', label: 'Nominal mix grade', type: 'select', defaultValue: 'm20', options: [
        { value: 'm15', label: 'M15 (1 : 2 : 4)' },
        { value: 'm20', label: 'M20 (1 : 1.5 : 3)' },
        { value: 'm25', label: 'M25 (1 : 1 : 2)' },
      ] },
    ],
    compute: (v) => {
      const dry = n(v.wetVol) * 1.54;
      const ratios: Record<string, [number, number, number]> = { m15: [1, 2, 4], m20: [1, 1.5, 3], m25: [1, 1, 2] };
      const [c, sa, ag] = ratios[s(v.grade, 'm20')] ?? [1, 1.5, 3];
      const sum = c + sa + ag;
      const cementM3 = (dry * c) / sum;
      const bags = Math.ceil(cementM3 / 0.0347);
      const sandM3 = (dry * sa) / sum;
      const aggM3 = (dry * ag) / sum;
      return {
        primaryValue: `${bags} bags`,
        primaryLabel: 'Cement required (50 kg)',
        rows: [
          { label: 'Dry volume (×1.54)', value: `${fmt(dry, 2)} m³` },
          { label: 'Fine sand', value: `${fmt(sandM3, 2)} m³ (${fmt(sandM3 * 35.3147, 0)} cu.ft)` },
          { label: 'Coarse aggregate', value: `${fmt(aggM3, 2)} m³ (${fmt(aggM3 * 35.3147, 0)} cu.ft)` },
        ],
      };
    },
  },
  {
    slug: 'mortar',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Mortar mix calculator',
    description: 'Cement and sand needed for bricklaying or plastering mortar.',
    fields: [
      { key: 'wetVol', label: 'Wet mortar volume (m³)', type: 'number', defaultValue: 2, min: 0.1, step: 0.1 },
      { key: 'ratio', label: 'Cement : Sand ratio', type: 'select', defaultValue: '6', options: [
        { value: '4', label: '1 : 4 (ceiling plaster)' },
        { value: '5', label: '1 : 5 (internal plaster)' },
        { value: '6', label: '1 : 6 (blockwork)' },
      ] },
    ],
    compute: (v) => {
      const dry = n(v.wetVol) * 1.33;
      const sandRatio = n(v.ratio, 6);
      const cM3 = dry / (1 + sandRatio);
      const sM3 = (dry * sandRatio) / (1 + sandRatio);
      return {
        primaryValue: `${Math.ceil(cM3 / 0.0347)} bags`,
        primaryLabel: 'Cement bags (50 kg)',
        rows: [
          { label: 'Dry mortar volume', value: `${fmt(dry, 2)} m³` },
          { label: 'Screened sand', value: `${fmt(sM3, 2)} m³ (${fmt(sM3 * 35.3147, 0)} cu.ft)` },
        ],
      };
    },
  },
  {
    slug: 'blockVolume',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Individual block volume',
    description: 'Volume and approximate load count for custom block sizes.',
    fields: [
      { key: 'l', label: 'Length (mm)', type: 'number', defaultValue: 400 },
      { key: 'w', label: 'Width (mm)', type: 'number', defaultValue: 200 },
      { key: 'h', label: 'Height (mm)', type: 'number', defaultValue: 200 },
      { key: 'qty', label: 'Quantity', type: 'number', defaultValue: 500, min: 1 },
    ],
    compute: (v) => {
      const unit = (n(v.l) * n(v.w) * n(v.h)) / 1e9;
      return {
        primaryValue: `${fmt(unit * n(v.qty), 2)} m³`,
        primaryLabel: 'Total block volume',
        rows: [
          { label: 'Volume per block', value: `${fmt(unit, 4)} m³` },
          { label: 'Units per cubic metre', value: `${fmt(1 / Math.max(0.0001, unit), 1)}` },
        ],
      };
    },
  },
  {
    slug: 'bulkWeight',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Bulk material weight',
    description: 'Convert loose volume of sand, stone or aggregate to metric tonnes.',
    fields: [
      { key: 'volM3', label: 'Volume (m³)', type: 'number', defaultValue: 6, min: 0 },
      { key: 'density', label: 'Material', type: 'select', defaultValue: '1600', options: [
        { value: '1600', label: 'Dry sand (1,600 kg/m³)' },
        { value: '1500', label: 'Crushed aggregate (1,500 kg/m³)' },
        { value: '1440', label: 'Cement (1,440 kg/m³)' },
        { value: '2400', label: 'RCC concrete (2,400 kg/m³)' },
        { value: '1800', label: 'Compacted earth (1,800 kg/m³)' },
      ] },
    ],
    compute: (v) => {
      const kg = n(v.volM3) * n(v.density, 1600);
      return {
        primaryValue: `${fmt(kg / 1000, 2)} MT`,
        primaryLabel: 'Total estimated weight',
        rows: [
          { label: 'Weight in kg', value: `${fmt(kg, 0)} kg` },
          { label: 'Volume in cu.ft', value: `${fmt(n(v.volM3) * 35.3147, 1)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'bagVolume',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Cement bag volume',
    description: 'Convert cement weight or bag counts into dry volume equivalents.',
    fields: [
      { key: 'bags', label: 'Number of 50 kg bags', type: 'number', defaultValue: 50, min: 1 },
    ],
    compute: (v) => {
      const b = n(v.bags, 50);
      return {
        primaryValue: `${fmt(b * 0.0347, 2)} m³`,
        primaryLabel: 'Equivalent dry volume',
        rows: [
          { label: 'Total weight', value: `${fmt(b * 50, 0)} kg (${fmt(b * 0.05, 2)} MT)` },
          { label: 'In cubic feet', value: `${fmt(b * 1.226, 1)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'aggregate',
    category: 'masonry',
    categoryLabel: 'Masonry & materials',
    title: 'Aggregate blend',
    description: 'Split total coarse aggregate into 20 mm and 12 mm metal fractions.',
    fields: [
      { key: 'totalM3', label: 'Total coarse aggregate (m³)', type: 'number', defaultValue: 8, min: 0 },
      { key: 'pct20', label: '20 mm share (%)', type: 'number', defaultValue: 60, min: 0 },
    ],
    compute: (v) => {
      const p20 = Math.min(100, Math.max(0, n(v.pct20, 60)));
      const v20 = (n(v.totalM3) * p20) / 100;
      const v12 = n(v.totalM3) - v20;
      return {
        primaryValue: `${fmt(v20, 2)} m³`,
        primaryLabel: '20 mm aggregate share',
        rows: [
          { label: '12 mm aggregate share', value: `${fmt(v12, 2)} m³` },
          { label: '20 mm in cu.ft', value: `${fmt(v20 * 35.3147, 0)} cu.ft` },
          { label: '12 mm in cu.ft', value: `${fmt(v12 * 35.3147, 0)} cu.ft` },
        ],
      };
    },
  },

  /* ─── 4. Finishes & interiors (12) ──────────────────────────────────── */
  {
    slug: 'plaster',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Plaster quantity',
    description: 'Estimate cement and sand needed for internal or external plastering.',
    fields: [
      { key: 'areaSqft', label: 'Surface area (sq.ft)', type: 'number', defaultValue: 1000, min: 0 },
      { key: 'thicknessMm', label: 'Plaster thickness (mm)', type: 'number', defaultValue: 12, min: 6 },
      { key: 'ratio', label: 'Mix ratio', type: 'select', defaultValue: '5', options: [
        { value: '4', label: '1 : 4 (ceiling / exterior)' },
        { value: '5', label: '1 : 5 (standard internal)' },
        { value: '6', label: '1 : 6 (economical)' },
      ] },
    ],
    compute: (v) => {
      const m2 = n(v.areaSqft) * 0.092903;
      const dry = m2 * (n(v.thicknessMm) / 1000) * 1.35 * 1.15;
      const r = n(v.ratio, 5);
      const bags = Math.ceil(dry / (1 + r) / 0.0347);
      const sandM3 = (dry * r) / (1 + r);
      return {
        primaryValue: `${bags} bags`,
        primaryLabel: 'Cement required',
        rows: [
          { label: 'Area in sq.m', value: `${fmt(m2, 1)} sq.m` },
          { label: 'Screened river/M-sand', value: `${fmt(sandM3 * 35.3147, 0)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'paint',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Interior & exterior paint',
    description: 'Calculate primer and emulsion litres based on wall area and coats.',
    fields: [
      { key: 'areaSqft', label: 'Paintable area (sq.ft)', type: 'number', defaultValue: 2200, min: 0 },
      { key: 'coats', label: 'Number of coats', type: 'number', defaultValue: 2, min: 1, step: 1 },
      { key: 'coverage', label: 'Coverage per litre (sq.ft/coat)', type: 'number', defaultValue: 130, min: 40 },
    ],
    compute: (v) => {
      const litres = (n(v.areaSqft) * n(v.coats)) / Math.max(10, n(v.coverage, 130));
      const primer = n(v.areaSqft) / 120;
      return {
        primaryValue: `${fmt(litres, 1)} L`,
        primaryLabel: 'Topcoat paint required',
        rows: [
          { label: 'Primer required (1 coat)', value: `${fmt(primer, 1)} L` },
          { label: '20 L drums (approx.)', value: `${Math.ceil(litres / 20)}` },
          { label: 'Putty estimate (2 coats)', value: `${fmt(n(v.areaSqft) / 16, 0)} kg` },
        ],
      };
    },
  },
  {
    slug: 'tiles',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Floor & wall tiles',
    description: 'Count tile boxes needed with cutting and layout wastage.',
    fields: [
      { key: 'areaSqft', label: 'Floor/wall area (sq.ft)', type: 'number', defaultValue: 900, min: 0 },
      { key: 'tileSize', label: 'Tile format', type: 'select', defaultValue: '4', options: [
        { value: '4', label: '600 × 600 mm (2×2 ft)' },
        { value: '8', label: '1200 × 600 mm (4×2 ft)' },
        { value: '6.25', label: '800 × 800 mm' },
        { value: '2', label: '600 × 300 mm (wall tile)' },
      ] },
      { key: 'waste', label: 'Wastage (%)', type: 'number', defaultValue: 10, min: 0 },
    ],
    compute: (v) => {
      const total = n(v.areaSqft) * (1 + n(v.waste) / 100);
      const count = Math.ceil(total / n(v.tileSize, 4));
      return {
        primaryValue: `${count} tiles`,
        primaryLabel: 'Tiles required (incl. waste)',
        rows: [
          { label: 'Gross order area', value: `${fmt(total, 0)} sq.ft` },
          { label: 'Approx. boxes (16 sq.ft)', value: `${Math.ceil(total / 16)} boxes` },
        ],
      };
    },
  },
  {
    slug: 'tileAdhesive',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Tile adhesive',
    description: 'Estimate polymer-modified adhesive bags for thin-bed stone or porcelain laying.',
    fields: [
      { key: 'areaSqft', label: 'Tiled area (sq.ft)', type: 'number', defaultValue: 900, min: 0 },
      { key: 'rate', label: 'Coverage per 20 kg bag (sq.ft)', type: 'number', defaultValue: 40, min: 15 },
    ],
    compute: (v) => {
      const bags = Math.ceil(n(v.areaSqft) / Math.max(10, n(v.rate, 40)));
      return {
        primaryValue: `${bags} bags`,
        primaryLabel: '20 kg adhesive bags',
        rows: [
          { label: 'Total adhesive weight', value: `${bags * 20} kg` },
          { label: 'Approx. grout needed', value: `${fmt(n(v.areaSqft) * 0.04, 1)} kg` },
        ],
      };
    },
  },
  {
    slug: 'floorScreed',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Floor screed mortar',
    description: 'Estimate levelling bed volume under Kota stone, terrazzo or timber.',
    fields: [
      { key: 'areaSqft', label: 'Floor area (sq.ft)', type: 'number', defaultValue: 1100, min: 0 },
      { key: 'thicknessMm', label: 'Screed thickness (mm)', type: 'number', defaultValue: 40, min: 15 },
    ],
    compute: (v) => {
      const m3 = n(v.areaSqft) * 0.092903 * (n(v.thicknessMm) / 1000);
      const dry = m3 * 1.33;
      return {
        primaryValue: `${fmt(m3, 2)} m³`,
        primaryLabel: 'Wet screed volume',
        rows: [
          { label: 'Cement (1:4 mix)', value: `${Math.ceil(dry / 5 / 0.0347)} bags` },
          { label: 'M-sand required', value: `${fmt((dry * 0.8) * 35.3147, 0)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'waterproof',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Waterproofing chemical',
    description: 'Estimate acrylic or cementitious waterproofing coat for roofs and wet areas.',
    fields: [
      { key: 'areaSqft', label: 'Protected area (sq.ft)', type: 'number', defaultValue: 850, min: 0 },
      { key: 'coats', label: 'Number of coats', type: 'number', defaultValue: 2, min: 1 },
    ],
    compute: (v) => {
      const kg = (n(v.areaSqft) * n(v.coats)) / 22;
      return {
        primaryValue: `${fmt(kg, 1)} kg`,
        primaryLabel: 'Waterproofing compound',
        rows: [
          { label: 'Area in sq.m', value: `${fmt(n(v.areaSqft) * 0.092903, 1)} sq.m` },
          { label: '10 kg buckets', value: `${Math.ceil(kg / 10)}` },
        ],
      };
    },
  },
  {
    slug: 'ceiling',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'False ceiling gypsum',
    description: 'Board count and framing estimate for gypsum or timber soffit ceilings.',
    fields: [
      { key: 'areaSqft', label: 'Ceiling area (sq.ft)', type: 'number', defaultValue: 650, min: 0 },
      { key: 'waste', label: 'Wastage (%)', type: 'number', defaultValue: 8, min: 0 },
    ],
    compute: (v) => {
      const gross = n(v.areaSqft) * (1 + n(v.waste) / 100);
      return {
        primaryValue: `${Math.ceil(gross / 24)} boards`,
        primaryLabel: '6×4 ft gypsum boards',
        rows: [
          { label: 'Gross order area', value: `${fmt(gross, 0)} sq.ft` },
          { label: 'GI channel framing (approx.)', value: `${fmt(n(v.areaSqft) * 0.45, 0)} rft` },
        ],
      };
    },
  },
  {
    slug: 'partition',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Drywall partition',
    description: 'Calculate double-side board area and stud framing for interior partitions.',
    fields: [
      { key: 'lengthFt', label: 'Partition length (ft)', type: 'number', defaultValue: 18, min: 1 },
      { key: 'heightFt', label: 'Partition height (ft)', type: 'number', defaultValue: 10, min: 7 },
    ],
    compute: (v) => {
      const face = n(v.lengthFt) * n(v.heightFt);
      const boardArea = face * 2 * 1.08;
      return {
        primaryValue: `${Math.ceil(boardArea / 32)} sheets`,
        primaryLabel: '8×4 ft boards (both faces)',
        rows: [
          { label: 'Net partition elevation', value: `${fmt(face, 0)} sq.ft` },
          { label: 'Vertical studs (600 mm c/c)', value: `${Math.ceil(n(v.lengthFt) / 2) + 1}` },
        ],
      };
    },
  },
  {
    slug: 'roof',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Pitched roof area',
    description: 'True sloped roof surface area calculated from plan footprint and pitch angle.',
    fields: [
      { key: 'planSqft', label: 'Plan roof footprint (sq.ft)', type: 'number', defaultValue: 1600, min: 0 },
      { key: 'pitchDeg', label: 'Roof pitch (degrees)', type: 'number', defaultValue: 26, min: 0, max: 60 } as CalcField,
    ],
    compute: (v) => {
      const rad = (n(v.pitchDeg, 26) * Math.PI) / 180;
      const factor = 1 / Math.max(0.2, Math.cos(rad));
      const trueArea = n(v.planSqft) * factor;
      return {
        primaryValue: `${fmt(trueArea, 0)} sq.ft`,
        primaryLabel: 'Actual sloped roof area',
        rows: [
          { label: 'Slope multiplier', value: `×${fmt(factor, 3)}` },
          { label: 'Area in sq.m', value: `${fmt(trueArea * 0.092903, 1)} sq.m` },
        ],
      };
    },
  },
  {
    slug: 'roofTiles',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Clay roof tiles',
    description: 'Count Mangalore clay tiles needed for Kerala pitched eaves and courtyards.',
    fields: [
      { key: 'slopedSqft', label: 'Sloped roof area (sq.ft)', type: 'number', defaultValue: 1780, min: 0 },
      { key: 'perSqft', label: 'Tiles per sq.ft', type: 'number', defaultValue: 1.5, min: 0.8, step: 0.1 },
    ],
    compute: (v) => {
      const count = Math.ceil(n(v.slopedSqft) * n(v.perSqft, 1.5) * 1.05);
      return {
        primaryValue: `${fmt(count, 0)} tiles`,
        primaryLabel: 'Mangalore clay tiles (incl. 5%)',
        rows: [
          { label: 'Ridge tiles (approx.)', value: `${Math.ceil(Math.sqrt(n(v.slopedSqft)) * 0.9)}` },
          { label: 'Sloped area in sq.m', value: `${fmt(n(v.slopedSqft) * 0.092903, 1)} sq.m` },
        ],
      };
    },
  },
  {
    slug: 'skirting',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Skirting & trim',
    description: 'Running length and tile strips required after subtracting door openings.',
    fields: [
      { key: 'perimeterFt', label: 'Total room perimeter (ft)', type: 'number', defaultValue: 240, min: 0 },
      { key: 'doorDeductions', label: 'Door width deductions (ft)', type: 'number', defaultValue: 24, min: 0 },
      { key: 'heightIn', label: 'Skirting height (in)', type: 'number', defaultValue: 4, min: 2 },
    ],
    compute: (v) => {
      const net = Math.max(0, n(v.perimeterFt) - n(v.doorDeductions));
      const sqft = net * (n(v.heightIn, 4) / 12) * 1.08;
      return {
        primaryValue: `${fmt(net, 0)} rft`,
        primaryLabel: 'Net skirting length',
        rows: [
          { label: 'Length in metres', value: `${fmt(net * 0.3048, 1)} m` },
          { label: 'Material area (incl. 8%)', value: `${fmt(sqft, 1)} sq.ft` },
        ],
      };
    },
  },
  {
    slug: 'furniture',
    category: 'finishes',
    categoryLabel: 'Finishes & interiors',
    title: 'Joinery & cabinet sheets',
    description: 'Estimate commercial plywood and laminate sheets for wardrobes and kitchens.',
    fields: [
      { key: 'frontSqft', label: 'Elevation cabinet area (sq.ft)', type: 'number', defaultValue: 180, min: 0 },
    ],
    compute: (v) => {
      const a = n(v.frontSqft);
      const plySheets = Math.ceil((a * 2.75) / 32);
      const lamSheets = Math.ceil((a * 1.8) / 32);
      return {
        primaryValue: `${plySheets} sheets`,
        primaryLabel: '8×4 ft plywood estimate',
        rows: [
          { label: 'Outer/inner laminate sheets', value: `${lamSheets} sheets` },
          { label: 'Approx. edge-band tape', value: `${fmt(a * 1.5, 0)} m` },
        ],
      };
    },
  },

  /* ─── 5. MEP & services (7) ─────────────────────────────────────────── */
  {
    slug: 'rectTank',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Rectangular water tank',
    description: 'Storage capacity in litres for underground sumps and overhead tanks.',
    fields: [
      { key: 'l', label: 'Internal length (m)', type: 'number', defaultValue: 2.5, min: 0.2, step: 0.1 },
      { key: 'w', label: 'Internal width (m)', type: 'number', defaultValue: 2.0, min: 0.2, step: 0.1 },
      { key: 'd', label: 'Water depth (m)', type: 'number', defaultValue: 1.8, min: 0.2, step: 0.1 },
    ],
    compute: (v) => {
      const m3 = n(v.l) * n(v.w) * n(v.d);
      return {
        primaryValue: `${fmt(m3 * 1000, 0)} L`,
        primaryLabel: 'Effective water capacity',
        rows: [
          { label: 'Volume in m³', value: `${fmt(m3, 2)} m³` },
          { label: 'Volume in cu.ft', value: `${fmt(m3 * 35.3147, 1)} cu.ft` },
        ],
      };
    },
  },
  {
    slug: 'cylTank',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Cylindrical tank / well',
    description: 'Volume and capacity for circular wells, septic tanks and water drums.',
    fields: [
      { key: 'dia', label: 'Internal diameter (m)', type: 'number', defaultValue: 1.5, min: 0.2, step: 0.1 },
      { key: 'depth', label: 'Water depth (m)', type: 'number', defaultValue: 3.0, min: 0.2, step: 0.1 },
    ],
    compute: (v) => {
      const r = n(v.dia) / 2;
      const m3 = Math.PI * r * r * n(v.depth);
      return {
        primaryValue: `${fmt(m3 * 1000, 0)} L`,
        primaryLabel: 'Water holding capacity',
        rows: [
          { label: 'Volume in m³', value: `${fmt(m3, 2)} m³` },
          { label: 'Diameter in feet', value: `${fmt(n(v.dia) * 3.28084, 2)} ft` },
        ],
      };
    },
  },
  {
    slug: 'waterDemand',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Daily water demand',
    description: 'Estimate domestic storage sizing from household occupancy.',
    fields: [
      { key: 'people', label: 'Occupants', type: 'number', defaultValue: 5, min: 1, step: 1 },
      { key: 'lpcd', label: 'Usage (L / person / day)', type: 'number', defaultValue: 135, min: 50 },
      { key: 'days', label: 'Reserve days', type: 'number', defaultValue: 2, min: 1 },
    ],
    compute: (v) => {
      const daily = n(v.people) * n(v.lpcd);
      const total = daily * n(v.days);
      return {
        primaryValue: `${fmt(daily, 0)} L/day`,
        primaryLabel: 'Estimated daily demand',
        rows: [
          { label: 'Suggested sump storage', value: `${fmt(total, 0)} L` },
          { label: 'Overhead tank (1 day)', value: `${fmt(daily, 0)} L` },
        ],
      };
    },
  },
  {
    slug: 'pipe',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Pipe sizing & velocity',
    description: 'Check flow velocity inside water supply lines from pipe bore and flow rate.',
    fields: [
      { key: 'diaMm', label: 'Internal pipe bore (mm)', type: 'number', defaultValue: 25, min: 10 },
      { key: 'flowLpm', label: 'Flow rate (L / min)', type: 'number', defaultValue: 30, min: 1 },
    ],
    compute: (v) => {
      const areaM2 = Math.PI * Math.pow(n(v.diaMm) / 2000, 2);
      const flowM3s = n(v.flowLpm) / 60000;
      const vel = flowM3s / Math.max(1e-7, areaM2);
      return {
        primaryValue: `${fmt(vel, 2)} m/s`,
        primaryLabel: 'Estimated water velocity',
        rows: [
          { label: 'Internal cross-section', value: `${fmt(areaM2 * 1e6, 1)} mm²` },
          { label: 'Guideline range', value: '0.6 – 1.8 m/s (quiet flow)' },
        ],
      };
    },
  },
  {
    slug: 'electrical',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Connected electrical load',
    description: 'Approximate domestic power load in kW and main breaker rating.',
    fields: [
      { key: 'areaSqft', label: 'Built-up area (sq.ft)', type: 'number', defaultValue: 2400, min: 100 },
      { key: 'acCount', label: 'Split AC units (1.5T)', type: 'number', defaultValue: 3, min: 0, step: 1 },
    ],
    compute: (v) => {
      const baseKw = n(v.areaSqft) * 0.0022;
      const acKw = n(v.acCount) * 1.8;
      const totalKw = baseKw + acKw;
      const amps = (totalKw * 1000) / (230 * 0.9);
      return {
        primaryValue: `${fmt(totalKw, 2)} kW`,
        primaryLabel: 'Connected load estimate',
        rows: [
          { label: 'Demand load (70% diversity)', value: `${fmt(totalKw * 0.7, 2)} kW` },
          { label: '1-phase current equiv.', value: `${fmt(amps, 0)} A` },
        ],
      };
    },
  },
  {
    slug: 'lighting',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Lighting lumens & fixtures',
    description: 'Estimate fixture count for living, dining, bedroom or study lux targets.',
    fields: [
      { key: 'areaM2', label: 'Room area (m²)', type: 'number', defaultValue: 24, min: 1 },
      { key: 'lux', label: 'Target illuminance (lux)', type: 'number', defaultValue: 180, min: 50 },
      { key: 'fixtureLm', label: 'Lumens per fixture', type: 'number', defaultValue: 720, min: 100 },
    ],
    compute: (v) => {
      const totalLm = (n(v.areaM2) * n(v.lux)) / 0.72;
      const count = Math.ceil(totalLm / Math.max(1, n(v.fixtureLm, 720)));
      return {
        primaryValue: `${count} fixtures`,
        primaryLabel: 'Recommended fixture count',
        rows: [
          { label: 'Required total lumens', value: `${fmt(totalLm, 0)} lm` },
          { label: 'Room size (sq.ft)', value: `${fmt(n(v.areaM2) * 10.7639, 0)} sq.ft` },
        ],
      };
    },
  },
  {
    slug: 'rainwater',
    category: 'mep',
    categoryLabel: 'MEP & services',
    title: 'Rainwater harvesting',
    description: 'Annual harvestable litres based on Kerala roof catchment and rainfall.',
    fields: [
      { key: 'roofSqm', label: 'Roof catchment (m²)', type: 'number', defaultValue: 180, min: 10 },
      { key: 'rainfallMm', label: 'Annual rainfall (mm)', type: 'number', defaultValue: 3000, min: 200 },
      { key: 'coeff', label: 'Runoff coefficient', type: 'number', defaultValue: 0.85, min: 0.3, step: 0.05 },
    ],
    compute: (v) => {
      const litres = n(v.roofSqm) * n(v.rainfallMm) * n(v.coeff, 0.85);
      return {
        primaryValue: `${fmt(litres, 0)} L`,
        primaryLabel: 'Annual harvest potential',
        rows: [
          { label: 'Monthly average', value: `${fmt(litres / 12, 0)} L` },
          { label: 'In cubic metres', value: `${fmt(litres / 1000, 1)} m³` },
        ],
      };
    },
  },

  /* ─── 6. Estimation & finance (12) ──────────────────────────────────── */
  {
    slug: 'construction',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Construction cost',
    description: 'Early residential construction budget using package presets, contingency, other costs and GST.',
    disclaimer: 'Enter the applicable tax rate; no statutory tax rate is assumed automatically.',
    fields: [
      { key: 'areaSqft', label: 'Total built-up area (sq.ft)', type: 'number', defaultValue: 1500, min: 100 },
      {
        key: 'package',
        label: 'Construction package',
        type: 'select',
        defaultValue: 'standard',
        options: [
          { value: 'standard', label: 'Standard (₹2,400 / sq.ft)' },
          { value: 'premium', label: 'Premium (₹2,610 / sq.ft)' },
          { value: 'luxury', label: 'Luxury (₹2,720 / sq.ft)' },
          { value: 'custom', label: 'Custom rate' },
        ],
      },
      { key: 'rate', label: 'Custom rate per sq.ft (₹)', type: 'number', defaultValue: 2400, min: 1000, step: 50 },
      { key: 'contingency', label: 'Contingency (%)', type: 'number', defaultValue: 5, min: 0 },
      { key: 'otherCosts', label: 'Other costs (₹)', type: 'number', defaultValue: 0, min: 0 },
      { key: 'gstPct', label: 'Tax / GST (%)', type: 'number', defaultValue: 0, min: 0 },
    ],
    compute: (v) => {
      const pkg = s(v.package, 'standard');
      const resolvedRate =
        pkg === 'standard'
          ? 2400
          : pkg === 'premium'
            ? 2610
            : pkg === 'luxury'
              ? 2720
              : n(v.rate, 2400);
      const area = Math.max(0, n(v.areaSqft, 1500));
      const base = area * resolvedRate;
      const cont = (base * n(v.contingency, 5)) / 100;
      const other = n(v.otherCosts, 0);
      const beforeTax = base + cont + other;
      const tax = (beforeTax * n(v.gstPct, 0)) / 100;
      const total = beforeTax + tax;
      return {
        primaryValue: inr(total),
        primaryLabel: 'Estimated total construction cost',
        rows: [
          { label: 'Package rate / sq.ft', value: inr(resolvedRate) },
          { label: 'Base construction', value: inr(base) },
          { label: 'Contingency', value: inr(cont) },
          { label: 'Other costs', value: inr(other) },
          { label: 'Subtotal before tax', value: inr(beforeTax) },
          { label: 'Tax allowance', value: inr(tax) },
          { label: 'Effective cost / sq.ft', value: inr(total / Math.max(1, area)) },
        ],
      };
    },
  },
  {
    slug: 'design',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Design consultancy fee',
    description: 'Estimate architectural fee either by percentage of cost or per-sq.ft rate.',
    fields: [
      { key: 'cost', label: 'Project construction cost (₹)', type: 'number', defaultValue: 6000000, min: 0, step: 50000 },
      { key: 'pct', label: 'Consultancy percentage (%)', type: 'number', defaultValue: 7.5, min: 0.5, step: 0.5 },
    ],
    compute: (v) => {
      const fee = (n(v.cost) * n(v.pct)) / 100;
      return {
        primaryValue: inr(fee),
        primaryLabel: 'Consultancy fee (excl. GST)',
        rows: [
          { label: 'Concept & schematic (20%)', value: inr(fee * 0.2) },
          { label: 'Working drawings (40%)', value: inr(fee * 0.4) },
          { label: 'Site & finish stage (40%)', value: inr(fee * 0.4) },
        ],
      };
    },
  },
  {
    slug: 'boq',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'BOQ line item',
    description: 'Multiply quantity, unit rate and wastage to compute an item total.',
    fields: [
      { key: 'qty', label: 'Measured quantity', type: 'number', defaultValue: 120, min: 0 },
      { key: 'rate', label: 'Unit rate (₹)', type: 'number', defaultValue: 850, min: 0 },
      { key: 'waste', label: 'Allowance (%)', type: 'number', defaultValue: 5, min: 0 },
    ],
    compute: (v) => {
      const net = n(v.qty) * n(v.rate);
      const gross = net * (1 + n(v.waste) / 100);
      return {
        primaryValue: inr(gross),
        primaryLabel: 'BOQ line amount',
        rows: [
          { label: 'Base amount', value: inr(net) },
          { label: 'Wastage allowance', value: inr(gross - net) },
        ],
      };
    },
  },
  {
    slug: 'gst',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'GST calculator',
    description: 'Add or split Indian GST across material bills and consultancy invoices.',
    fields: [
      { key: 'amount', label: 'Base amount (₹)', type: 'number', defaultValue: 100000, min: 0 },
      { key: 'rate', label: 'GST slab (%)', type: 'select', defaultValue: '18', options: [
        { value: '5', label: '5%' }, { value: '12', label: '12%' }, { value: '18', label: '18%' }, { value: '28', label: '28%' },
      ] },
    ],
    compute: (v) => {
      const tax = (n(v.amount) * n(v.rate, 18)) / 100;
      return {
        primaryValue: inr(n(v.amount) + tax),
        primaryLabel: 'Gross total (incl. GST)',
        rows: [
          { label: 'Taxable value', value: inr(n(v.amount)) },
          { label: 'Total GST', value: inr(tax) },
          { label: 'CGST / SGST (each)', value: inr(tax / 2) },
        ],
      };
    },
  },
  {
    slug: 'budget',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Project budget split',
    description: 'Indicative residential budget split across shell, MEP, interiors and fees.',
    fields: [
      { key: 'total', label: 'Total target budget (₹)', type: 'number', defaultValue: 7500000, min: 0, step: 100000 },
    ],
    compute: (v) => {
      const t = n(v.total);
      return {
        primaryValue: inr(t),
        primaryLabel: 'Allocated project budget',
        rows: [
          { label: 'Civil & structure (48%)', value: inr(t * 0.48) },
          { label: 'Finishes & doors (22%)', value: inr(t * 0.22) },
          { label: 'MEP & services (12%)', value: inr(t * 0.12) },
          { label: 'Interiors & landscape (10%)', value: inr(t * 0.1) },
          { label: 'Fees & approvals (8%)', value: inr(t * 0.08) },
        ],
      };
    },
  },
  {
    slug: 'profit',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Project margin & profit',
    description: 'Calculate net profit margin from revenue and direct site costs.',
    fields: [
      { key: 'revenue', label: 'Contract value (₹)', type: 'number', defaultValue: 4500000, min: 0 },
      { key: 'cost', label: 'Direct & overhead cost (₹)', type: 'number', defaultValue: 3825000, min: 0 },
    ],
    compute: (v) => {
      const rev = n(v.revenue); const cost = n(v.cost);
      const profit = rev - cost;
      return {
        primaryValue: inr(profit),
        primaryLabel: 'Estimated net profit',
        rows: [
          { label: 'Gross margin (%)', value: `${fmt((profit / Math.max(1, rev)) * 100, 2)} %` },
          { label: 'Markup on cost (%)', value: `${fmt((profit / Math.max(1, cost)) * 100, 2)} %` },
        ],
      };
    },
  },
  {
    slug: 'markup',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Contractor markup',
    description: 'Compute quoted selling price from direct cost plus overhead and margin.',
    fields: [
      { key: 'directCost', label: 'Direct cost (₹)', type: 'number', defaultValue: 1000000, min: 0 },
      { key: 'markupPct', label: 'Markup (%)', type: 'number', defaultValue: 15, min: 0 },
    ],
    compute: (v) => {
      const quoted = n(v.directCost) * (1 + n(v.markupPct) / 100);
      return {
        primaryValue: inr(quoted),
        primaryLabel: 'Quoted price',
        rows: [
          { label: 'Added margin', value: inr(quoted - n(v.directCost)) },
          { label: 'Resulting profit % of price', value: `${fmt(((quoted - n(v.directCost)) / Math.max(1, quoted)) * 100, 2)} %` },
        ],
      };
    },
  },
  {
    slug: 'instalments',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Stage payment schedule',
    description: 'Split contract amount across milestone drawdowns.',
    fields: [
      { key: 'contract', label: 'Total contract (₹)', type: 'number', defaultValue: 5000000, min: 0 },
    ],
    compute: (v) => {
      const c = n(v.contract);
      return {
        primaryValue: inr(c),
        primaryLabel: 'Total milestone schedule',
        rows: [
          { label: 'Mobilisation & excavation (10%)', value: inr(c * 0.1) },
          { label: 'Foundation & plinth (18%)', value: inr(c * 0.18) },
          { label: 'Superstructure & roof (28%)', value: inr(c * 0.28) },
          { label: 'Masonry, plaster & MEP (24%)', value: inr(c * 0.24) },
          { label: 'Flooring, joinery & handover (20%)', value: inr(c * 0.2) },
        ],
      };
    },
  },
  {
    slug: 'contractor',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Labour-only estimate',
    description: 'Estimate civil labour contract cost from area and prevailing labour rate.',
    fields: [
      { key: 'areaSqft', label: 'Built-up area (sq.ft)', type: 'number', defaultValue: 2200, min: 0 },
      { key: 'rate', label: 'Labour rate / sq.ft (₹)', type: 'number', defaultValue: 420, min: 0 },
    ],
    compute: (v) => {
      const total = n(v.areaSqft) * n(v.rate);
      return {
        primaryValue: inr(total),
        primaryLabel: 'Labour contract estimate',
        rows: [
          { label: 'Area in sq.m', value: `${fmt(n(v.areaSqft) * 0.092903, 1)} sq.m` },
          { label: 'Rate per sq.m', value: inr(n(v.rate) * 10.7639) },
        ],
      };
    },
  },
  {
    slug: 'commission',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Site coordination fee',
    description: 'Calculate periodic project supervision or coordination charges.',
    fields: [
      { key: 'months', label: 'Project duration (months)', type: 'number', defaultValue: 14, min: 1 },
      { key: 'monthly', label: 'Monthly fee (₹)', type: 'number', defaultValue: 35000, min: 0 },
    ],
    compute: (v) => {
      const total = n(v.months) * n(v.monthly);
      return {
        primaryValue: inr(total),
        primaryLabel: 'Total supervision fee',
        rows: [
          { label: 'Weekly average', value: inr(total / Math.max(1, n(v.months) * 4.33)) },
          { label: 'With 18% GST', value: inr(total * 1.18) },
        ],
      };
    },
  },
  {
    slug: 'unitRate',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Unit rate analysis',
    description: 'Build a blended rate from material, labour and equipment inputs.',
    fields: [
      { key: 'material', label: 'Material cost / unit (₹)', type: 'number', defaultValue: 480, min: 0 },
      { key: 'labour', label: 'Labour cost / unit (₹)', type: 'number', defaultValue: 220, min: 0 },
      { key: 'equipment', label: 'Plant / transport (₹)', type: 'number', defaultValue: 60, min: 0 },
      { key: 'overhead', label: 'Overhead & profit (%)', type: 'number', defaultValue: 15, min: 0 },
    ],
    compute: (v) => {
      const base = n(v.material) + n(v.labour) + n(v.equipment);
      const finalRate = base * (1 + n(v.overhead) / 100);
      return {
        primaryValue: inr(finalRate),
        primaryLabel: 'Analyzed unit rate',
        rows: [
          { label: 'Direct base cost', value: inr(base) },
          { label: 'Overhead & margin', value: inr(finalRate - base) },
        ],
      };
    },
  },
  {
    slug: 'areaQuote',
    category: 'finance',
    categoryLabel: 'Estimation & finance',
    title: 'Area quote builder',
    description: 'Quick multi-line square-foot quote for ground, first floor and sit-out.',
    fields: [
      { key: 'mainSqft', label: 'Main interior area (sq.ft)', type: 'number', defaultValue: 2000, min: 0 },
      { key: 'mainRate', label: 'Main rate / sq.ft (₹)', type: 'number', defaultValue: 2650, min: 0 },
      { key: 'deckSqft', label: 'Sit-out / balcony / deck (sq.ft)', type: 'number', defaultValue: 320, min: 0 },
      { key: 'deckRate', label: 'Deck rate / sq.ft (₹)', type: 'number', defaultValue: 1450, min: 0 },
    ],
    compute: (v) => {
      const mainCost = n(v.mainSqft) * n(v.mainRate);
      const deckCost = n(v.deckSqft) * n(v.deckRate);
      const total = mainCost + deckCost;
      const totalArea = n(v.mainSqft) + n(v.deckSqft);
      return {
        primaryValue: inr(total),
        primaryLabel: 'Indicative area quotation',
        rows: [
          { label: 'Main area cost', value: inr(mainCost) },
          { label: 'Deck / verandah cost', value: inr(deckCost) },
          { label: 'Blended rate / sq.ft', value: inr(total / Math.max(1, totalArea)) },
        ],
      };
    },
  },
];

export const getCalculatorBySlug = (slug: string | undefined): CalculatorDef | undefined =>
  CALCULATORS.find((c) => c.slug === slug);
