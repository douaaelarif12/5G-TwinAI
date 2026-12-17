import { useEffect, useMemo, useRef, useState } from 'react';
import { useSim } from '../../hooks/useSim';
import { deriveAlerts } from '../../lib/metrics';
import Icon from '../icons/Icon';
import { levelColor } from '../ui/status';

// Alerts are derived from threshold crossings present in the tick buffer (last 300 ticks).
export default function AlertsMenu({ onNavigate }) {
  const { state } = useSim();
  const [open, setOpen] = useState(false);
  const [seenTick, setSeenTick] = useState(0);
  const ref = useRef(null);
  const alerts = useMemo(() => deriveAlerts(state.ticks, 30), [state.ticks]);
  const unread = alerts.filter((a) => a.tick > seenTick).length;

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const toggle = () => {
    if (!open && alerts.length) setSeenTick(alerts[0].tick);
    setOpen((o) => !o);
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn btn-ghost btn-icon relative" onClick={toggle} aria-label={`Alerts${unread ? ` (${unread} new)` : ''}`} aria-expanded={open}>
        <Icon name="bell" size={17} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full text-[9.5px] font-bold text-white flex items-center justify-center num" style={{ background: 'var(--critical)' }}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-[60] w-[340px] max-w-[calc(100vw-1.5rem)] card shadow-2xl animate-page" style={{ background: 'var(--card)' }}>
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-line">
            <span className="text-[13px] font-semibold text-fg">Alerts</span>
            <span className="text-[11px] text-fg-3">From the last {state.ticks.length} ticks</span>
          </div>
          <div className="max-h-[360px] overflow-auto">
            {alerts.length === 0 ? (
              <p className="px-3.5 py-6 text-center text-[12px] text-fg-3">No threshold crossings in the current buffer.</p>
            ) : alerts.map((a) => (
              <button key={a.id} type="button" onClick={() => { onNavigate(a.route); setOpen(false); }} className="w-full text-left flex items-start gap-2.5 px-3.5 py-2.5 border-b border-line last:border-0 hover:bg-elevated transition-colors">
                <span className="status-dot mt-1.5" style={{ background: levelColor(a.level) }} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[12.5px] text-fg font-medium">{a.title}</span>
                  <span className="block text-[11.5px] text-fg-3">{a.detail}</span>
                </span>
                <span className="text-[11px] text-fg-3 num shrink-0">#{a.tick}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
