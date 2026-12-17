import { levelColor, levelLabel, tint } from './status';

export default function StatusBadge({ level = 'unknown', label, dot = true, className = '' }) {
  const color = levelColor(level);
  return (
    <span className={`badge ${className}`} style={{ color, background: tint(color, 14) }}>
      {dot && <span className="status-dot" style={{ background: color, width: 6, height: 6 }} />}
      {label ?? levelLabel(level)}
    </span>
  );
}
