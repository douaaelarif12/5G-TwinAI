import { useEffect, useRef } from 'react';
import { useSim } from '../../hooks/useSim';
import { useToast } from '../../hooks/useToast';

// Emits toasts on real state transitions only (connection, replay, anomaly severity).
export default function StreamNotifier() {
  const { state } = useSim();
  const { push } = useToast();
  const prev = useRef({ connected: false, lost: false, replay: false, severity: null });

  useEffect(() => {
    const p = prev.current;
    if (p.connected && !state.connected) {
      p.lost = true;
      push({ level: 'critical', title: 'Simulation stream disconnected', description: 'Showing the last received data. Reconnecting every 3 s.' });
    } else if (!p.connected && state.connected && p.lost) {
      p.lost = false;
      push({ level: 'healthy', title: 'Simulation stream restored', description: 'Live ticks are being received again.' });
    }
    p.connected = state.connected;
  }, [state.connected, push]);

  useEffect(() => {
    const p = prev.current;
    if (!p.replay && state.replayMode) push({ level: 'info', title: 'Replay started', description: 'The backend is streaming a recorded scenario.' });
    if (p.replay && !state.replayMode) push({ level: 'info', title: 'Replay finished' });
    p.replay = state.replayMode;
  }, [state.replayMode, push]);

  const severity = state.currentTick?.anomaly?.severity ?? null;
  useEffect(() => {
    const p = prev.current;
    if (severity === 'critical' && p.severity && p.severity !== 'critical') {
      push({ level: 'critical', title: 'Critical anomaly detected', description: `Tick ${state.currentTick?.tick} · IsolationForest score above 0.75.` });
    }
    p.severity = severity;
  }, [severity, push, state.currentTick?.tick]);

  return null;
}
