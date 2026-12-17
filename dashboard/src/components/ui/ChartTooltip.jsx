import { isNum } from '../../lib/format';

// Recharts custom tooltip. `format(value, entry)` returns the display string.
export default function ChartTooltip({ active, payload, label, labelFormatter, format, hideZero = false }) {
  if (!active || !payload?.length) return null;
  const items = payload.filter((p) => p.value !== null && p.value !== undefined && !(hideZero && p.value === 0));
  if (!items.length) return null;
  return (
    <div className="rounded-md border border-line-strong px-3 py-2 text-[12px] shadow-xl" style={{ background: 'var(--elevated)', minWidth: 150 }}>
      <div className="text-fg-3 text-[11px] mb-1.5 num">{labelFormatter ? labelFormatter(label) : `Tick ${label}`}</div>
      <div className="flex flex-col gap-1">
        {items.map((p) => (
          <div key={p.dataKey ?? p.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-fg-2">
              <span className="w-2 h-2 rounded-sm" style={{ background: p.color ?? p.stroke ?? p.fill }} />
              {p.name}
            </span>
            <span className="num font-medium text-fg">
              {format ? format(p.value, p) : isNum(p.value) ? p.value.toFixed(2) : String(p.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
