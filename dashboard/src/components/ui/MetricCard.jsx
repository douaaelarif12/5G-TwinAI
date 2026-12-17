import InfoTip from './InfoTip';
import Sparkline from './Sparkline';
import { levelColor } from './status';

export default function MetricCard({
  label, value, unit, level = 'unknown', info, sub, spark, sparkDomain, sparkColor, unavailable, icon,
}) {
  const color = levelColor(level);
  return (
    <div className="card card-interactive p-3.5 flex flex-col gap-2 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {icon}
          <span className="text-[12px] font-medium text-fg-2 truncate">{label}</span>
          <InfoTip text={info} />
        </div>
        {!unavailable && <span className="status-dot" style={{ background: color }} title={level} />}
      </div>
      {unavailable ? (
        <div className="flex flex-col gap-1">
          <span className="text-[20px] font-semibold text-fg-3 leading-none">N/A</span>
          <span className="text-[11px] text-fg-3 leading-snug">{unavailable}</span>
        </div>
      ) : (
        <>
          <div className="flex items-baseline gap-1.5">
            <span className="num text-[24px] font-semibold leading-none text-fg tracking-tight">{value}</span>
            {unit && <span className="text-[12px] text-fg-3 font-medium">{unit}</span>}
          </div>
          {sub && <div className="text-[11.5px] text-fg-3 num truncate">{sub}</div>}
          {spark && <Sparkline data={spark} domain={sparkDomain} color={sparkColor ?? 'var(--primary)'} height={26} />}
        </>
      )}
    </div>
  );
}
