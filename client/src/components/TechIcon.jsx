import { Cloud } from 'lucide-react';
import { ICONS } from '../catalog/icons.js';

/** Darken / lighten a hex colour by percent (-100..100). */
export function shade(hex, pct) {
  const h = (hex || '#64748b').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = pct < 0 ? 0 : 255, p = Math.abs(pct) / 100;
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Original ArchFlow element icon: coloured tile + symbol + short code.
 */
export default function TechIcon({ element, size = 36, color, showCode = true }) {
  const Icon = ICONS[element?.icon] || Cloud;
  const c = color || element?.color || '#64748b';
  const withCode = showCode && size >= 30 && element?.code;
  return (
    <div
      className="tech-icon"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        background: `linear-gradient(140deg, ${shade(c, 12)} 0%, ${c} 55%, ${shade(c, -22)} 100%)`,
      }}
      title={element?.label}
    >
      <Icon size={Math.round(size * (withCode ? 0.42 : 0.55))} strokeWidth={2.1} color="#fff" />
      {withCode && (
        <span className="tech-icon-code" style={{ fontSize: Math.max(7, Math.round(size * 0.2)) }}>
          {element.code}
        </span>
      )}
    </div>
  );
}
