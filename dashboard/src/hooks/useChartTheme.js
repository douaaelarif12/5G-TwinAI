import { useMemo } from 'react';
import { useTheme } from './useTheme';
import { THEMES, CELL_PALETTE, PROFILE_PALETTE } from '../theme/tokens';

// Concrete colour values for SVG/recharts (CSS variables are not reliable in SVG attributes).
export function useChartTheme() {
  const { theme } = useTheme();
  return useMemo(() => {
    const t = THEMES[theme];
    return {
      ...t,
      cells: CELL_PALETTE[theme],
      profiles: PROFILE_PALETTE,
      axis: { fill: t.fgMuted, fontSize: 11 },
    };
  }, [theme]);
}
