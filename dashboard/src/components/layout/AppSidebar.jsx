import { NAV_GROUPS } from './navigation';
import Icon from '../icons/Icon';

export default function AppSidebar({ active, onNavigate, collapsed, onToggleCollapsed, mobileOpen, onCloseMobile, onExit }) {
  const width = collapsed ? 64 : 248;
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden" style={{ background: 'var(--overlay)' }} onClick={onCloseMobile} />}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col border-r border-line transition-[width,transform] duration-200 ease-out
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
        style={{ width: mobileOpen ? 264 : width, background: 'var(--surface)' }}
        aria-label="Main navigation"
      >
        {/* Brand */}
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-line shrink-0">
          <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 text-[12px] font-bold text-white" style={{ background: 'linear-gradient(135deg, var(--primary), var(--cyan))' }}>
            5G
          </div>
          {(!collapsed || mobileOpen) && (
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-fg leading-tight truncate">Network Digital Twin</div>
              <div className="text-[11px] text-fg-3 leading-tight truncate">Network Intelligence Platform</div>
            </div>
          )}
          <button type="button" className="btn btn-ghost btn-icon ml-auto lg:hidden" onClick={onCloseMobile} aria-label="Close navigation">
            <Icon name="x" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 flex flex-col gap-4">
          {NAV_GROUPS.map((g) => (
            <div key={g.label}>
              {(!collapsed || mobileOpen) ? (
                <div className="eyebrow px-2.5 mb-1.5">{g.label}</div>
              ) : (
                <div className="divider mx-2 mb-2" />
              )}
              <ul className="flex flex-col gap-0.5">
                {g.items.map((item) => {
                  const isActive = active === item.id;
                  const showLabel = !collapsed || mobileOpen;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => { onNavigate(item.id); onCloseMobile(); }}
                        title={showLabel ? item.desc : item.label}
                        aria-current={isActive ? 'page' : undefined}
                        className={`group relative w-full flex items-center gap-3 h-9 rounded-md text-[13px] transition-colors
                          ${showLabel ? 'px-2.5' : 'justify-center'}
                          ${isActive ? 'text-fg font-medium' : 'text-fg-2 hover:text-fg hover:bg-elevated'}`}
                        style={isActive ? { background: 'var(--elevated)' } : undefined}
                      >
                        {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r" style={{ background: 'var(--primary)' }} />}
                        <Icon name={item.icon} size={17} style={{ color: isActive ? 'var(--primary)' : undefined }} />
                        {showLabel && <span className="truncate">{item.label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-line p-2.5 flex flex-col gap-1 shrink-0">
          <button type="button" onClick={onExit} className={`w-full flex items-center gap-3 h-9 rounded-md text-[13px] text-fg-2 hover:text-fg hover:bg-elevated transition-colors ${collapsed && !mobileOpen ? 'justify-center' : 'px-2.5'}`} title="Back to landing page">
            <Icon name="arrowLeft" size={17} />
            {(!collapsed || mobileOpen) && <span>Landing page</span>}
          </button>
          <button type="button" onClick={onToggleCollapsed} className={`hidden lg:flex w-full items-center gap-3 h-9 rounded-md text-[13px] text-fg-3 hover:text-fg hover:bg-elevated transition-colors ${collapsed ? 'justify-center' : 'px-2.5'}`} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={17} />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
