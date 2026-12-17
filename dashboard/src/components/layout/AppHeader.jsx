import { useSim } from '../../hooks/useSim';
import { useTheme } from '../../hooks/useTheme';
import { useStreamStatus } from '../../hooks/useStreamStatus';
import ConnectionIndicator from '../ui/ConnectionIndicator';
import AlertsMenu from './AlertsMenu';
import Icon from '../icons/Icon';
import { clock } from '../../lib/format';
import { findNav } from './navigation';

export default function AppHeader({ active, onMenu, onNavigate }) {
  const { state } = useSim();
  const { theme, toggle } = useTheme();
  const stream = useStreamStatus();
  const nav = findNav(active);
  const tick = state.currentTick?.tick;

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center gap-3 px-3 sm:px-5 border-b border-line backdrop-blur" style={{ background: 'color-mix(in srgb, var(--bg) 88%, transparent)' }}>
      <button type="button" className="btn btn-ghost btn-icon lg:hidden" onClick={onMenu} aria-label="Open navigation">
        <Icon name="menu" size={18} />
      </button>

      <div className="min-w-0 flex-1">
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-[11.5px] text-fg-3">
          <span>Digital Twin</span>
          <Icon name="chevronRight" size={12} />
          <span>{nav.group}</span>
        </nav>
        <div className="text-[14px] font-semibold text-fg truncate leading-tight">{nav.label}</div>
      </div>

      <div className="hidden md:flex items-center gap-4 text-[12px] text-fg-3 mr-1">
        <div className="flex items-center gap-1.5" title="Current simulation tick (1 tick = 1 s)">
          <Icon name="clock" size={14} />
          <span>Tick</span>
          <span className="num font-semibold text-fg">{tick ?? '—'}</span>
        </div>
        <div className="hidden xl:flex items-center gap-1.5" title="Wall-clock time of the last tick received">
          <span>Updated</span>
          <span className="num text-fg-2">{clock(stream.lastUpdateAt)}</span>
        </div>
      </div>

      <ConnectionIndicator />
      <AlertsMenu onNavigate={onNavigate} />
      <button type="button" className="btn btn-ghost btn-icon" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </button>
    </header>
  );
}
