import { useMemo, useState } from 'react';
import { ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceArea } from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import ChartTooltip from '../components/ui/ChartTooltip';
import StatusBadge from '../components/ui/StatusBadge';
import ProgressBar from '../components/ui/ProgressBar';
import Segmented from '../components/ui/Segmented';
import Legend from '../components/ui/Legend';
import InfoTip from '../components/ui/InfoTip';
import { gridProps, yProps } from '../components/ui/chartProps';
import { CELL_IDS, THRESHOLDS, PREDICTION_HORIZON_TICKS as H, ENSEMBLE_WEIGHTS } from '../constants';
import { congestionProb, cellLoad, levelHigh, modelOutputs } from '../lib/metrics';
import { levelColor } from '../components/ui/status';
import { pct, isNum } from '../lib/format';

// Offline evaluation figures documented by the project (not computed live by the dashboard).
const REPORTED_METRICS = [
  { k: 'AUC-ROC', v: '0.984' }, { k: 'F1-score', v: '0.871' }, { k: 'Precision', v: '1.000' }, { k: 'Recall', v: '0.771' },
];

export default function PredictionsPage() {
  return <DataGate><PredictionsContent /></DataGate>;
}

function PredictionsContent() {
  const t = useChartTheme();
  const { ticks, current } = useTicks(120);
  const [cell, setCell] = useState(0);
  const [align, setAlign] = useState('target');

  const lastTick = current?.tick ?? 0;
  const timeline = useMemo(() => {
    const byTick = new Map();
    const get = (k) => { if (!byTick.has(k)) byTick.set(k, { tick: k }); return byTick.get(k); };
    ticks.forEach((tk) => {
      get(tk.tick).load = cellLoad(tk, cell);
      const p = congestionProb(tk, cell);
      const at = align === 'target' ? tk.tick + H : tk.tick;
      get(at).prob = p;
    });
    return [...byTick.values()].sort((a, b) => a.tick - b.tick);
  }, [ticks, cell, align]);

  const anyModelBreakdown = CELL_IDS.some((i) => modelOutputs(current, i).available);

  const heat = ticks.slice(-60);

  return (
    <>
      <PageHeader
        title="AI Predictions"
        description="Congestion forecast for each cell, 30 seconds (30 ticks) ahead, produced by the ensemble 0.6 × LSTM + 0.4 × XGBoost. The values are probabilities of a future congestion event, not model confidence."
        meta={<>
          <span>Horizon <strong className="text-fg-2 num">+{H} ticks</strong></span>
          <span>Ensemble <strong className="text-fg-2 num">{ENSEMBLE_WEIGHTS.lstm} LSTM + {ENSEMBLE_WEIGHTS.xgb} XGBoost</strong></span>
          <span>Warning ≥ 40% · critical ≥ 70%</span>
        </>}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {CELL_IDS.map((i) => {
          const p = congestionProb(current, i);
          const lvl = levelHigh(p, THRESHOLDS.congestion);
          const past = ticks.length > 10 ? congestionProb(ticks[ticks.length - 11], i) : null;
          const delta = isNum(p) && isNum(past) ? p - past : null;
          const mo = modelOutputs(current, i);
          return (
            <button key={i} type="button" onClick={() => setCell(i)} aria-pressed={cell === i}
              className="card card-interactive text-left p-4 flex flex-col gap-3" style={cell === i ? { borderColor: t.cells[i] } : undefined}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-fg"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.cells[i] }} />Cell {i}</span>
                <StatusBadge level={lvl} />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-1">
                  <span className="num text-[30px] font-semibold leading-none" style={{ color: lvl === 'healthy' ? 'var(--fg)' : levelColor(lvl) }}>{pct(p)}</span>
                  <span className="text-[13px] text-fg-3">%</span>
                </div>
                <span className="text-[11.5px] num" style={{ color: delta === null ? 'var(--fg-muted)' : delta > 0.02 ? 'var(--warning)' : delta < -0.02 ? 'var(--success)' : 'var(--fg-muted)' }}>
                  {delta === null ? '—' : `${delta >= 0 ? '+' : ''}${(delta * 100).toFixed(1)} pts / 10 s`}
                </span>
              </div>
              <ProgressBar value={p} level={lvl} markers={[{ at: THRESHOLDS.congestion.warning, color: 'var(--warning)' }, { at: THRESHOLDS.congestion.critical, color: 'var(--critical)' }]} />
              <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                <div className="rounded border border-line px-2 py-1.5" style={{ background: 'var(--surface)' }}>
                  <div className="text-fg-3">Measured load now</div>
                  <div className="num text-fg font-semibold text-[13px]">{pct(cellLoad(current, i), 0)}%</div>
                </div>
                <div className="rounded border border-line px-2 py-1.5" style={{ background: 'var(--surface)' }}>
                  <div className="text-fg-3">LSTM / XGBoost</div>
                  <div className="num text-fg font-semibold text-[13px]">{mo.available ? `${pct(mo.lstm, 0)}% / ${pct(mo.xgb, 0)}%` : 'Ensemble only'}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <ChartCard
        title={`Prediction timeline · Cell ${cell}`}
        subtitle={align === 'target'
          ? `Each forecast is plotted at the tick it refers to (issue tick + ${H}). The shaded band is the future still to be observed.`
          : 'Each forecast is plotted at the tick it was issued.'}
        info="Solid line: measured PRB load (actual). Dashed line: predicted probability of congestion. Both share the 0–100% axis but are different quantities."
        actions={<>
          <Segmented ariaLabel="Cell" value={cell} onChange={setCell} options={CELL_IDS.map((i) => ({ value: i, label: `Cell ${i}` }))} />
          <Segmented ariaLabel="Alignment" value={align} onChange={setAlign} options={[{ value: 'target', label: 'At target time' }, { value: 'issued', label: 'At issue time' }]} />
        </>}
      >
        <Legend className="mb-2" items={[
          { label: 'Measured load (actual)', color: t.cells[cell], shape: 'line' },
          { label: 'Congestion probability (predicted)', color: t.fg, shape: 'line', dashed: true },
          { label: 'Warning / critical', color: t.warning, shape: 'line', dashed: true },
        ]} />
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={timeline} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid {...gridProps(t)} />
            <XAxis dataKey="tick" type="number" domain={['dataMin', 'dataMax']} tick={t.axis} tickLine={false} axisLine={{ stroke: t.border }} allowDecimals={false} minTickGap={28} />
            <YAxis {...yProps(t)} domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
            <Tooltip content={<ChartTooltip format={(v) => `${(v * 100).toFixed(1)}%`} />} />
            {align === 'target' && <ReferenceArea x1={lastTick} x2={lastTick + H} fill={t.primary} fillOpacity={0.06} label={{ value: 'forecast horizon', fill: t.fgMuted, fontSize: 11, position: 'insideTop' }} />}
            <ReferenceLine x={lastTick} stroke={t.borderStrong} label={{ value: 'now', fill: t.fgMuted, fontSize: 10, position: 'insideBottomRight' }} />
            <ReferenceLine y={THRESHOLDS.congestion.warning} stroke={t.warning} strokeDasharray="4 4" />
            <ReferenceLine y={THRESHOLDS.congestion.critical} stroke={t.critical} strokeDasharray="4 4" />
            <Area type="monotone" dataKey="load" name="Measured load" stroke={t.cells[cell]} fill={t.cells[cell]} fillOpacity={0.12} strokeWidth={1.75} isAnimationActive={false} connectNulls={false} />
            <Line type="monotone" dataKey="prob" name="Congestion probability" stroke={t.fg} strokeDasharray="5 4" strokeWidth={1.75} dot={false} isAnimationActive={false} connectNulls={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <ChartCard className="xl:col-span-2" title="Probability Heatmap" subtitle={`Congestion probability per cell · last ${heat.length} ticks (one column per tick)`}>
          <div className="flex flex-col gap-1.5">
            {CELL_IDS.map((i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-[11.5px] text-fg-2 w-12 shrink-0">Cell {i}</span>
                <div className="flex-1 flex gap-px h-7 rounded overflow-hidden">
                  {heat.map((tk) => {
                    const p = congestionProb(tk, i) ?? 0;
                    const c = p >= THRESHOLDS.congestion.critical ? t.critical : p >= THRESHOLDS.congestion.warning ? t.warning : t.success;
                    return <div key={tk.tick} className="flex-1" style={{ background: c, opacity: 0.25 + p * 0.75 }} title={`Tick ${tk.tick}: ${(p * 100).toFixed(1)}%`} />;
                  })}
                </div>
              </div>
            ))}
            <div className="flex justify-between text-[11px] text-fg-3 num pl-14">
              <span>#{heat[0]?.tick}</span><span>#{heat.at(-1)?.tick}</span>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Model Evaluation" info="Figures reported by the project's offline evaluation on the held-out test set. They are static and are not recomputed by the dashboard.">
          <div className="grid grid-cols-2 gap-2">
            {REPORTED_METRICS.map((m) => (
              <div key={m.k} className="rounded-md border border-line px-3 py-2" style={{ background: 'var(--surface)' }}>
                <div className="text-[11px] text-fg-3">{m.k}</div>
                <div className="num text-[17px] font-semibold text-fg">{m.v}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-1.5 text-[11.5px] text-fg-3 leading-relaxed">
            <span className="flex items-start gap-1.5"><InfoTip text="Precision 1.000 means no false alarm on the test set." />Offline test-set results from the project documentation.</span>
            <span>{anyModelBreakdown ? 'The backend exposes individual LSTM and XGBoost outputs.' : 'The stream only carries the ensemble probability; individual LSTM and XGBoost outputs are not exposed.'}</span>
          </div>
        </ChartCard>
      </div>
    </>
  );
}
