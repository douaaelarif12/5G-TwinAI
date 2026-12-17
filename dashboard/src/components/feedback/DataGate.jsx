import { useSim } from '../../hooks/useSim';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import EmptyState from '../ui/EmptyState';

// Renders children only once real data exists; otherwise an honest loading/offline state.
export default function DataGate({ children, skeleton }) {
  const { state } = useSim();
  if (state.currentTick) return children;
  if (state.reconnecting) {
    return (
      <div className="card">
        <EmptyState
          icon="signal"
          tone="error"
          title="Simulation backend unreachable"
          description={`The WebSocket at /ws/simulation is not responding. Retrying every 3 s (attempt ${state.reconnectAttempts}). Start the backend on port 8000 to see live data.`}
        />
      </div>
    );
  }
  return skeleton ?? <LoadingSkeleton />;
}
