import { useStreamStatus } from '../../hooks/useStreamStatus';
import Icon from '../icons/Icon';

// Shown when data exists but the stream is no longer live: values are frozen, never simulated.
export default function StaleBanner() {
  const s = useStreamStatus();
  if (!s.state.currentTick || (s.key !== 'reconnecting' && s.key !== 'stalled')) return null;
  const color = s.key === 'reconnecting' ? 'var(--critical)' : 'var(--warning)';
  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-md text-[12.5px] border" style={{ color, borderColor: `color-mix(in srgb, ${color} 35%, transparent)`, background: `color-mix(in srgb, ${color} 8%, transparent)` }}>
      <Icon name="anomaly" size={15} />
      <span className="text-fg-2">
        <strong style={{ color }}>{s.key === 'reconnecting' ? 'Stream offline.' : 'Stream stalled.'}</strong>{' '}
        Displaying last received data (tick {s.state.currentTick.tick}, {s.ago}). Values are not updated until the connection resumes.
      </span>
    </div>
  );
}
