// Network constants and thresholds shared by every view.
// Values are taken from the original panels so behaviour stays identical.

export const NUM_CELLS = 3;
export const NUM_UES = 20;
export const CELL_IDS = [0, 1, 2];

// Legacy export kept for compatibility (dark-theme cell colours).
export const CELL_COLORS = { 0: '#38BDF8', 1: '#A78BFA', 2: '#2DD4BF' };

// PPO discrete action space — Discrete(4).
// Labels follow the agent documentation (NoOp, LoadBalance, MassBalance, EmergencyHandover).
export const ACTIONS = [
  { id: 0, name: 'NoOp', short: 'NoOp', desc: 'No intervention: the network is considered healthy.' },
  { id: 1, name: 'LoadBalance', short: 'LoadBal.', desc: 'Soft handover: move UEs from the busiest cell to the least-loaded one.' },
  { id: 2, name: 'MassBalance', short: 'MassBal.', desc: 'Aggressive rebalancing across all three cells simultaneously.' },
  { id: 3, name: 'EmergencyHandover', short: 'Emergency', desc: 'Hard handover for critical overload (PRB load ≥ 90%).' },
];
export const ACTION_NAMES = Object.fromEntries(ACTIONS.map((a) => [a.id, a.name]));

export const THRESHOLDS = {
  load: { warning: 0.7, critical: 0.9 },          // PRB utilisation (0–1)
  latency: { warning: 50, critical: 80 },          // ms
  congestion: { warning: 0.4, critical: 0.7 },     // ensemble probability (0–1)
  anomaly: { warning: 0.55, critical: 0.75 },      // IsolationForest score (0–1)
  handovers: { warning: 3, critical: 6 },          // per tick
  sinr: { warning: 10, critical: 0 },              // dB, lower is worse
};

export const STATUS_COLOR = (load) =>
  load > THRESHOLDS.load.critical ? '#EF4444' : load > THRESHOLDS.load.warning ? '#F59E0B' : '#22C55E';

export const PREDICTION_HORIZON_TICKS = 30; // +30 ticks = +30 s
export const ENSEMBLE_WEIGHTS = { lstm: 0.6, xgb: 0.4 };
