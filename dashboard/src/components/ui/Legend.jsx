export default function Legend({ items, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-fg-2 ${className}`}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          {it.shape === 'line' ? (
            <span className="w-3.5 h-0 border-t-2" style={{ borderColor: it.color, borderStyle: it.dashed ? 'dashed' : 'solid' }} />
          ) : it.shape === 'ring' ? (
            <span className="w-2.5 h-2.5 rounded-full border-2" style={{ borderColor: it.color }} />
          ) : it.shape === 'triangle' ? (
            <span className="w-2.5 h-2.5" style={{ background: it.color, clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' }} />
          ) : (
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: it.color }} />
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}
