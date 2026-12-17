import { useSim } from './useSim';
import { useNow } from './useNow';
import { relTime } from '../lib/format';

const STALE_MS = 5000;

// Derives the stream state from real socket events only.
export function useStreamStatus() {
  const { state } = useSim();
  const now = useNow(1000);
  const stale = state.connected && state.lastUpdateAt && now - state.lastUpdateAt > STALE_MS;
  let key = 'connecting';
  if (state.connected) key = stale ? 'stalled' : state.replayMode ? 'replay' : state.lastUpdateAt ? 'live' : 'waiting';
  else if (state.reconnecting) key = 'reconnecting';
  const map = {
    connecting: { label: 'Connecting', color: 'var(--fg-muted)', detail: 'Opening WebSocket…' },
    waiting: { label: 'Connected', color: 'var(--primary)', detail: 'Waiting for first tick' },
    live: { label: 'Live', color: 'var(--success)', detail: 'Streaming simulation ticks' },
    replay: { label: 'Replay', color: 'var(--purple)', detail: 'Replay stream in progress' },
    stalled: { label: 'Stalled', color: 'var(--warning)', detail: `No tick for over ${STALE_MS / 1000}s` },
    reconnecting: { label: 'Offline', color: 'var(--critical)', detail: `Reconnecting (attempt ${state.reconnectAttempts})` },
  };
  return { key, ...map[key], now, lastUpdateAt: state.lastUpdateAt, ago: relTime(state.lastUpdateAt, now), state };
}

