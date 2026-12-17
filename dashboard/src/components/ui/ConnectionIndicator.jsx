import { useStreamStatus } from '../../hooks/useStreamStatus';
import { tint } from './status';

export default function ConnectionIndicator({ compact = false }) {
  const s = useStreamStatus();
  return (
    <div
      className="inline-flex items-center gap-2 h-8 px-2.5 rounded-md border border-line text-[12px] font-medium"
      style={{ background: tint(s.color, 8), color: s.color }}
      title={`${s.detail} · WebSocket /ws/simulation`}
    >
      <span className={`status-dot ${s.key === 'live' ? 'pulse' : ''}`} style={{ background: s.color, color: s.color }} />
      <span>{s.label}</span>
      {!compact && <span className="text-fg-3 font-normal num hidden xl:inline">· {s.ago}</span>}
    </div>
  );
}
