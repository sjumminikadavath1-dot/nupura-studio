import { getCalculatorBySlug, type CalcOutput } from '../data/calculators';

export interface AiParsedResult {
  slug: string;
  title: string;
  params: Record<string, string | number>;
  output: CalcOutput;
  summary: string;
}

export const AI_EXAMPLE_PROMPTS = [
  '2000 sqft luxury house cost',
  '5 cent to sqft',
  'staircase for 3150mm floor height',
  'concrete mix for 12 cum M20',
  '1200 sqft tiles with 10% waste',
  'paint for 2400 sqft 2 coats',
  'water tank 2.5 x 2 x 1.8 m',
  'rectangular plot 60 x 40 ft',
  'GST on 250000 at 18%',
  'design fee 7.5% on 60 lakh',
];

function extractNumbers(text: string): number[] {
  const matches = text.match(/(\d+(?:\.\d+)?)/g);
  return matches ? matches.map(Number).filter(Number.isFinite) : [];
}

export function parseAiPrompt(raw: string): AiParsedResult | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  const nums = extractNumbers(text);

  // Construction cost
  if (/(house|build|construction|villa|home).*(cost|budget|price|rate)|cost/.test(text) && !/gst|tax|fee|design/.test(text)) {
    const calc = getCalculatorBySlug('construction')!;
    const area = nums[0] ?? 2000;
    const pkg = /luxury/.test(text) ? 'luxury' : /premium/.test(text) ? 'premium' : 'standard';
    const rate = pkg === 'luxury' ? 2720 : pkg === 'premium' ? 2610 : 2400;
    const params = { areaSqft: area, package: pkg, rate, contingency: 5, otherCosts: 0, gstPct: 0 };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as ${area.toLocaleString('en-IN')} sq.ft ${pkg} residential build at ₹${rate.toLocaleString('en-IN')}/sq.ft.`,
    };
  }

  // Land area converter
  if (/(cent|acre|hectare|ground|land)/.test(text)) {
    const calc = getCalculatorBySlug('land')!;
    const area = nums[0] ?? 5;
    const unit = /acre/.test(text)
      ? 'acre'
      : /hectare|\bha\b/.test(text)
        ? 'hectare'
        : /ground/.test(text)
          ? 'ground'
          : /sq\.?\s*m|sqm/.test(text)
            ? 'sqm'
            : /sq\.?\s*ft|sqft/.test(text)
              ? 'sqft'
              : 'cent';
    const params = { area, unit };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as land conversion for ${area} ${unit}.`,
    };
  }

  // Staircase geometry
  if (/(stair|riser|tread|step)/.test(text)) {
    const calc = getCalculatorBySlug('stairs')!;
    let floorHeight = nums[0] ?? 3150;
    if (floorHeight < 20) floorHeight = Math.round(floorHeight * 1000);
    const params = { floorHeight, targetRiser: 170, tread: 280 };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as staircase layout for ${floorHeight} mm floor-to-floor height.`,
    };
  }

  // Concrete mix
  if (/(concrete|mix|m15|m20|m25|cum|cement)/.test(text)) {
    const calc = getCalculatorBySlug('concreteMix')!;
    const wetVol = nums[0] ?? 10;
    const grade = /m25/.test(text) ? 'm25' : /m15/.test(text) ? 'm15' : 'm20';
    const params = { wetVol, grade };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as ${wetVol} m³ of ${grade.toUpperCase()} nominal concrete mix.`,
    };
  }

  // Tiles
  if (/(tile|flooring|kota)/.test(text)) {
    const calc = getCalculatorBySlug('tiles')!;
    const areaSqft = nums[0] ?? 900;
    const waste = nums[1] ?? 10;
    const params = { areaSqft, tileSize: '4', waste };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as tile quantity for ${areaSqft} sq.ft with ${waste}% wastage.`,
    };
  }

  // Paint
  if (/(paint|emulsion|primer|coat)/.test(text)) {
    const calc = getCalculatorBySlug('paint')!;
    const areaSqft = nums[0] ?? 2200;
    const coats = nums[1] && nums[1] <= 5 ? nums[1] : 2;
    const params = { areaSqft, coats, coverage: 130 };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as ${coats}-coat paint requirement for ${areaSqft} sq.ft.`,
    };
  }

  // Water tank
  if (/(tank|sump|water|litre)/.test(text)) {
    const calc = getCalculatorBySlug('rectTank')!;
    const l = nums[0] ?? 2.5;
    const w = nums[1] ?? 2.0;
    const d = nums[2] ?? 1.8;
    const params = { l, w, d };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as rectangular tank ${l} × ${w} × ${d} m.`,
    };
  }

  // Rectangular plot
  if (/(plot|rectangle|rect|site)/.test(text)) {
    const calc = getCalculatorBySlug('rectangle')!;
    const length = nums[0] ?? 60;
    const width = nums[1] ?? 40;
    const params = { length, width };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as rectangular plot ${length} × ${width} ft.`,
    };
  }

  // GST
  if (/(gst|tax)/.test(text)) {
    const calc = getCalculatorBySlug('gst')!;
    const amount = nums[0] ?? 100000;
    const rateNum = nums[1] ?? 18;
    const rate = ['5', '12', '18', '28'].includes(String(rateNum)) ? String(rateNum) : '18';
    const params = { amount, rate };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as ${rate}% GST on ₹${amount.toLocaleString('en-IN')}.`,
    };
  }

  // Design fee
  if (/(design|consult|architect|fee)/.test(text)) {
    const calc = getCalculatorBySlug('design')!;
    const pct = nums[0] && nums[0] <= 25 ? nums[0] : 7.5;
    let cost = nums[1] ?? 6000000;
    if (/lakh/.test(text) && cost < 1000) cost *= 100000;
    if (/crore/.test(text) && cost < 100) cost *= 10000000;
    const params = { cost, pct };
    return {
      slug: calc.slug,
      title: calc.title,
      params,
      output: calc.compute(params),
      summary: `Parsed as ${pct}% architectural fee on ₹${cost.toLocaleString('en-IN')}.`,
    };
  }

  // Fallback: construction estimate
  const fallback = getCalculatorBySlug('material')!;
  const buaSqft = nums[0] ?? 2000;
  const params = { buaSqft };
  return {
    slug: fallback.slug,
    title: fallback.title,
    params,
    output: fallback.compute(params),
    summary: `Matched to material thumb-rule estimator for ${buaSqft.toLocaleString('en-IN')} sq.ft.`,
  };
}
