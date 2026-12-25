export interface RateLibraryItem {
  id: string;
  name: string;
  unit: string;
  rate: number;
  category: string;
}

export interface SavedEstimate {
  id: string;
  title: string;
  calculatorSlug: string;
  calculatorTitle: string;
  primaryValue: string;
  primaryLabel: string;
  rows: Array<{ label: string; value: string }>;
  savedAt: string;
}

export const DEFAULT_RATE_LIBRARY: RateLibraryItem[] = [
  { id: 'r-site', name: 'Site preparation & clearing', unit: 'LS', rate: 45000, category: 'Earthwork' },
  { id: 'r-excav', name: 'Earthwork excavation (ordinary soil)', unit: 'm³', rate: 480, category: 'Earthwork' },
  { id: 'r-pcc', name: 'PCC 1:4:8 bed concrete', unit: 'm³', rate: 5600, category: 'Structure' },
  { id: 'r-rcc', name: 'RCC M20 superstructure', unit: 'm³', rate: 7850, category: 'Structure' },
  { id: 'r-steel', name: 'Fe500D reinforcement steel (incl. bending)', unit: 'kg', rate: 84, category: 'Structure' },
  { id: 'r-lat', name: 'Exposed Kerala laterite masonry', unit: 'm³', rate: 6200, category: 'Masonry' },
  { id: 'r-block', name: 'Solid concrete blockwork 6"', unit: 'sq.ft', rate: 118, category: 'Masonry' },
  { id: 'r-plaster', name: 'Internal cement plaster 12 mm (1:5)', unit: 'sq.ft', rate: 52, category: 'Finishes' },
  { id: 'r-kota', name: 'Honed Kota stone flooring', unit: 'sq.ft', rate: 195, category: 'Finishes' },
  { id: 'r-teak', name: 'Oiled teakwood louver screen / door', unit: 'sq.ft', rate: 1450, category: 'Joinery' },
  { id: 'r-paint', name: 'Premium matte interior emulsion (2 coats)', unit: 'sq.ft', rate: 34, category: 'Finishes' },
  { id: 'r-wp', name: 'Terrace & wet area waterproofing', unit: 'sq.ft', rate: 68, category: 'Finishes' },
];

const RATES_KEY = 'nupura_archpro_rates_v1';
const SAVED_KEY = 'nupura_archpro_saved_v1';

export function loadRateLibrary(): RateLibraryItem[] {
  try {
    const raw = localStorage.getItem(RATES_KEY);
    if (!raw) return DEFAULT_RATE_LIBRARY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_RATE_LIBRARY;
  } catch {
    return DEFAULT_RATE_LIBRARY;
  }
}

export function saveRateLibrary(items: RateLibraryItem[]): void {
  try {
    localStorage.setItem(RATES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedEstimates(): SavedEstimate[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addSavedEstimate(est: Omit<SavedEstimate, 'id' | 'savedAt'>): SavedEstimate[] {
  const next: SavedEstimate[] = [
    {
      ...est,
      id: `est-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
    },
    ...loadSavedEstimates(),
  ];
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteSavedEstimate(id: string): SavedEstimate[] {
  const next = loadSavedEstimates().filter((item) => item.id !== id);
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function exportWorkspaceBackup(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      rates: loadRateLibrary(),
      estimates: loadSavedEstimates(),
    },
    null,
    2,
  );
}

export function importWorkspaceBackup(raw: string): { rates: RateLibraryItem[]; estimates: SavedEstimate[] } {
  const parsed = JSON.parse(raw) as {
    rates?: RateLibraryItem[];
    estimates?: SavedEstimate[];
  };
  const rates = Array.isArray(parsed.rates) && parsed.rates.length > 0 ? parsed.rates : DEFAULT_RATE_LIBRARY;
  const estimates = Array.isArray(parsed.estimates) ? parsed.estimates : [];
  saveRateLibrary(rates);
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(estimates));
  } catch {
    // Ignore storage errors
  }
  return { rates, estimates };
}

export function clearWorkspaceData(): void {
  try {
    localStorage.removeItem(RATES_KEY);
    localStorage.removeItem(SAVED_KEY);
  } catch {
    // Ignore storage errors
  }
}
