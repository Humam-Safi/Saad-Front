import { imageUrl } from '../lib/api.js';

/** Common clothing colors for quick picking in the dashboard. */
export const COLOR_PRESETS = [
  { name: 'أسود', hex: '#141414' },
  { name: 'أبيض', hex: '#f6f5f1' },
  { name: 'رمادي', hex: '#8c8f93' },
  { name: 'فحمي', hex: '#3b3e42' },
  { name: 'كحلي', hex: '#1f2a44' },
  { name: 'أزرق', hex: '#3f6b8a' },
  { name: 'زيتي', hex: '#4a5d3a' },
  { name: 'أخضر غامق', hex: '#2f4a3a' },
  { name: 'بيج', hex: '#d8c7a5' },
  { name: 'كريمي', hex: '#efe4cc' },
  { name: 'جملي', hex: '#b08457' },
  { name: 'بني', hex: '#6b4a35' },
  { name: 'خمري', hex: '#6d2232' },
  { name: 'أحمر', hex: '#b4432f' },
  { name: 'وردي', hex: '#e3a6b4' },
  { name: 'ليلكي', hex: '#b6a4cf' },
];

/** Light colors need a visible border on cream backgrounds. */
export function isLight(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return false;
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 200;
}

/** A round color dot: the hex if set, otherwise the product photo, otherwise the first letter. */
export function Swatch({ hex, image, label, size = 34, className = '' }) {
  const style = { width: size, height: size };
  if (hex) return <span className={`swatch${isLight(hex) ? ' is-light' : ''} ${className}`} style={{ ...style, background: hex }} />;
  if (image) return <img className={`swatch is-photo ${className}`} style={style} src={imageUrl(image)} alt="" loading="lazy" />;
  return (
    <span className={`swatch is-letter ${className}`} style={style}>
      {(label || '?').trim()[0]}
    </span>
  );
}
