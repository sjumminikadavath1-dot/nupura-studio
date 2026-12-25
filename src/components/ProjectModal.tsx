import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import type { ProjectStudy } from '../data/site';

interface ProjectModalProps {
  project: ProjectStudy | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <button
          type="button"
          className="modal-close"
          aria-label="Close project details"
          onClick={onClose}
        >
          <X size={18} strokeWidth={1.6} />
        </button>

        <div className="modal-media">
          <img src={project.image} alt={project.imageAlt} />
        </div>

        <div className="modal-body">
          <div>
            <p className="eyebrow text-brass">
              {project.category} · Concept study
            </p>
            <h2
              id="project-modal-title"
              className="display"
              style={{ fontSize: 'clamp(2.2rem, 4vw, 3.25rem)', marginTop: '0.65rem' }}
            >
              {project.title}
            </h2>
            <p className="eyebrow text-muted" style={{ marginTop: '0.5rem' }}>
              {project.subtitle}
            </p>

            <p
              style={{
                marginTop: '1.75rem',
                fontSize: '0.98rem',
                lineHeight: 1.7,
                color: 'rgba(239, 232, 218, 0.88)',
              }}
            >
              {project.description}
            </p>

            <div style={{ marginTop: '2rem' }}>
              <p className="eyebrow text-muted">Materials</p>
              <div className="material-chips">
                {project.materials.map((mat) => (
                  <span key={mat} className="material-chip">
                    {mat}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <p className="callout-brass">
              This is a placeholder concept study with a generated visualisation, not a completed commission.
            </p>

            <div>
              <Link to="/contact" className="btn-brass" onClick={onClose}>
                Discuss a project like this
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
