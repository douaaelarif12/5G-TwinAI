import InfoTip from './InfoTip';

export default function ChartCard({ title, subtitle, info, actions, footer, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`card flex flex-col min-w-0 ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 px-4 pt-3.5 pb-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-[13px] font-semibold text-fg truncate">{title}</h3>
              <InfoTip text={info} />
            </div>
            {subtitle && <p className="text-[11.5px] text-fg-3 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 max-w-full">{actions}</div>}
        </header>
      )}
      <div className={`px-4 pb-4 flex-1 min-h-0 ${bodyClassName}`}>{children}</div>
      {footer && <footer className="px-4 py-2.5 border-t border-line text-[11.5px] text-fg-3">{footer}</footer>}
    </section>
  );
}
