import { useId, useState } from 'react';

const STAR = 'M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95z';

function Star({ fill = 1, size }) {
  // fill: 0..1 — partial stars for averages like 4.5. Unique clip id per star (no shared defs).
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="star">
      <path d={STAR} fill="var(--star-empty, #e3dccb)" />
      {fill > 0 && (
        <>
          <clipPath id={id}>
            <rect width={24 * fill} height="24" />
          </clipPath>
          <path d={STAR} fill="currentColor" clipPath={`url(#${id})`} />
        </>
      )}
    </svg>
  );
}

/** Read-only stars. Always drawn left-to-right so half stars read correctly. */
export function Stars({ value = 0, size = 16, className = '' }) {
  return (
    <span className={`stars ${className}`} dir="ltr" role="img" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={Math.max(0, Math.min(1, value - (i - 1)))} />
      ))}
    </span>
  );
}

/** Clickable 1-5 rating (radio group, works with keyboard). */
export function StarInput({ value, onChange, size = 34, labels = [], invalid }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value || 0;
  return (
    <div className={`star-input${invalid ? ' is-invalid' : ''}`}>
      <div className="star-input-row" dir="ltr" role="radiogroup" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={labels[i - 1] || `${i}`}
            className={i <= shown ? 'is-on' : ''}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(0)}
            onClick={() => onChange(i)}
          >
            <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
              <path d={STAR} />
            </svg>
          </button>
        ))}
      </div>
      <span className="star-input-label">{shown ? labels[shown - 1] : ' '}</span>
    </div>
  );
}
