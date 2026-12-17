import { useMemo, useState } from 'react';
import { ResponsiveContainer, ComposedChart, Line, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceArea } from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import ChartTooltip from '../components/ui/ChartTooltip';
import StatusBadge from '../components/ui/StatusBadge';
import ProgressBar from '../components/ui/ProgressBar';
import DataTable from '../components/ui/DataTable';
import MetricCard from '../components/ui/MetricCard';
import EmptyState from '../components/ui/EmptyState';
import Legend from '../components/ui/Legend';
import { gridProps, xTickProps, yProps } from '../components/ui/chartProps';
import { CELL_IDS, THRESHOLDS } from '../constants';
import { summarize, cellLoad, levelHigh, max } from '../lib/metrics';
import { levelColor } from '../components/ui/status';
import { fmt, fmtInt, pct } from '../lib/format';

const sevLevel = (s) => (s === 'critical' ? 'critical' : s === 'warning' ? 'warning' : 'healthy');

export default function AnomalyPage() {
  return <DataGate><AnomalyContent /></DataGate>;
}

function AnomalyContent() {
  const t = useChartTheme();
  const { ticks, current } = useTicks(300);
  const [picked, setPicked] = useState(null);
  const a = current?.anomaly ?? null;
  const score = a?.anomaly_score ?? null;
  const level = a ? sevLevel(a.severity) : 'unknown';

  const rows = useMemo(() => ticks.map((tk) => ({
    tick: tk.tick,
    score: tk.anomaly?.anomaly_score ?? null,
    flag: tk.anomaly?.is_anomaly ? tk.anomaly.anomaly_score : null,
  })), [ticks]);

  const history = useMemo(() => ticks.filter((tk) => tk.anomaly?.is_anomaly).map((tk) => {
    const s = summarize(tk);
    const loads = CELL_IDS.map((i) => cellLoad(tk, i));
    const peak = loads.indexOf(max(loads));
    return {
      tick: tk.tick, severity: tk.anomaly.severity, score: tk.anomaly.anomaly_score, peakCell: peak, peakLoad: loads[peak],
      stressed: CELL_IDS.filter((i) => (loads[i] ?? 0) >= THRESHOLDS.load.warning),
      latency: s.avgLatency, tp: s.totalThroughput, ho: s.handovers, loads,
    };
  }).reverse(), [ticks]);

  const critical = history.filter((h) => h.severity === 'critical').length;
  const lastAnomaly = history[0];
  const sel = picked !== null ? history.find((h) => h.tick === picked) ?? history[0] : history[0];

  return (
    <>
      <PageHeader
        title="Anomaly Detection"
        description="An IsolationForest model, trained without labels on normal network behaviour, scores every tick. High scores flag behaviour that does not look like anything seen in training, such as faults or unusual traffic spikes."
        meta={<><span>Normal &lt; 0.55 · warning 0.55–0.75 · critical &gt; 0.75</span><span>100 estimators · contamination 0.05</span></>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
        <div className="card p-4 flex items-center gap-4 lg:col-span-1" style={{ borderColor: level === 'healthy' ? undefined : levelColor(level) }}>
          <Gauge value={score} color={levelColor(level)} t={t} />
          <div className="min-w-0">
            <div className="text-[11.5px] text-fg-3">Current status · tick {current?.tick}</div>
            <div className="text-[20px] font-semibold capitalize mt-0.5" style={{ color: levelColor(level) }}>{a?.severity ?? 'No data'}</div>
            <div className="text-[12px] text-fg-2 mt-1">{a?.is_anomaly ? 'Flagged as anomalous' : 'Within normal behaviour'}</div>
          </div>
        </div>
        <MetricCard label="Flagged ticks" value={fmtInt(history.length)} unit={`/ ${ticks.length}`} level={history.length ? 'warning' : 'healthy'} info="Ticks with is_anomaly = true in the current buffer." sub={`${pct(history.length / (ticks.length || 1), 1)}% of the window`} />
        <MetricCard label="Critical detections" value={fmtInt(critical)} level={critical ? 'critical' : 'healthy'} info="Flagged ticks with severity = critical (score > 0.75)." sub={`Peak score ${fmt(max(rows.map((r) => r.score)), 3)}`} />
        <MetricCard label="Last detection" value={lastAnomaly ? `#${lastAnomaly.tick}` : '—'} level={lastAnomaly ? sevLevel(lastAnomaly.severity) : 'healthy'} info="Most recent flagged tick in the buffer."
          sub={lastAnomaly ? `${(current?.tick ?? 0) - lastAnomaly.tick} ticks ago · score ${fmt(lastAnomaly.score, 3)}` : 'No anomaly in the buffer'} />
      </div>

      <ChartCard title="Anomaly score timeline" subtitle={`Last ${ticks.length} ticks · flagged ticks are marked`}
        actions={<Legend items={[{ label: 'Score', color: t.purple, shape: 'line' }, { label: 'Flagged', color: t.critical, shape: 'ring' }, { label: 'Warning zone', color: t.warning }, { label: 'Critical zone', color: t.critical }]} />}>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid {...gridProps(t)} />
            <ReferenceArea y1={THRESHOLDS.anomaly.warning} y2={THRESHOLDS.anomaly.critical} fill={t.warning} fillOpacity={0.07} />
            <ReferenceArea y1={THRESHOLDS.anomaly.critical} y2={1} fill={t.critical} fillOpacity={0.08} />
            <XAxis {...xTickProps(t)} />
            <YAxis {...yProps(t)} domain={[0, 1]} />
            <Tooltip content={<ChartTooltip format={(v) => v.toFixed(3)} />} />
            <Line type="monotone" dataKey="score" name="Score" stroke={t.purple} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Scatter dataKey="flag" name="Flagged" fill={t.critical} shape={(p) => (p.payload.flag === null ? null : <circle cx={p.cx} cy={p.cy} r={3} fill={t.critical} stroke={t.card} strokeWidth={1} />)} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <ChartCard className="xl:col-span-2" title="Detection history" subtitle="Flagged ticks, newest first · click a row to see the network state" bodyClassName="px-0 pb-0">
          <DataTable
            maxHeight={360}
            rowKey={(r) => r.tick}
            activeKey={sel?.tick}
            onRowClick={(r) => setPicked(r.tick)}
            columns={[
              { key: 'tick', header: 'Tick', mono: true, render: (r) => `#${r.tick}` },
              { key: 'severity', header: 'Severity', render: (r) => <StatusBadge level={sevLevel(r.severity)} label={r.severity} /> },
              { key: 'score', header: 'Score', align: 'right', mono: true, render: (r) => fmt(r.score, 3) },
              { key: 'peak', header: 'Busiest cell', render: (r) => <span className="num">gNB-{r.peakCell} · {pct(r.peakLoad, 0)}%</span> },
              { key: 'latency', header: 'Latency', align: 'right', mono: true, render: (r) => `${fmt(r.latency)} ms` },
              { key: 'tp', header: 'Throughput', align: 'right', mono: true, render: (r) => `${fmt(r.tp)} Mbps` },
              { key: 'ho', header: 'HO', align: 'right', mono: true },
            ]}
            rows={history}
            empty={<EmptyState compact icon="check" title="No anomaly detected" description={`None of the last ${ticks.length} ticks was flagged by the detector.`} />}
          />
        </ChartCard>

        <ChartCard title={sel ? `Network state at tick #${sel.tick}` : 'Network state at detection'} subtitle="Cell load when the anomaly was flagged">
          {sel ? (
            <div className="flex flex-col gap-3">
              {CELL_IDS.map((i) => {
                const lvl = levelHigh(sel.loads[i], THRESHOLDS.load);
                return (
                  <div key={i}>
                    <div className="flex justify-between text-[12px] mb-1">
                      <span className="flex items-center gap-2 text-fg-2"><span className="w-2 h-2 rounded-sm" style={{ background: t.cells[i] }} />gNB-{i}</span>
                      <span className="num text-fg font-medium">{pct(sel.loads[i], 0)}%</span>
                    </div>
                    <ProgressBar value={sel.loads[i]} level={lvl} markers={[{ at: 0.7, color: 'var(--warning)' }, { at: 0.9, color: 'var(--critical)' }]} />
                  </div>
                );
              })}
              <div className="text-[12px] text-fg-2 border-t border-line pt-3">
                Cells at or above the 70% load warning:{' '}
                <span className="text-fg font-medium">{sel.stressed.length ? sel.stressed.map((i) => `gNB-${i}`).join(', ') : 'none'}</span>
              </div>
              <p className="text-[11.5px] text-fg-3 leading-relaxed">The detector scores the network as a whole. It does not say which cell caused the anomaly; the loads above are context only.</p>
            </div>
          ) : (
            <EmptyState compact icon="check" title="Nothing to inspect" description="Select a detection when one occurs." />
          )}
        </ChartCard>
      </div>
    </>
  );
}

function Gauge({ value, color, t }) {
  const v = Math.max(0, Math.min(1, value ?? 0));
  const r = 34; const C = Math.PI * r;
  return (
    <svg width="96" height="60" viewBox="0 0 96 60" aria-label={`Anomaly score ${fmt(value, 3)}`} className="shrink-0">
      <path d={`M ${48 - r} 52 A ${r} ${r} 0 0 1 ${48 + r} 52`} fill="none" stroke={t.elevated} strokeWidth="8" strokeLinecap="round" />
      <path d={`M ${48 - r} 52 A ${r} ${r} 0 0 1 ${48 + r} 52`} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${v * C} ${C}`} style={{ transition: 'stroke-dasharray .4s ease' }} />
      <text x="48" y="48" textAnchor="middle" fontSize="16" fontWeight="600" fill={t.fg} fontFamily="Inter, sans-serif" className="num">{fmt(value, 2)}</text>
    </svg>
  );
}
