import { levelColor } from './status';

// value in 0–1. markers: [{at: 0.7, color}] threshold ticks.
export default function ProgressBar({ value, level, color, markers = [], height = 6 }) {
  const v = Math.max(0, Math.min(1, value ?? 0));
  const c = color ?? levelColor(level);
  return (
    <div className="relative w-full rounded-full" style={{ height, background: 'var(--elevated)' }}>
      <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${v * 100}%`, background: c, transition: 'width .4s ease' }} />
      {markers.map((m) => (
        <span key={m.at} className="absolute top-[-2px] bottom-[-2px] w-px" style={{ left: `${m.at * 100}%`, background: m.color ?? 'var(--fg-muted)', opacity: 0.8 }} />
      ))}
    </div>
  );
}
