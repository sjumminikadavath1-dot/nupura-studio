import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Move3d, Pause, Play } from 'lucide-react';
import { FILM_CHAPTERS } from '../data/site';
import {
  createVillaExperience,
  type LightingMood,
  type VillaController,
} from '../lib/villaScene';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { Wordmark } from '../components/Wordmark';

const LIGHTING_OPTIONS: Array<{ id: LightingMood; label: string }> = [
  { id: 'film', label: 'Follow the film' },
  { id: 'morning', label: 'Morning' },
  { id: 'golden', label: 'Golden hour' },
  { id: 'blue', label: 'Blue hour' },
];

export function ExperiencePage() {
  useDocumentMeta(
    'Experience — a villa walkthrough in eight chapters | .nupura',
    'Walk from the outdoor pool into the living hall, climb to the top floor suite and balcony, and step back outdoors at dusk.',
  );

  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<VillaController | null>(null);
  const autoPlayRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [loadPct, setLoadPct] = useState(15);
  const [progress, setProgress] = useState(0);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [mood, setMood] = useState<LightingMood>('film');
  const [orbitMode, setOrbitMode] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const ctrl = createVillaExperience(
        canvas,
        () => setReady(true),
        (pct) => setLoadPct(pct),
      );
      controllerRef.current = ctrl;
    } catch {
      setWebglError(true);
      setReady(true);
    }

    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    controllerRef.current?.setOrbitMode(orbitMode);
    if (orbitMode) setAutoPlay(false);
  }, [orbitMode]);

  useEffect(() => {
    const onScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, Math.min(maxScroll, -rect.top));
      const p = scrolled / maxScroll;

      setProgress(p);
      controllerRef.current?.setProgress(p);
      const idx = Math.min(
        FILM_CHAPTERS.length - 1,
        Math.floor(p * FILM_CHAPTERS.length),
      );
      setActiveChapterIdx(idx);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Cinematic auto-play full home tour (scrolls smoothly through all 8 chapters)
  useEffect(() => {
    if (!autoPlay) {
      if (autoPlayRef.current) cancelAnimationFrame(autoPlayRef.current);
      autoPlayRef.current = null;
      return;
    }

    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const currentY = Math.max(0, window.scrollY - track.offsetTop);
      const speedPx = maxScroll / 30; // ~30s full tour across exterior, hall, stair, top floor, balcony, outdoor pool
      const nextY = currentY + speedPx * dt;

      if (nextY >= maxScroll) {
        window.scrollTo({ top: track.offsetTop + maxScroll });
        setAutoPlay(false);
        return;
      }
      window.scrollTo({ top: track.offsetTop + nextY });
      autoPlayRef.current = requestAnimationFrame(step);
    };

    autoPlayRef.current = requestAnimationFrame(step);
    return () => {
      if (autoPlayRef.current) cancelAnimationFrame(autoPlayRef.current);
    };
  }, [autoPlay]);

  const jumpToChapter = (idx: number) => {
    const track = trackRef.current;
    if (!track) return;
    setOrbitMode(false);
    setAutoPlay(false);
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    const target = track.offsetTop + (idx / (FILM_CHAPTERS.length - 1)) * maxScroll;
    window.scrollTo({ top: target, behavior: 'smooth' });
  };

  const togglePlayTour = () => {
    setOrbitMode(false);
    const track = trackRef.current;
    if (!autoPlay && track && progress > 0.98) {
      window.scrollTo({ top: track.offsetTop });
    }
    setAutoPlay((prev) => !prev);
  };

  const chapter = FILM_CHAPTERS[activeChapterIdx] ?? FILM_CHAPTERS[0];

  return (
    <div className="experience-track" ref={trackRef}>
      {/* Loading curtain */}
      <div className={`experience-loader ${ready ? 'ready' : ''}`} aria-hidden={ready}>
        <Wordmark className="header-brand" />
        <p className="eyebrow text-muted">Setting the light · {loadPct}%</p>
        <div className="experience-loader-bar">
          <div className="experience-loader-fill" style={{ width: `${loadPct}%` }} />
        </div>
      </div>

      <div className="experience-viewport">
        {webglError ? (
          <img
            src="./images/villa-dusk.jpg"
            alt="Concept visualisation of the villa at dusk"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <canvas
            ref={canvasRef}
            className={`experience-canvas ${orbitMode ? 'orbiting' : ''}`}
          />
        )}

        <div className="experience-vignette" aria-hidden="true" />

        {/* Controls: Auto-play Tour, Time of day & Look around */}
        <div className="experience-controls">
          <button
            type="button"
            className={`orbit-toggle ${autoPlay ? 'active' : ''}`}
            onClick={togglePlayTour}
          >
            {autoPlay ? (
              <Pause size={14} strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={1.6} aria-hidden="true" />
            )}
            <span>{autoPlay ? 'Pause tour' : 'Play full tour'}</span>
          </button>

          <div
            className="lighting-radiogroup"
            role="radiogroup"
            aria-label="Time of day"
          >
            {LIGHTING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={mood === opt.id}
                className={`lighting-option ${mood === opt.id ? 'active' : ''}`}
                onClick={() => setMood(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={orbitMode}
            className={`orbit-toggle ${orbitMode ? 'active' : ''}`}
            onClick={() => setOrbitMode((prev) => !prev)}
          >
            <Move3d size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>{orbitMode ? 'Resume film' : 'Look around'}</span>
          </button>
        </div>

        {/* Right vertical chapter rail */}
        <nav className="chapter-rail" aria-label="Film chapters">
          {FILM_CHAPTERS.map((ch, idx) => {
            const isActive = idx === activeChapterIdx;
            return (
              <button
                key={ch.number}
                type="button"
                className={`chapter-rail-btn ${isActive ? 'active' : ''}`}
                onClick={() => jumpToChapter(idx)}
                aria-current={isActive ? 'step' : undefined}
              >
                {isActive && <span>{ch.title}</span>}
                <span className="chapter-rail-line" aria-hidden="true" />
                <span>{ch.number}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom-left live chapter narrative */}
        <div className="chapter-overlay" aria-live="polite">
          <p className="eyebrow text-brass">
            {chapter.number} / 08 · {chapter.label}
          </p>
          <h1 className="display chapter-overlay-title">{chapter.title}</h1>
          <p className="chapter-overlay-copy">{chapter.description}</p>

          {orbitMode && (
            <p className="orbit-hint">
              Drag to look around. Scroll, or press Resume film, to continue.
            </p>
          )}

          {activeChapterIdx === 0 && !orbitMode && !autoPlay && (
            <p className="eyebrow text-muted" style={{ marginTop: '1.1rem' }}>
              Scroll or press Play full tour
            </p>
          )}

          {activeChapterIdx === 7 && (
            <div style={{ marginTop: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <Link to="/contact" className="btn-brass">
                Start a project
              </Link>
              <Link to="/projects" className="btn-outline">
                See selected work
              </Link>
            </div>
          )}

          {/* Mobile quick chapter switcher (hidden on >=768px where the vertical rail shows) */}
          <div className="mobile-chapter-nav" aria-label="Switch chapter">
            <button
              type="button"
              className="mobile-chapter-btn"
              disabled={activeChapterIdx === 0}
              onClick={() => jumpToChapter(Math.max(0, activeChapterIdx - 1))}
            >
              Prev
            </button>
            <span className="eyebrow text-muted">
              {chapter.number} / 08
            </span>
            <button
              type="button"
              className="mobile-chapter-btn"
              disabled={activeChapterIdx === FILM_CHAPTERS.length - 1}
              onClick={() =>
                jumpToChapter(Math.min(FILM_CHAPTERS.length - 1, activeChapterIdx + 1))
              }
            >
              Next
            </button>
          </div>
        </div>

        {/* Hairline timeline progress bar along bottom edge */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '2px',
            backgroundColor: 'rgba(239, 232, 218, 0.14)',
            zIndex: 25,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.round(progress * 1000) / 10}%`,
              backgroundColor: 'var(--brass)',
              transition: 'width 0.12s linear',
            }}
          />
        </div>
      </div>
    </div>
  );
}
