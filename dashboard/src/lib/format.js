export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function fmt(v, digits = 1) {
  if (!isNum(v)) return '—';
  return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export const fmtInt = (v) => (isNum(v) ? Math.round(v).toLocaleString('en-US') : '—');

// 0–1 ratio → "72.4"
export const pct = (v, digits = 1) => (isNum(v) ? fmt(v * 100, digits) : '—');

export function relTime(ts, now = Date.now()) {
  if (!ts) return 'never';
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 2) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

export const clock = (ts) =>
  ts ? new Date(ts).toLocaleTimeString('en-GB', { hour12: false }) : '—';

export const titleCase = (s) =>
  String(s ?? '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
