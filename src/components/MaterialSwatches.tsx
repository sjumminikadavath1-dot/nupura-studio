import { MATERIAL_SWATCHES } from '../data/site';

interface MaterialSwatchesProps {
  className?: string;
}

export function MaterialSwatches({ className = '' }: MaterialSwatchesProps) {
  return (
    <div className={`swatches-grid ${className}`}>
      {MATERIAL_SWATCHES.map((swatch) => (
        <article key={swatch.number} className="swatch-card gsap-swatch">
          <div
            className="swatch-tile"
            style={{ background: swatch.background }}
            role="img"
            aria-label={`${swatch.name} texture swatch`}
          />
          <p className="eyebrow swatch-index">{swatch.number}</p>
          <h3 className="swatch-name">{swatch.name}</h3>
          <p className="swatch-note">{swatch.note}</p>
        </article>
      ))}
    </div>
  );
}
