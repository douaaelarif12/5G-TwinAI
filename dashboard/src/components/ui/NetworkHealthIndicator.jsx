import StatusBadge from './StatusBadge';
import { levelColor } from './status';

// Shows the overall state and the three real signals it is derived from.
export default function NetworkHealthIndicator({ overall, items }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-lg flex items-center justify-center border" style={{ borderColor: levelColor(overall), background: `color-mix(in srgb, ${levelColor(overall)} 12%, transparent)` }}>
          <span className="status-dot pulse" style={{ background: levelColor(overall), color: levelColor(overall), width: 10, height: 10 }} />
        </div>
        <div>
          <div className="text-[11px] text-fg-3">Overall network state</div>
          <StatusBadge level={overall} className="mt-1" />
        </div>
      </div>
      <div className="flex flex-col divide-y divide-[var(--border)] border-t border-line">
        {items.map((it) => (
          <div key={it.label} className="flex items-center justify-between py-2 gap-3">
            <div className="min-w-0">
              <div className="text-[12px] text-fg-2">{it.label}</div>
              <div className="text-[11px] text-fg-3 truncate">{it.hint}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="num text-[13px] font-semibold text-fg">{it.value}</span>
              <span className="status-dot" style={{ background: levelColor(it.level) }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
