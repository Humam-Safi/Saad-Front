// The SAAD (صاد) mark, redrawn as SVG from the brand logo so it stays sharp at any size.
const GLYPH = 'M337 0H92A92 92 0 0 0 0 92V247A92 92 0 0 0 92 339H232L510 59 452 0 196 257H93Q83 257 83 247V93Q83 83 93 83H337Z';

export function LogoMark({ height = 28, color = 'currentColor', className, title = 'صاد' }) {
  return (
    <svg viewBox="0 0 1030 339" height={height} className={className} role="img" aria-label={title} style={{ display: 'block' }}>
      <g fill={color}>
        <path d={GLYPH} />
        <polygon points="626,0 684,59 406,339 348,280" />
        <path d={GLYPH} transform="rotate(180 515 169.5)" />
      </g>
    </svg>
  );
}

/** Mark + spaced "SAAD" wordmark under it. */
export function LogoLockup({ height = 40, color = 'currentColor', className }) {
  return (
    <div className={className} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: height * 0.28, color }}>
      <LogoMark height={height} color={color} />
      <span style={{ fontFamily: 'var(--font-latin)', letterSpacing: '0.9em', marginInlineStart: '0.9em', fontSize: height * 0.32, lineHeight: 1, fontWeight: 400, direction: 'ltr' }}>
        SAAD
      </span>
    </div>
  );
}
