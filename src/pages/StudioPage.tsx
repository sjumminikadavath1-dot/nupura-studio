import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  DISCIPLINES,
  PHILOSOPHY_PRINCIPLES,
  PROCESS_STEPS,
} from '../data/site';
import { gsap, QUIET_EASE, REDUCED_MOTION_QUERY, useGSAP } from '../lib/gsap';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { MaterialSwatches } from '../components/MaterialSwatches';

export function StudioPage() {
  useDocumentMeta(
    'Studio — philosophy, process and materials | .nupura',
    'Nupura Design Studio designs and builds homes across Kerala from its base in Kochi.',
  );

  const pageRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(REDUCED_MOTION_QUERY, (context) => {
        if (context.conditions?.matches) return;
      });
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.gsap-studio-reveal').forEach((el) => {
          gsap.from(el, {
            y: 22,
            opacity: 0,
            duration: 0.85,
            ease: QUIET_EASE,
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          });
        });
        gsap.from('.gsap-swatch', {
          y: 18,
          opacity: 0,
          duration: 0.75,
          stagger: 0.05,
          ease: QUIET_EASE,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '.swatches-grid', start: 'top 85%', once: true },
        });
      });
    },
    { scope: pageRef },
  );

  return (
    <div ref={pageRef}>
      {/* Hero */}
      <section className="container-editorial page-hero">
        <p className="eyebrow text-brass rise-in">Studio</p>
        <h1
          className="display heading-xl rise-in"
          style={{ marginTop: '1rem', maxWidth: '18ch', animationDelay: '80ms' }}
        >
          Architecture, construction and interiors, as one practice.
        </h1>
        <p className="lead-copy rise-in" style={{ animationDelay: '160ms', maxWidth: '58ch' }}>
          Nupura Design Studio designs and builds homes across Kerala from its base in Kochi. One team carries a house from the first sketch to the last piece of joinery.
        </p>
      </section>

      {/* Disciplines strip */}
      <section className="border-y-hairline">
        <div className="container-editorial disciplines-strip">
          {DISCIPLINES.map((d) => (
            <div key={d.number} className="discipline-item gsap-studio-reveal">
              <span className="eyebrow text-brass">{d.number}</span>
              <span className="display" style={{ fontSize: '1.75rem' }}>
                {d.name}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Design philosophy */}
      <section className="container-editorial split-editorial">
        <div className="gsap-studio-reveal">
          <p className="eyebrow text-brass">Design philosophy</p>
          <h2 className="display heading-lg" style={{ marginTop: '0.85rem' }}>
            Designed for living. <span className="text-muted">Built for life.</span>
          </h2>
        </div>

        <div className="philosophy-grid-2x2">
          {PHILOSOPHY_PRINCIPLES.map((item) => (
            <article
              key={item.number}
              className="gsap-studio-reveal"
              style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}
            >
              <span className="eyebrow text-brass">{item.number}</span>
              <h3 className="display" style={{ fontSize: '1.75rem', marginTop: '0.65rem' }}>
                {item.title}
              </h3>
              <p style={{ marginTop: '0.75rem', color: 'var(--muted-foreground)', fontSize: '0.95rem', lineHeight: 1.65 }}>
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Material palette */}
      <section className="section-obsidian border-y-hairline">
        <div className="container-editorial split-editorial-compact">
          <div className="studio-palette-split gsap-studio-reveal">
            <div>
              <p className="eyebrow text-brass">Material palette</p>
              <h2 className="display heading-xl" style={{ marginTop: '0.85rem' }}>
                Eight materials. Very little else.
              </h2>
              <p className="lead-copy">
                We would rather use a few materials well than many of them loosely. These are the ones we return to, chosen for how they handle heat, rain and time.
              </p>
            </div>

            <figure>
              <img
                src="./images/material-palette.jpg"
                alt="Flatlay of board-formed concrete, grey stone, laterite, oiled teak, brass, lime plaster, linen, and architectural drawings"
                className="studio-palette-photo"
              />
              <figcaption className="eyebrow text-muted" style={{ marginTop: '0.75rem' }}>
                Illustrative image
              </figcaption>
            </figure>
          </div>

          <MaterialSwatches />
        </div>
      </section>

      {/* Process */}
      <section className="container-editorial split-editorial-compact">
        <div className="gsap-studio-reveal">
          <p className="eyebrow text-brass">How we work</p>
          <h2 className="display heading-xl" style={{ marginTop: '0.85rem' }}>
            From first conversation to finished home.
          </h2>
        </div>

        <div className="process-grid">
          {PROCESS_STEPS.map((step) => (
            <article key={step.number} className="process-step gsap-studio-reveal">
              <span className="eyebrow text-brass">{step.number}</span>
              <h3 className="display" style={{ fontSize: '1.85rem', marginTop: '0.6rem' }}>
                {step.title}
              </h3>
              <p style={{ marginTop: '0.75rem', color: 'var(--muted-foreground)', fontSize: '0.94rem', lineHeight: 1.65 }}>
                {step.body}
              </p>
            </article>
          ))}
        </div>

        <div style={{ marginTop: '3.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
          <Link to="/contact" className="btn-brass">
            Start a project
          </Link>
          <Link to="/experience" className="btn-outline">
            Enter the film
          </Link>
        </div>
      </section>
    </div>
  );
}
