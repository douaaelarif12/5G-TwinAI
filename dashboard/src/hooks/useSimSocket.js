import { useEffect } from 'react';
import { useSim } from './useSim';

const RECONNECT_MS = 3000; // unchanged from the original implementation

// Same endpoint, same message types, same reconnect policy as before.
// Refactored only to satisfy hook rules and to avoid reconnecting after unmount.
export function useSimSocket() {
  const { dispatch } = useSim();

  useEffect(() => {
    let ws = null;
    let timer = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/simulation`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        dispatch({ type: 'SET_CONNECTED', payload: true });
        clearTimeout(timer);
      };
      ws.onmessage = (e) => {
        let msg;
        try { msg = JSON.parse(e.data); } catch { return; }
        if (msg.type === 'history') dispatch({ type: 'LOAD_HISTORY', payload: msg.payload?.ticks });
        else if (msg.type === 'tick_update') dispatch({ type: 'NEW_TICK', payload: msg.payload });
        else if (msg.type === 'replay_end') dispatch({ type: 'REPLAY_END' });
      };
      ws.onclose = () => {
        if (disposed) return;
        dispatch({ type: 'SET_RECONNECTING' });
        timer = setTimeout(connect, RECONNECT_MS);
      };
      ws.onerror = () => ws.close();
    };

    connect();
    return () => {
      disposed = true;
      clearTimeout(timer);
      ws?.close();
    };
  }, [dispatch]);
}
