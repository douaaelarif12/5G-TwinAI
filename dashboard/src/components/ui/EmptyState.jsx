import Icon from '../icons/Icon';

export default function EmptyState({ icon = 'info', title, description, action, tone = 'muted', compact = false }) {
  const color = tone === 'error' ? 'var(--critical)' : tone === 'warning' ? 'var(--warning)' : 'var(--fg-muted)';
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-6' : 'py-12'} px-6`}>
      <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 border border-line" style={{ color, background: 'var(--elevated)' }}>
        <Icon name={icon} size={18} />
      </div>
      <p className="text-[13px] font-semibold text-fg">{title}</p>
      {description && <p className="text-[12px] text-fg-3 mt-1 max-w-sm leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
