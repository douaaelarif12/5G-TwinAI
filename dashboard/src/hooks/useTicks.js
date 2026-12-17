import { useMemo } from 'react';
import { useSim } from './useSim';

// Last `count` ticks from the shared buffer (max 300, same as before).
export function useTicks(count = 60) {
  const { state } = useSim();
  const ticks = useMemo(() => state.ticks.slice(-count), [state.ticks, count]);
  return { ticks, current: state.currentTick, all: state.ticks, state };
}
