import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { FILM_CHAPTERS, PROJECTS, type ProjectStudy } from '../data/site';
import { gsap, QUIET_EASE, REDUCED_MOTION_QUERY, useGSAP } from '../lib/gsap';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { Wordmark } from '../components/Wordmark';
import { MaterialSwatches } from '../components/MaterialSwatches';
import { ProjectModal } from '../components/ProjectModal';

export function HomePage() {
  useDocumentMeta(
    '.nupura — Architecture, Construction, Interiors · Kochi, Kerala',
    '.nupura is an architecture, construction and interiors studio in Kochi, designing and building homes across Kerala.',
  );

  const pageRef = useRef<HTMLDivElement>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectStudy | null>(null);
  const featured = PROJECTS.filter((p) => p.featured);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 1024px)',
          isMobile: '(max-width: 1023px)',
          reduceMotion: REDUCED_MOTION_QUERY,
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};
          if (reduceMotion) return;

          // 1. Hero subtle scrubbed architectural drift
          gsap.to('.gsap-hero-img', {
            yPercent: isDesktop ? 10 : 5,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });

          // 2. Section typographic reveals (distinct vertical settle)
          gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
            gsap.from(el, {
              y: 26,
              opacity: 0,
              duration: 0.95,
              ease: QUIET_EASE,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                once: true,
              },
            });
          });

          // 3. Experience chapter rows staggered cadence
          gsap.from('.gsap-chapter-row', {
            x: isDesktop ? -16 : 0,
            y: isDesktop ? 0 : 14,
            opacity: 0,
            duration: 0.75,
            stagger: 0.06,
            ease: QUIET_EASE,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.chapter-list',
              start: 'top 82%',
              once: true,
            },
          });

          // 4. Selected work gentle opposing parallax depth on desktop
          if (isDesktop) {
            gsap.to('.gsap-work-stagger', {
              y: -36,
              ease: 'none',
              scrollTrigger: {
                trigger: '.gsap-work-section',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            });
          } else {
            gsap.from('.gsap-work-card', {
              y: 24,
              opacity: 0,
              duration: 0.85,
              stagger: 0.12,
              ease: QUIET_EASE,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: '.gsap-work-section',
                start: 'top 80%',
                once: true,
              },
            });
          }

          // 5. Material swatches tactile sequence
          gsap.from('.gsap-swatch', {
            y: 20,
            opacity: 0,
            duration: 0.8,
            stagger: 0.055,
            ease: QUIET_EASE,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.swatches-grid',
              start: 'top 84%',
              once: true,
            },
          });
        },
      );
    },
    { scope: pageRef },
  );

  return (
    <div ref={pageRef}>
      {/* 1. Full-bleed Dusk Villa Hero */}
      <section className="hero">
        <div className="hero-media">
          <img
            src="./images/villa-dusk.jpg"
            alt="Concept visualisation of a low, glass-fronted villa glowing beside a reflecting pool at dusk, among coconut palms"
            className="slow-zoom gsap-hero-img"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="hero-veil" aria-hidden="true" />

        <div className="container-editorial hero-content">
          <p className="eyebrow text-brass rise-in">
            Architecture · Construction · Interiors
          </p>

          <h1 className="hero-wordmark rise-in" style={{ animationDelay: '90ms' }}>
            <Wordmark />
          </h1>

          <div className="hero-split rise-in" style={{ animationDelay: '180ms' }}>
            <p className="display hero-quote">
              Quiet, enduring homes — <em className="text-brass">drawn with restraint</em>, built with care.
            </p>

            <div className="hero-right">
              <p className="hero-intro">
                An architecture, construction and interiors studio in Kochi, designing and building homes across Kerala.
              </p>
              <div className="hero-actions">
                <Link to="/experience" className="btn-brass">
                  Enter the film
                </Link>
                <Link to="/contact" className="btn-outline">
                  Start a project
                </Link>
              </div>
            </div>
          </div>

          <div className="hero-bottom-bar rise-in" style={{ animationDelay: '280ms' }}>
            <a href="#studio" className="eyebrow hero-scroll-link">
              <ArrowDown size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Scroll</span>
            </a>
            <span className="eyebrow">Concept visualisation</span>
          </div>
        </div>
      </section>

      {/* 2. The Studio */}
      <section id="studio" className="container-editorial split-editorial">
        <div className="gsap-reveal studio-aside">
          <p className="eyebrow text-brass">The studio</p>

          <figure className="studio-aside-figure">
            <img
              src="./images/material-palette.jpg"
              alt="Architectural material board featuring board-formed concrete, honed grey stone, laterite, oiled teak, brushed brass, and lime plaster"
              loading="lazy"
            />
            <figcaption className="eyebrow text-muted">
              Material study · Ravipuram, Kochi
            </figcaption>
          </figure>

          <dl className="studio-aside-meta">
            <div>
              <dt className="eyebrow text-muted">Practice</dt>
              <dd>.Nupura Design Studio Pvt. Ltd.</dd>
            </div>
            <div>
              <dt className="eyebrow text-muted">Base</dt>
              <dd>M.G. Road, Ernakulam — Kochi</dd>
            </div>
            <div>
              <dt className="eyebrow text-muted">Disciplines</dt>
              <dd>Architecture · Construction · Interiors</dd>
            </div>
          </dl>
        </div>

        <div className="gsap-reveal">
          <h2 className="display heading-xl">
            Designed for living. <span className="text-muted">Built for life.</span>
          </h2>
          <p className="lead-copy">
            An architecture, construction and interiors studio shaping quiet, enduring homes — drawn with restraint and built with care.
          </p>

          <dl className="principles-dl">
            <div className="principle-item">
              <dt>Climate first</dt>
              <dd>
                Deep eaves, cross-ventilation and shaded thresholds do the work before any machine does. A house in Kerala should be comfortable with the windows open.
              </dd>
            </div>
            <div className="principle-item">
              <dt>Fewer, better materials</dt>
              <dd>
                A short palette, used honestly and detailed carefully, ages better than a long one. We let stone be stone and timber be timber.
              </dd>
            </div>
            <div className="principle-item">
              <dt>Light as a material</dt>
              <dd>
                We plan rooms around where the sun is at the hours you use them — soft from the east in the morning, screened from the west in the afternoon.
              </dd>
            </div>
          </dl>

          <div style={{ marginTop: '2.75rem' }}>
            <Link to="/studio" className="eyebrow link-quiet text-brass">
              About the studio
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Experience Preview */}
      <section className="section-obsidian border-y-hairline">
        <div className="container-editorial experience-preview-grid">
          <div className="gsap-reveal">
            <p className="eyebrow text-brass">Experience</p>
            <h2 className="display heading-xl" style={{ marginTop: '1rem' }}>
              A house, walked in eight chapters.
            </h2>
            <p className="lead-copy">
              Scroll through a concept villa rendered live in your browser — from the first view across the lawn to the courtyard at dusk — and change the light from morning to blue hour as you go.
            </p>
            <div style={{ marginTop: '2.5rem' }}>
              <Link to="/experience" className="btn-brass">
                Enter the film
              </Link>
            </div>
          </div>

          <ol className="chapter-list">
            {FILM_CHAPTERS.map((chapter) => (
              <li key={chapter.number} className="chapter-row gsap-chapter-row">
                <span className="eyebrow text-brass">{chapter.number}</span>
                <span className="chapter-row-title">{chapter.title}</span>
                <span className="eyebrow text-muted">{chapter.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Selected Work */}
      <section className="container-editorial work-section gsap-work-section">
        <div className="work-header gsap-reveal">
          <div>
            <p className="eyebrow text-brass">Selected work</p>
            <h2 className="display heading-xl" style={{ marginTop: '0.85rem' }}>
              Studies in stone, timber and light.
            </h2>
          </div>

          <Link to="/projects" className="eyebrow link-quiet text-foreground-soft">
            <span>All projects</span>
            <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </div>

        <div className="projects-grid">
          {featured.map((project, idx) => (
            <button
              key={project.id}
              type="button"
              className={`project-card gsap-work-card ${
                idx === 1 ? 'project-card-stagger gsap-work-stagger' : ''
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
                <h3 className="project-title">{project.title}</h3>
                <span className="eyebrow text-muted">{project.category}</span>
              </div>
              <p className="project-summary">{project.summary}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 5. Material Palette */}
      <section className="border-top-hairline">
        <div className="container-editorial split-editorial-compact">
          <div className="split-editorial gsap-reveal" style={{ paddingBlock: 0 }}>
            <div className="studio-aside-compact">
              <p className="eyebrow text-brass">Material palette</p>
              <p className="aside-note">
                Eight enduring surfaces selected for coastal humidity, heavy monsoon rain, and quiet patina over decades.
              </p>
            </div>
            <div>
              <h2 className="display heading-xl">
                A short list of materials, used plainly and left to age.
              </h2>
            </div>
          </div>

          <MaterialSwatches />
        </div>
      </section>

      {/* 6. ArchPro Tools */}
      <section className="border-top-hairline">
        <div className="container-editorial split-editorial split-editorial-compact">
          <div className="gsap-reveal studio-aside-compact">
            <p className="eyebrow text-brass">Architecture &amp; construction tools</p>
            <dl className="studio-aside-meta" style={{ marginTop: '1.75rem' }}>
              <div>
                <dt className="eyebrow text-muted">Library</dt>
                <dd>66 built-in calculators</dd>
              </div>
              <div>
                <dt className="eyebrow text-muted">Workspace</dt>
                <dd>AI Calculator · BOQ · Rate library</dd>
              </div>
              <div>
                <dt className="eyebrow text-muted">Converters</dt>
                <dd>Length, Area, Volume, Mass &amp; Angle</dd>
              </div>
            </dl>
          </div>
          <div className="gsap-reveal">
            <h2 className="display heading-lg">
              From a first idea to a clearer estimate.
            </h2>
            <p className="lead-copy">
              Use the full built-in ArchPro workspace right here — calculators, BOQ builder, rate presets, saved estimates, unit converters and reference tables.
            </p>
            <div style={{ marginTop: '2.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
              <Link to="/tools" className="btn-brass">
                <span>Open ArchPro tools</span>
                <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
              </Link>
              <Link to="/tools?tab=boq" className="btn-outline">
                BOQ &amp; estimate builder
              </Link>
            </div>
            <p className="eyebrow text-muted" style={{ marginTop: '1.25rem', letterSpacing: '0.14em' }}>
              All tools run directly inside this website. Estimates are a starting point, not a project quotation.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Inquiry */}
      <section className="section-obsidian border-top-hairline">
        <div className="container-editorial gsap-reveal" style={{ paddingBlock: 'clamp(6rem, 11vw, 11rem)' }}>
          <p className="eyebrow text-brass">Inquiry</p>
          <h2
            className="display heading-2xl"
            style={{ marginTop: '1.25rem', maxWidth: '16ch' }}
          >
            Begin with a conversation about your land.
          </h2>
          <div style={{ marginTop: '2.75rem' }}>
            <Link to="/contact" className="btn-brass">
              Start a project
            </Link>
          </div>
        </div>
      </section>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
