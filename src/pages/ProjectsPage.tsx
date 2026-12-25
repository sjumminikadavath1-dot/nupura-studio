import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PROJECTS, type ProjectCategory, type ProjectStudy } from '../data/site';
import { gsap, QUIET_EASE, useGSAP } from '../lib/gsap';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { ProjectModal } from '../components/ProjectModal';

const FILTERS: Array<'All' | ProjectCategory> = ['All', 'Residence', 'Interiors', 'Landscape'];

export function ProjectsPage() {
  useDocumentMeta(
    'Projects — selected concept studies | .nupura',
    'Homes, interiors and gardens — each one a short palette of materials, planned around climate and light.',
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const activeParam = searchParams.get('category') as 'All' | ProjectCategory | null;
  const activeFilter: 'All' | ProjectCategory =
    activeParam && FILTERS.includes(activeParam) ? activeParam : 'All';

  const [selectedProject, setSelectedProject] = useState<ProjectStudy | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (activeFilter === 'All') return PROJECTS;
    return PROJECTS.filter((p) => p.category === activeFilter);
  }, [activeFilter]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.gsap-proj-card',
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.07,
            ease: QUIET_EASE,
            clearProps: 'transform,opacity',
          },
        );
      });
    },
    { scope: gridRef, dependencies: [activeFilter] },
  );

  const handleFilter = (cat: 'All' | ProjectCategory) => {
    if (cat === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  return (
    <div>
      <section className="container-editorial page-hero" style={{ paddingBottom: '2.5rem' }}>
        <p className="eyebrow text-brass rise-in">Projects</p>
        <h1 className="display heading-2xl rise-in" style={{ marginTop: '0.85rem', animationDelay: '70ms' }}>
          Selected work.
        </h1>
        <p className="lead-copy rise-in" style={{ animationDelay: '140ms' }}>
          Homes, interiors and gardens — each one a short palette of materials, planned around climate and light.
        </p>

        <p className="callout-brass rise-in" style={{ marginTop: '2rem', maxWidth: '58ch', animationDelay: '210ms' }}>
          The projects shown here are placeholder concept studies with generated visualisations. They stand in for the studio&apos;s own photographs and are not completed commissions.
        </p>
      </section>

      <section className="container-editorial" style={{ paddingBottom: '6rem' }}>
        <div className="filter-tabs" role="tablist" aria-label="Filter projects by category">
          {FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeFilter === cat}
              className={`filter-tab ${activeFilter === cat ? 'active' : ''}`}
              onClick={() => handleFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="projects-grid" ref={gridRef}>
          {filtered.map((project, idx) => (
            <button
              key={project.id}
              type="button"
              className={`project-card gsap-proj-card ${
                idx % 3 === 1 && filtered.length >= 3 ? 'project-card-stagger' : ''
              }`}
              onClick={() => setSelectedProject(project)}
            >
              <div className="project-image-frame">
                <span className="project-placeholder-pill">
                  Concept study · placeholder
                </span>
                <img src={project.image} alt={project.imageAlt} loading="lazy" />
              </div>

              <div className="project-meta">
                <h2 className="project-title">{project.title}</h2>
                <span className="eyebrow text-muted">{project.category}</span>
              </div>
              <p className="project-summary">{project.summary}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="border-top-hairline">
        <div
          className="container-editorial"
          style={{
            paddingBlock: '5rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '2rem',
          }}
        >
          <h2 className="display heading-lg" style={{ maxWidth: '22ch' }}>
            Have a plot, or a house that needs rethinking?
          </h2>
          <Link to="/contact" className="btn-brass">
            Start a project
          </Link>
        </div>
      </section>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
