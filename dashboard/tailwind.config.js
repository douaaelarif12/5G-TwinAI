/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        card: 'var(--card)',
        elevated: 'var(--elevated)',
        line: 'var(--border)',
        'line-strong': 'var(--border-strong)',
        fg: 'var(--fg)',
        'fg-2': 'var(--fg-secondary)',
        'fg-3': 'var(--fg-muted)',
        primary: 'var(--primary)',
        cyan: 'var(--cyan)',
        violet: 'var(--purple)',
        ok: 'var(--success)',
        warn: 'var(--warning)',
        crit: 'var(--critical)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        '2xs': ['10.5px', '14px'],
      },
      screens: { '3xl': '1800px' },
    },
  },
  plugins: [],
};
