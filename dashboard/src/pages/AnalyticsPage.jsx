import { useMemo, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ReferenceLine, Brush, Cell,
} from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import ChartTooltip from '../components/ui/ChartTooltip';
import Segmented from '../components/ui/Segmented';
import DataTable from '../components/ui/DataTable';
import { gridProps, xTickProps, yProps, yLabel } from '../components/ui/chartProps';
import { CELL_IDS, THRESHOLDS } from '../constants';
import { cellLoad, cellThroughput, cellLatency, cellSinr, summarize, mean, min, max, percentile } from '../lib/metrics';
import { fmt, isNum } from '../lib/format';

const METRICS = {
  throughput: { label: 'Throughput', unit: 'Mbps', digits: 1, perCell: (tk, i) => cellThroughput(tk, i), info: 'Per-cell throughput reported by the KPI calculator.' },
  latency: { label: 'Latency', unit: 'ms', digits: 1, perCell: (tk, i) => cellLatency(tk, i), thr: THRESHOLDS.latency, info: 'Per-cell latency (15 + 85 × load). Warning 50 ms, critical 80 ms.' },
  load: { label: 'Cell load', unit: '%', digits: 1, perCell: (tk, i) => { const l = cellLoad(tk, i); return isNum(l) ? l * 100 : null; }, thr: { warning: 70, critical: 90 }, domain: [0, 100], info: 'PRB utilisation per cell. Warning 70%, critical 90%.' },
  sinr: { label: 'SINR', unit: 'dB', digits: 1, perCell: (tk, i) => cellSinr(tk, i), thr: THRESHOLDS.sinr, low: true, info: 'Mean SINR of the UEs attached to each cell (derived from per-UE values).' },
  handovers: { label: 'Handover rate', unit: '/ tick', digits: 0, network: (tk) => summarize(tk).handovers, thr: THRESHOLDS.handovers, info: 'Network-wide handovers per tick (kpis.handover_count). Not broken down per cell by the backend.' },
  packetLoss: { label: 'Packet loss', unit: '%', digits: 2, network: (tk) => summarize(tk).packetLoss, info: 'Network packet loss, if reported by the backend.' },
};

export default function AnalyticsPage() {
  return <DataGate><AnalyticsContent /></DataGate>;
}

function AnalyticsContent() {
  const t = useChartTheme();
  const [metric, setMetric] = useState('throughput');
  const [windowSize, setWindowSize] = useState(120);
  const [cells, setCells] = useState([true, true, true]);
  const { ticks, all } = useTicks(windowSize);
  const m = METRICS[metric];
  const hasPL = useMemo(() => all.some((tk) => summarize(tk).packetLoss !== null), [all]);

  const rows = useMemo(() => ticks.map((tk) => {
    const r = { tick: tk.tick };
    if (m.perCell) CELL_IDS.forEach((i) => { r[`c${i}`] = m.perCell(tk, i); });
    else r.net = m.network(tk);
    return r;
  }), [ticks, m]);

  const keys = useMemo(() => (m.perCell
    ? CELL_IDS.filter((i) => cells[i]).map((i) => ({ key: `c${i}`, name: `Cell ${i}`, color: t.cells[i], i }))
    : [{ key: 'net', name: 'Network', color: t.primary }]), [m, cells, t]);

  const stats = keys.map((k) => {
    const v = rows.map((r) => r[k.key]);
    const above = m.thr ? v.filter((x) => isNum(x) && (m.low ? x <= m.thr.warning : x >= m.thr.warning)).length / (v.filter(isNum).length || 1) : null;
    return { ...k, cur: v.at(-1), min: min(v), avg: mean(v), p95: percentile(v, 95), max: max(v), above };
  });

  const hist = useMemo(() => {
    const vals = rows.flatMap((r) => keys.map((k) => r[k.key])).filter(isNum);
    if (!vals.length) return [];
    const lo = m.domain ? m.domain[0] : Math.min(...vals);
    const hi = m.domain ? m.domain[1] : Math.max(...vals);
    const n = 12; const w = (hi - lo) / n || 1;
    const bins = Array.from({ length: n }, (_, b) => ({ bin: lo + b * w, label: `${fmt(lo + b * w, m.digits)}–${fmt(lo + (b + 1) * w, m.digits)}`, count: 0 }));
    vals.forEach((x) => { bins[Math.min(n - 1, Math.max(0, Math.floor((x - lo) / w)))].count += 1; });
    return bins;
  }, [rows, keys, m]);

  const scatter = useMemo(() => CELL_IDS.map((i) => ({
    i, points: ticks.map((tk) => ({ x: (cellLoad(tk, i) ?? 0) * 100, y: cellLatency(tk, i), tick: tk.tick })).filter((p) => isNum(p.y)),
  })), [ticks]);

  const winOpts = [60, 120, 300].map((w) => ({ value: w, label: w === 300 ? `All (${all.length})` : `${w} ticks`, disabled: w !== 60 && all.length < w / 2 }));
  const metricOpts = Object.entries(METRICS).map(([k, v]) => ({ value: k, label: v.label, disabled: k === 'packetLoss' && !hasPL, title: k === 'packetLoss' && !hasPL ? 'Not reported by the backend' : undefined }));

  return (
    <>
      <PageHeader
        title="Performance Analytics"
        description="Per-cell KPI analysis over the tick buffer (up to the last 300 ticks kept in memory). Drag the brush under the main chart to zoom into a time range."
        actions={<Segmented ariaLabel="Time window" value={windowSize} onChange={setWindowSize} options={winOpts} />}
      />

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
        <div className="overflow-x-auto max-w-full"><Segmented ariaLabel="Metric" value={metric} onChange={setMetric} options={metricOpts} /></div>
        {m.perCell ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] text-fg-3 mr-1">Cells</span>
            {CELL_IDS.map((i) => (
              <button key={i} type="button" aria-pressed={cells[i]} onClick={() => setCells((c) => (c.filter(Boolean).length === 1 && c[i] ? c : c.map((v, k) => (k === i ? !v : v))))}
                className={`btn btn-sm ${cells[i] ? 'btn-secondary' : 'btn-ghost'}`} style={{ opacity: cells[i] ? 1 : 0.6 }}>
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.cells[i] }} />Cell {i}
              </button>
            ))}
          </div>
        ) : <span className="text-[12px] text-fg-3">Network-level metric</span>}
      </div>

      <ChartCard title={`${m.label} over time`} subtitle={`${m.unit} · ${rows.length} ticks`} info={m.info}>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={rows} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid {...gridProps(t)} />
            <XAxis {...xTickProps(t)} />
            <YAxis {...yProps(t, { width: 52 })} domain={m.domain ?? ['auto', 'auto']} label={yLabel(t, m.unit)} />
            <Tooltip content={<ChartTooltip format={(v) => `${fmt(v, m.digits)} ${m.unit}`} />} />
            {m.thr && <ReferenceLine y={m.thr.warning} stroke={t.warning} strokeDasharray="4 4" label={{ value: 'warning', fill: t.warning, fontSize: 10, position: 'insideTopRight' }} />}
            {m.thr && <ReferenceLine y={m.thr.critical} stroke={t.critical} strokeDasharray="4 4" label={{ value: 'critical', fill: t.critical, fontSize: 10, position: 'insideTopRight' }} />}
            {keys.map((k) => (
              <Line key={k.key} type={metric === 'handovers' ? 'stepAfter' : 'monotone'} dataKey={k.key} name={k.name} stroke={k.color} strokeWidth={1.75} dot={false} isAnimationActive={false} />
            ))}
            <Brush dataKey="tick" height={22} travellerWidth={8} stroke={t.borderStrong} fill={t.surface} tickFormatter={(v) => `#${v}`} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Statistics" subtitle={`Selected window · ${m.label} (${m.unit})`} bodyClassName="px-0 pb-0">
        <DataTable
          rowKey={(r) => r.key}
          columns={[
            { key: 'name', header: 'Series', render: (r) => <span className="flex items-center gap-2 text-fg font-medium"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: r.color }} />{r.name}</span> },
            { key: 'cur', header: 'Current', align: 'right', mono: true, render: (r) => fmt(r.cur, m.digits) },
            { key: 'min', header: 'Min', align: 'right', mono: true, render: (r) => fmt(r.min, m.digits) },
            { key: 'avg', header: 'Mean', align: 'right', mono: true, render: (r) => fmt(r.avg, m.digits) },
            { key: 'p95', header: 'P95', align: 'right', mono: true, render: (r) => fmt(r.p95, m.digits) },
            { key: 'max', header: 'Max', align: 'right', mono: true, render: (r) => fmt(r.max, m.digits) },
            ...(m.thr ? [{ key: 'above', header: m.low ? 'Time ≤ warning' : 'Time ≥ warning', align: 'right', mono: true, render: (r) => `${fmt(r.above * 100, 0)}%` }] : []),
          ]}
          rows={stats}
        />
      </ChartCard>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <ChartCard title="Distribution" subtitle={`${m.label} values across selected series`}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={hist} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis dataKey="label" tick={{ ...t.axis, fontSize: 10 }} tickLine={false} axisLine={{ stroke: t.border }} interval={1} />
              <YAxis {...yProps(t)} allowDecimals={false} label={yLabel(t, 'samples')} />
              <Tooltip content={<ChartTooltip labelFormatter={(l) => `${l} ${m.unit}`} format={(v) => `${v} samples`} />} cursor={{ fill: t.elevated }} />
              <Bar dataKey="count" name="Samples" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                {hist.map((b) => {
                  const lvl = m.thr ? (m.low ? (b.bin <= m.thr.critical ? 'critical' : b.bin <= m.thr.warning ? 'warning' : 'ok') : (b.bin >= m.thr.critical ? 'critical' : b.bin >= m.thr.warning ? 'warning' : 'ok')) : 'ok';
                  return <Cell key={b.label} fill={lvl === 'critical' ? t.critical : lvl === 'warning' ? t.warning : t.primary} fillOpacity={0.85} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Load vs. Latency" subtitle="Each point is one cell at one tick" info="Shows how latency follows PRB load in the simulation model.">
          <ResponsiveContainer width="100%" height={230}>
            <ScatterChart margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid stroke={t.grid} />
              <XAxis type="number" dataKey="x" name="Load" unit="%" domain={[0, 100]} tick={t.axis} tickLine={false} axisLine={{ stroke: t.border }} />
              <YAxis type="number" dataKey="y" name="Latency" unit=" ms" {...yProps(t, { width: 56 })} />
              <ZAxis range={[18, 18]} />
              <Tooltip content={<ScatterTip />} cursor={{ strokeDasharray: '3 3', stroke: t.borderStrong }} />
              {scatter.filter((s) => cells[s.i]).map((s) => (
                <Scatter key={s.i} name={`Cell ${s.i}`} data={s.points} fill={t.cells[s.i]} fillOpacity={0.7} isAnimationActive={false} />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </>
  );
}

function ScatterTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-line-strong px-3 py-2 text-[12px] shadow-xl" style={{ background: 'var(--elevated)' }}>
      <div className="text-fg-3 text-[11px] mb-1 num">Tick {p.tick} · {payload[0].name ?? ''}</div>
      <div className="num text-fg">Load {fmt(p.x, 0)}% · {fmt(p.y)} ms</div>
    </div>
  );
}
