import { useLayoutEffect, useState } from 'react';
import { ThemeContext } from './theme-context';
import { applyTheme } from '../theme/tokens';

const STORAGE_KEY = '5g-theme'; // unchanged key: preserves the user's saved choice

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  });

  useLayoutEffect(() => {
    applyTheme(theme);
    document.documentElement.classList.toggle('light', theme === 'light');
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* storage unavailable */ }
  }, [theme]);

  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}
