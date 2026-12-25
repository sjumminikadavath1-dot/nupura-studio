import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import { CALC_CATEGORIES, CALCULATORS, type CalcCategoryId } from '../data/calculators';
import {
  DEFAULT_RATE_LIBRARY,
  deleteSavedEstimate,
  loadRateLibrary,
  loadSavedEstimates,
  saveRateLibrary,
  type RateLibraryItem,
  type SavedEstimate,
} from '../lib/archproStorage';
import {
  CATEGORY_ICONS,
  getToolIcon,
  WORKSPACE_TAB_ICONS,
} from '../lib/toolIcons';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { UnitConverterPanel } from '../components/archpro/UnitConverterPanel';
import { BoqBuilderPanel } from '../components/archpro/BoqBuilderPanel';
import { AiCalculatorPanel } from '../components/archpro/AiCalculatorPanel';
import {
  DataBackupPanel,
  RateLibraryPanel,
  SavedEstimatesPanel,
} from '../components/archpro/WorkspacePanels';

type WorkspaceTab = 'calculators' | 'ai' | 'units' | 'boq' | 'rates' | 'saved' | 'backup';

const WORKSPACE_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'calculators', label: 'Calculators' },
  { id: 'ai', label: 'AI Calculator' },
  { id: 'units', label: 'Unit converter' },
  { id: 'boq', label: 'BOQ builder' },
  { id: 'rates', label: 'Rate library' },
  { id: 'saved', label: 'Saved estimates' },
  { id: 'backup', label: 'Data backup' },
];

export function ToolsPage() {
  useDocumentMeta(
    'ArchPro tools — architecture & construction workspace | .nupura',
    'All 66 ArchPro calculators, AI Calculator, Unit Converter, BOQ Builder, Rate Library, Saved Estimates, and Data Backup built right inside .nupura.',
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as WorkspaceTab | null;
  const activeTab: WorkspaceTab =
    rawTab && WORKSPACE_TABS.some((t) => t.id === rawTab) ? rawTab : 'calculators';

  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<'all' | CalcCategoryId>('all');
  const [rates, setRates] = useState<RateLibraryItem[]>(() => loadRateLibrary());
  const [saved, setSaved] = useState<SavedEstimate[]>(() => loadSavedEstimates());

  useEffect(() => {
    saveRateLibrary(rates);
  }, [rates]);

  const setTab = (tab: WorkspaceTab) => {
    if (tab === 'calculators') {
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CALC_CATEGORIES.filter((c) => selectedCat === 'all' || c.id === selectedCat)
      .map((cat) => ({
        ...cat,
        items: CALCULATORS.filter(
          (item) =>
            item.category === cat.id &&
            (!q ||
              item.title.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.slug.toLowerCase().includes(q)),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [query, selectedCat]);

  const matchCount = useMemo(
    () => grouped.reduce((sum, g) => sum + g.items.length, 0),
    [grouped],
  );

  return (
    <div>
      <section className="container-editorial page-hero" style={{ paddingBottom: '2rem' }}>
        <p className="eyebrow text-brass rise-in">Architecture &amp; construction workspace</p>
        <h1 className="display heading-2xl rise-in" style={{ marginTop: '0.85rem', animationDelay: '70ms' }}>
          ArchPro tools.
        </h1>
        <p className="lead-copy rise-in" style={{ animationDelay: '140ms', maxWidth: '62ch' }}>
          All 66 calculators, AI Calculator, full 5-type Unit Converter, BOQ Builder, editable Rate Library, Saved Estimates and Data Backup — built directly inside this site.
        </p>

        {/* Internal Workspace Navigation Tabs with Icons */}
        <div
          className="filter-tabs rise-in"
          role="tablist"
          aria-label="ArchPro workspace sections"
          style={{ marginTop: '2.25rem', marginBottom: 0, animationDelay: '200ms' }}
        >
          {WORKSPACE_TABS.map((t) => {
            const TabIcon = WORKSPACE_TAB_ICONS[t.id];
            const suffix =
              t.id === 'calculators'
                ? ` (${CALCULATORS.length})`
                : t.id === 'saved' && saved.length > 0
                  ? ` (${saved.length})`
                  : '';
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`filter-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <span className="tool-tab-inner">
                  <TabIcon size={13} strokeWidth={1.6} aria-hidden="true" />
                  <span>
                    {t.label}
                    {suffix}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="container-editorial" style={{ paddingBottom: '6rem' }}>
        {activeTab === 'calculators' && (
          <>
            <div className="border-top-hairline" style={{ paddingTop: '2rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                <input
                  type="search"
                  className="tools-search-input"
                  placeholder="Search calculators, e.g. steel, plaster, FAR"
                  aria-label="Search calculators"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <span className="eyebrow text-brass">{matchCount} matching tools</span>
              </div>

              {/* Category Filter Pills with Icons */}
              <div className="filter-tabs" style={{ marginTop: '1.25rem', marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  className={`filter-tab ${selectedCat === 'all' ? 'active' : ''}`}
                  style={{ height: '2.2rem', paddingInline: '0.9rem' }}
                  onClick={() => setSelectedCat('all')}
                >
                  <span className="tool-tab-inner">
                    <LayoutGrid size={13} strokeWidth={1.6} aria-hidden="true" />
                    <span>All tools</span>
                  </span>
                </button>
                {CALC_CATEGORIES.map((cat) => {
                  const CatIcon = CATEGORY_ICONS[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`filter-tab ${selectedCat === cat.id ? 'active' : ''}`}
                      style={{ height: '2.2rem', paddingInline: '0.9rem' }}
                      onClick={() => setSelectedCat(cat.id)}
                    >
                      <span className="tool-tab-inner">
                        <CatIcon size={13} strokeWidth={1.6} aria-hidden="true" />
                        <span>
                          {cat.title} ({cat.count})
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {grouped.map((group) => {
              const GroupIcon = CATEGORY_ICONS[group.id];
              return (
                <section key={group.id} className="tools-category">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div className="tool-category-head">
                      <span className="tool-icon-box" aria-hidden="true">
                        <GroupIcon size={18} strokeWidth={1.45} />
                      </span>
                      <h2 className="display heading-lg">{group.title}</h2>
                    </div>
                    <span className="eyebrow text-brass">{group.items.length} tools</span>
                  </div>

                  <div className="tools-grid">
                    {group.items.map((tool) => {
                      const ToolIcon = getToolIcon(tool.slug);
                      return (
                        <Link key={tool.slug} to={`/tools/${tool.slug}`} className="tool-card">
                          <div className="tool-card-top">
                            <span className="tool-icon-box" aria-hidden="true">
                              <ToolIcon size={17} strokeWidth={1.45} />
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <h3 className="tool-card-title">{tool.title}</h3>
                              <p className="tool-card-desc">{tool.description}</p>
                            </div>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className="eyebrow text-muted" style={{ letterSpacing: '0.18em' }}>
                              Open tool
                            </span>
                            <ArrowUpRight size={14} strokeWidth={1.6} className="text-brass" aria-hidden="true" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {grouped.length === 0 && (
              <p className="lead-copy" style={{ paddingBlock: '3rem' }}>
                No calculators matched &ldquo;{query}&rdquo;. Clear the search to see all {CALCULATORS.length} tools.
              </p>
            )}
          </>
        )}

        {activeTab === 'ai' && (
          <div className="border-top-hairline" style={{ paddingTop: '2.5rem' }}>
            <AiCalculatorPanel />
          </div>
        )}

        {activeTab === 'units' && (
          <div className="border-top-hairline" style={{ paddingTop: '2.5rem' }}>
            <UnitConverterPanel />
          </div>
        )}

        {activeTab === 'boq' && (
          <div className="border-top-hairline" style={{ paddingTop: '2.5rem' }}>
            <BoqBuilderPanel rates={rates} onSaved={() => setSaved(loadSavedEstimates())} />
          </div>
        )}

        {activeTab === 'rates' && (
          <div className="border-top-hairline" style={{ paddingTop: '2.5rem' }}>
            <RateLibraryPanel rates={rates} onChangeRates={setRates} />
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="border-top-hairline" style={{ paddingTop: '2.5rem' }}>
            <SavedEstimatesPanel
              estimates={saved}
              onDelete={(id) => setSaved(deleteSavedEstimate(id))}
            />
          </div>
        )}

        {activeTab === 'backup' && (
          <div className="border-top-hairline" style={{ paddingTop: '2.5rem' }}>
            <DataBackupPanel
              ratesCount={rates.length}
              estimatesCount={saved.length}
              onRestored={(r, e) => {
                setRates(r);
                setSaved(e);
              }}
              onCleared={() => {
                setRates(DEFAULT_RATE_LIBRARY);
                setSaved([]);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
