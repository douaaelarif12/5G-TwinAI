// Shared recharts axis/grid props so every chart looks the same.
export const gridProps = (t) => ({ stroke: t.grid, vertical: false });
export const xTickProps = (t) => ({
  dataKey: 'tick', tick: t.axis, tickLine: false, axisLine: { stroke: t.border }, minTickGap: 28,
});
export const yProps = (t, extra = {}) => ({ tick: t.axis, tickLine: false, axisLine: false, width: 44, ...extra });
export const yLabel = (t, value) => ({ value, angle: -90, position: 'insideLeft', offset: 12, style: { fill: t.fgMuted, fontSize: 11, textAnchor: 'middle' } });
