export default function DataTable({ columns, rows, rowKey, empty, maxHeight, onRowClick, activeKey, dense = false }) {
  if (!rows?.length) return empty ?? null;
  return (
    <div className="overflow-auto" style={{ maxHeight }}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={{ textAlign: c.align ?? 'left', width: c.width }}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const k = rowKey ? rowKey(r, i) : i;
            const active = activeKey !== undefined && activeKey === k;
            return (
              <tr
                key={k}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                style={{ cursor: onRowClick ? 'pointer' : undefined, background: active ? 'var(--elevated)' : undefined }}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.mono ? 'num' : ''} style={{ textAlign: c.align ?? 'left', padding: dense ? '6px 12px' : undefined }}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
