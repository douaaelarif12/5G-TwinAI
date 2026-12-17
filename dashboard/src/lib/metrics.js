import { CELL_IDS, NUM_CELLS, NUM_UES, THRESHOLDS } from '../constants';
import { isNum } from './format';

const n = (v) => (isNum(v) ? v : null);

export const mean = (arr) => {
  const v = arr.filter(isNum);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};
export const sum = (arr) => arr.filter(isNum).reduce((a, b) => a + b, 0);
export const max = (arr) => {
  const v = arr.filter(isNum);
  return v.length ? Math.max(...v) : null;
};
export const min = (arr) => {
  const v = arr.filter(isNum);
  return v.length ? Math.min(...v) : null;
};
export function percentile(arr, p) {
  const v = arr.filter(isNum).sort((a, b) => a - b);
  if (!v.length) return null;
  const idx = Math.min(v.length - 1, Math.max(0, Math.ceil((p / 100) * v.length) - 1));
  return v[idx];
}

/* ── Status helpers ─────────────────────────────────────────────── */
export function levelHigh(value, { warning, critical }) {
  if (!isNum(value)) return 'unknown';
  if (value >= critical) return 'critical';
  if (value >= warning) return 'warning';
  return 'healthy';
}
export function levelLow(value, { warning, critical }) {
  if (!isNum(value)) return 'unknown';
  if (value <= critical) return 'critical';
  if (value <= warning) return 'warning';
  return 'healthy';
}
const RANK = { unknown: -1, healthy: 0, warning: 1, critical: 2 };
export const worst = (...levels) =>
  levels.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'unknown');

/* ── Field access (tolerant to missing data) ────────────────────── */
export const cellOf = (tick, i) => tick?.cells?.[i] ?? null;
export const cellLoad = (tick, i) => n(cellOf(tick, i)?.load_percent);
export const cellThroughput = (tick, i) => n(cellOf(tick, i)?.throughput_mbps);
export const cellLatency = (tick, i) => n(cellOf(tick, i)?.latency_ms);
export const congestionProb = (tick, i) => n(tick?.congestion_predictions?.[i]);
export const ppoAction = (tick, i) => n(tick?.ppo_actions?.[i]);

export const uesOn = (tick, i) => (tick?.ues ?? []).filter((u) => u.connected_cell === i);
// Mean SINR of the UEs served by cell i (derived from per-UE SINR).
export const cellSinr = (tick, i) => mean(uesOn(tick, i).map((u) => u.sinr_db));

// Packet loss is only shown when the backend actually reports it.
const PACKET_LOSS_KEYS = ['packet_loss', 'packet_loss_rate', 'packet_loss_percent', 'packet_loss_pct'];
export function packetLoss(tick) {
  const k = tick?.kpis ?? {};
  for (const key of PACKET_LOSS_KEYS) if (isNum(k[key])) return { value: k[key], key };
  return null;
}

// Separate model outputs are rendered only if the backend exposes them.
export function modelOutputs(tick, i) {
  const lstm = n(tick?.lstm_predictions?.[i] ?? tick?.predictions?.lstm?.[i]);
  const xgb = n(tick?.xgb_predictions?.[i] ?? tick?.xgboost_predictions?.[i] ?? tick?.predictions?.xgboost?.[i]);
  return { lstm, xgb, available: lstm !== null || xgb !== null };
}

/* ── Network summary for one tick ───────────────────────────────── */
export function summarize(tick) {
  if (!tick) return null;
  const cells = tick.cells ?? [];
  const ues = tick.ues ?? [];
  const loads = CELL_IDS.map((i) => cellLoad(tick, i));
  const k = tick.kpis ?? {};
  const pl = packetLoss(tick);
  const avgLoad = mean(loads);
  const maxLoad = max(loads);
  const avgSinr = mean(ues.map((u) => u.sinr_db));
  const probs = CELL_IDS.map((i) => congestionProb(tick, i));
  const anomaly = tick.anomaly ?? null;
  return {
    tick: tick.tick,
    activeGnbs: cells.length,
    totalGnbs: NUM_CELLS,
    connectedUes: n(k.active_ues) ?? ues.length,
    totalUes: NUM_UES,
    totalThroughput: n(k.total_throughput),
    avgCellThroughput: mean(CELL_IDS.map((i) => cellThroughput(tick, i))),
    avgLatency: n(k.mean_latency) ?? mean(CELL_IDS.map((i) => cellLatency(tick, i))),
    avgLoad,
    maxLoad,
    avgSinr,
    handovers: n(k.handover_count),
    packetLoss: pl?.value ?? null,
    packetLossKey: pl?.key ?? null,
    maxCongestion: max(probs),
    anomalyScore: n(anomaly?.anomaly_score),
    anomalySeverity: anomaly?.severity ?? null,
    isAnomaly: anomaly?.is_anomaly === true,
    loadLevel: levelHigh(maxLoad, THRESHOLDS.load),
    congestionLevel: levelHigh(max(probs), THRESHOLDS.congestion),
    anomalyLevel: anomaly
      ? anomaly.severity === 'critical' ? 'critical' : anomaly.severity === 'warning' ? 'warning' : 'healthy'
      : 'unknown',
  };
}

export function networkLevel(s) {
  if (!s) return 'unknown';
  return worst(s.loadLevel, s.congestionLevel, s.anomalyLevel);
}

/* ── Series over the tick buffer ────────────────────────────────── */
export const series = (ticks, fn) => ticks.map((t) => ({ tick: t.tick, v: fn(t) }));

// Detect UE-level handover events (is_handover flag) across the buffer.
export function handoverEvents(ticks, limit = 50) {
  const out = [];
  for (let k = ticks.length - 1; k >= 0 && out.length < limit; k--) {
    const t = ticks[k];
    const prev = ticks[k - 1];
    (t.ues ?? []).forEach((u) => {
      if (!u.is_handover) return;
      const from = prev?.ues?.find((p) => p.ue_id === u.ue_id)?.connected_cell;
      out.push({
        tick: t.tick, ue: u.ue_id, to: u.connected_cell,
        from: isNum(from) && from !== u.connected_cell ? from : null,
        sinr: n(u.sinr_db), profile: u.traffic_profile,
      });
    });
  }
  return out.slice(0, limit);
}

// Derived alert feed from data already in the buffer (no fabricated events).
export function deriveAlerts(ticks, limit = 30) {
  const out = [];
  for (let k = ticks.length - 1; k > 0 && out.length < limit; k--) {
    const t = ticks[k];
    const p = ticks[k - 1];
    const sevNow = t.anomaly?.severity;
    const sevPrev = p.anomaly?.severity;
    if (sevNow && sevNow !== 'normal' && sevNow !== sevPrev) {
      out.push({ id: `a-${t.tick}`, tick: t.tick, level: sevNow, kind: 'anomaly', route: 'anomaly',
        title: `Anomaly ${sevNow}`, detail: `Score ${(t.anomaly.anomaly_score ?? 0).toFixed(3)}` });
    }
    CELL_IDS.forEach((i) => {
      const now = congestionProb(t, i);
      const before = congestionProb(p, i);
      if (isNum(now) && isNum(before) && now >= THRESHOLDS.congestion.critical && before < THRESHOLDS.congestion.critical) {
        out.push({ id: `c-${t.tick}-${i}`, tick: t.tick, level: 'critical', kind: 'congestion', route: 'predictions',
          title: `Cell ${i} congestion risk`, detail: `Probability ${(now * 100).toFixed(0)}% at +30 s` });
      }
      const l = cellLoad(t, i);
      const lp = cellLoad(p, i);
      if (isNum(l) && isNum(lp) && l >= THRESHOLDS.load.critical && lp < THRESHOLDS.load.critical) {
        out.push({ id: `l-${t.tick}-${i}`, tick: t.tick, level: 'critical', kind: 'load', route: 'analytics',
          title: `Cell ${i} overload`, detail: `PRB load ${(l * 100).toFixed(0)}%` });
      }
    });
  }
  return out.slice(0, limit);
}
