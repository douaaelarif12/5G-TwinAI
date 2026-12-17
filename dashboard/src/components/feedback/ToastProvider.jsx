import { useCallback, useMemo, useRef, useState } from 'react';
import { ToastContext } from './toast-context';
import Icon from '../icons/Icon';
import { levelColor } from '../ui/status';

const ICON = { healthy: 'check', warning: 'anomaly', critical: 'anomaly', info: 'info' };

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(({ title, description, level = 'info', duration = 5000 }) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-3), { id, title, description, level }]);
    if (duration) setTimeout(() => dismiss(id), duration);
  }, [dismiss]);

  const value = useMemo(() => ({ push, dismiss }), [push, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))]" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="card animate-toast shadow-2xl flex items-start gap-3 px-3.5 py-3" style={{ background: 'var(--elevated)', borderLeft: `3px solid ${levelColor(t.level)}` }}>
            <span style={{ color: levelColor(t.level) }} className="mt-0.5"><Icon name={ICON[t.level] ?? 'info'} size={16} /></span>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-fg">{t.title}</p>
              {t.description && <p className="text-[12px] text-fg-2 mt-0.5 leading-snug">{t.description}</p>}
            </div>
            <button type="button" className="text-fg-3 hover:text-fg" onClick={() => dismiss(t.id)} aria-label="Dismiss notification"><Icon name="x" size={14} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
