// Single source of truth for the design system colours.
// ThemeProvider writes these values as CSS variables on <html>;
// charts read them through useChartTheme() so SVG gets concrete colours.

export const THEMES = {
  dark: {
    bg: '#080D18',
    surface: '#0D1524',
    card: '#121D2E',
    elevated: '#19263A',
    border: '#26364D',
    borderStrong: '#34475F',
    fg: '#F1F5F9',
    fgSecondary: '#94A3B8',
    fgMuted: '#64748B',
    primary: '#3B82F6',
    cyan: '#06B6D4',
    purple: '#8B5CF6',
    success: '#22C55E',
    warning: '#F59E0B',
    critical: '#EF4444',
    grid: '#1C2A3E',
    mapBg: '#0A111E',
    overlay: 'rgba(3, 7, 15, 0.72)',
    shadow: '0 1px 2px rgba(0,0,0,0.35), 0 8px 24px rgba(0,0,0,0.25)',
  },
  light: {
    bg: '#F4F6FA',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    elevated: '#F1F4F9',
    border: '#DCE3EC',
    borderStrong: '#C3CEDB',
    fg: '#0F172A',
    fgSecondary: '#475569',
    fgMuted: '#7C8BA1',
    primary: '#2563EB',
    cyan: '#0891B2',
    purple: '#7C3AED',
    success: '#16A34A',
    warning: '#D97706',
    critical: '#DC2626',
    grid: '#E6EBF2',
    mapBg: '#F8FAFC',
    overlay: 'rgba(15, 23, 42, 0.45)',
    shadow: '0 1px 2px rgba(15,23,42,0.06), 0 8px 24px rgba(15,23,42,0.06)',
  },
};

// Per-cell identity colours (kept distinct from status colours).
export const CELL_PALETTE = {
  dark: ['#38BDF8', '#A78BFA', '#2DD4BF'],
  light: ['#0284C7', '#7C3AED', '#0D9488'],
};

// 5QI traffic profiles reported by the simulation.
export const PROFILE_PALETTE = {
  Video: '#60A5FA',
  Gaming: '#34D399',
  IoT: '#FBBF24',
  VoIP: '#C084FC',
};

const toVar = (k) => `--${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;

export function applyTheme(name) {
  const t = THEMES[name] ?? THEMES.dark;
  const root = document.documentElement;
  Object.entries(t).forEach(([k, v]) => root.style.setProperty(toVar(k), v));
  CELL_PALETTE[name].forEach((c, i) => root.style.setProperty(`--cell-${i}`, c));
  root.dataset.theme = name;
  root.style.colorScheme = name;
}
