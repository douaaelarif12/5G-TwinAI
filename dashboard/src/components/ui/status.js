// Status → colour/label mapping shared by badges, cards and charts.
export const LEVEL = {
  healthy: { color: 'var(--success)', label: 'Healthy' },
  warning: { color: 'var(--warning)', label: 'Warning' },
  critical: { color: 'var(--critical)', label: 'Critical' },
  info: { color: 'var(--primary)', label: 'Info' },
  unknown: { color: 'var(--fg-muted)', label: 'No data' },
};
export const levelColor = (level) => (LEVEL[level] ?? LEVEL.unknown).color;
export const levelLabel = (level) => (LEVEL[level] ?? LEVEL.unknown).label;
export const tint = (color, pct = 14) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
