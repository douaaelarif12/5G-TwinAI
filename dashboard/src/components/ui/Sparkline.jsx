import { useId } from 'react';
import { isNum } from '../../lib/format';

// Lightweight SVG sparkline — real history only (no interpolation of missing points).
export default function Sparkline({ data, color = 'var(--primary)', height = 28, domain }) {
  const id = useId();
  const pts = (data ?? []).filter(isNum);
  if (pts.length < 2) return <div style={{ height }} />;
  const lo = domain ? domain[0] : Math.min(...pts);
  const hi = domain ? domain[1] : Math.max(...pts);
  const span = hi - lo || 1;
  const W = 100;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * W, height - 2 - ((v - lo) / span) * (height - 4)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  const area = `${line} L${W},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" width="100%" height={height} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
