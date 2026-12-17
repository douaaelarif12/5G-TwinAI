import { useMemo } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import { useStreamStatus } from '../hooks/useStreamStatus';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import MetricCard from '../components/ui/MetricCard';
import ChartCard from '../components/ui/ChartCard';
import StatusBadge from '../components/ui/StatusBadge';
import ProgressBar from '../components/ui/ProgressBar';
import NetworkHealthIndicator from '../components/ui/NetworkHealthIndicator';
import ChartTooltip from '../components/ui/ChartTooltip';
import Legend from '../components/ui/Legend';
import { gridProps, xTickProps, yProps } from '../components/ui/chartProps';
import { CELL_IDS, THRESHOLDS, ACTION_NAMES } from '../constants';
import {
  summarize, networkLevel, levelHigh, levelLow, cellLoad, cellThroughput, cellLatency,
  congestionProb, uesOn, cellSinr, ppoAction, mean,
} from '../lib/metrics';
import { fmt, fmtInt, pct } from '../lib/format';

const WINDOW = 120;

export default function OverviewPage({ onNavigate }) {
  return (
    <DataGate>
      <OverviewContent onNavigate={onNavigate} />
    </DataGate>
  );
}

function OverviewContent({ onNavigate }) {
  const t = useChartTheme();
  const { ticks, current } = useTicks(WINDOW);
  const stream = useStreamStatus();
  const s = summarize(current);
  const overall = networkLevel(s);

  const hist = useMemo(() => {
    const sums = ticks.map(summarize);
    return {
      tp: sums.map((x) => x.avgCellThroughput),
      lat: sums.map((x) => x.avgLatency),
      load: sums.map((x) => x.avgLoad),
      sinr: sums.map((x) => x.avgSinr),
      ho: sums.map((x) => x.handovers),
      ues: sums.map((x) => x.connectedUes),
      pl: sums.map((x) => x.packetLoss),
      hoLast60: sums.slice(-60).reduce((a, x) => a + (x.handovers ?? 0), 0),
    };
  }, [ticks]);

  const cellRows = useMemo(() => ticks.map((tk) => {
    const row = { tick: tk.tick };
    CELL_IDS.forEach((i) => {
      row[`tp${i}`] = cellThroughput(tk, i);
      row[`lat${i}`] = cellLatency(tk, i);
      row[`p${i}`] = congestionProb(tk, i);
    });
    return row;
  }), [ticks]);

  const profileData = useMemo(() => {
    const counts = {};
    (current?.ues ?? []).forEach((u) => { const k = u.traffic_profile ?? 'Unknown'; counts[k] = (counts[k] ?? 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [current]);
  const perCellUes = CELL_IDS.map((i) => ({ name: `Cell ${i}`, ues: uesOn(current, i).length, i }));

  return (
    <>
      <PageHeader
        title="Network Overview"
        description="System-wide health of the simulated 5G network: three gNodeBs serving twenty mobile UEs, updated every simulation tick (1 s) over the live WebSocket stream."
        meta={<>
          <StatusBadge level={overall} label={`Network ${overall === 'unknown' ? 'state unknown' : overall}`} />
          <span className="num">Tick {s.tick}</span>
          <span>Last update {stream.ago}</span>
          <span>SimPy · 3.5 GHz n78 · 1 km × 1 km</span>
        </>}
        actions={<button type="button" className="btn btn-secondary" onClick={() => onNavigate('topology')}>Open topology</button>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Active gNodeBs" value={`${s.activeGnbs}`} unit={`/ ${s.totalGnbs}`}
          level={s.activeGnbs === s.totalGnbs ? 'healthy' : 'critical'}
          info="Number of cells reported in the current tick out of the 3 deployed gNodeBs." sub="3.5 GHz · 100 PRBs each" />
        <MetricCard label="Connected UEs" value={fmtInt(s.connectedUes)} unit={`/ ${s.totalUes}`}
          level={s.connectedUes === s.totalUes ? 'healthy' : 'warning'}
          info="Active UEs reported by the KPI calculator (kpis.active_ues)." spark={hist.ues} sparkColor="var(--cyan)" />
        <MetricCard label="Avg Cell Throughput" value={fmt(s.avgCellThroughput)} unit="Mbps" level="healthy"
          info="Mean of the per-cell throughput (Shannon capacity summed over served UEs)."
          sub={`Network total ${fmt(s.totalThroughput)} Mbps`} spark={hist.tp} />
        <MetricCard label="Average Latency" value={fmt(s.avgLatency)} unit="ms" level={levelHigh(s.avgLatency, THRESHOLDS.latency)}
          info="Mean latency reported by the backend (modelled as 15 + 85 × cell load). Warning ≥ 50 ms, critical ≥ 80 ms." spark={hist.lat} sparkColor="var(--purple)" />
        <MetricCard label="Average Cell Load" value={pct(s.avgLoad)} unit="%" level={levelHigh(s.maxLoad, THRESHOLDS.load)}
          info="Mean PRB utilisation over the 3 cells. Status follows the busiest cell (warning ≥ 70%, critical ≥ 90%)."
          sub={`Peak ${pct(s.maxLoad, 0)}%`} spark={hist.load} sparkDomain={[0, 1]} sparkColor="var(--warning)" />
        <MetricCard label="Average SINR" value={fmt(s.avgSinr)} unit="dB" level={levelLow(s.avgSinr, THRESHOLDS.sinr)}
          info="Mean SINR over all UEs, computed from per-UE sinr_db values. Below 10 dB = degraded, below 0 dB = poor." spark={hist.sinr} sparkColor="var(--cyan)" />
        <MetricCard label="Handover Rate" value={fmtInt(s.handovers)} unit="/ tick" level={levelHigh(s.handovers, THRESHOLDS.handovers)}
          info="Handovers executed during the current tick (kpis.handover_count). Hysteresis: neighbour SINR > 3 dB better."
          sub={`${fmtInt(hist.hoLast60)} in the last 60 s`} spark={hist.ho} sparkColor="var(--primary)" />
        {s.packetLoss !== null ? (
          <MetricCard label="Packet Loss" value={fmt(s.packetLoss, 2)} unit="%" level={levelHigh(s.packetLoss, { warning: 1, critical: 3 })}
            info={`Reported by the backend field kpis.${s.packetLossKey}.`} spark={hist.pl} sparkColor="var(--critical)" />
        ) : (
          <MetricCard label="Packet Loss" unavailable="Not reported by the simulation backend (no packet-loss field in the tick KPIs)."
            info="This card activates automatically if the backend adds kpis.packet_loss." />
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <ChartCard title="Network Health" info="Overall state = worst of: peak cell load, highest congestion probability (+30 s) and the anomaly detector severity.">
          <NetworkHealthIndicator
            overall={overall}
            items={[
              { label: 'Peak cell load', hint: 'Warning 70% · critical 90%', value: `${pct(s.maxLoad, 0)}%`, level: s.loadLevel },
              { label: 'Congestion forecast', hint: 'Max ensemble probability at +30 s', value: `${pct(s.maxCongestion, 0)}%`, level: s.congestionLevel },
              { label: 'Anomaly detector', hint: 'IsolationForest score', value: fmt(s.anomalyScore, 2), level: s.anomalyLevel },
            ]}
          />
        </ChartCard>

        <ChartCard className="xl:col-span-2" title="Cell Utilization" subtitle="PRB load, served UEs and live KPIs per gNodeB"
          actions={<button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('analytics')}>Analyze</button>}>
          <div className="flex flex-col divide-y divide-[var(--border)]">
            {CELL_IDS.map((i) => {
              const load = cellLoad(current, i);
              const lvl = levelHigh(load, THRESHOLDS.load);
              const action = ppoAction(current, i);
              return (
                <div key={i} className="py-3 first:pt-1 last:pb-0 grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-12 sm:col-span-3 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.cells[i] }} />
                    <span className="text-[13px] font-semibold text-fg">gNB-{i}</span>
                    <StatusBadge level={lvl} />
                  </div>
                  <div className="col-span-12 sm:col-span-4 flex items-center gap-3">
                    <ProgressBar value={load} level={lvl} markers={[{ at: 0.7, color: 'var(--warning)' }, { at: 0.9, color: 'var(--critical)' }]} />
                    <span className="num text-[13px] font-semibold text-fg w-12 text-right">{pct(load, 0)}%</span>
                  </div>
                  <div className="col-span-12 sm:col-span-5 grid grid-cols-4 gap-2 text-[11.5px]">
                    <Stat label="UEs" value={uesOn(current, i).length} />
                    <Stat label="Mbps" value={fmt(cellThroughput(current, i))} />
                    <Stat label="ms" value={fmt(cellLatency(current, i))} />
                    <Stat label="SINR dB" value={fmt(cellSinr(current, i))} />
                  </div>
                  <div className="col-span-12 text-[11px] text-fg-3 -mt-1 num">
                    Congestion risk +30 s: <span className="text-fg-2">{pct(congestionProb(current, i), 0)}%</span>
                    <span className="mx-2">·</span>PPO action: <span className="text-fg-2">{ACTION_NAMES[action] ?? '—'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <ChartCard title="Throughput Evolution" subtitle={`Per-cell throughput, stacked · last ${ticks.length} ticks`}
          actions={<Legend items={CELL_IDS.map((i) => ({ label: `Cell ${i}`, color: t.cells[i] }))} />}>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={cellRows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis {...xTickProps(t)} />
              <YAxis {...yProps(t)} unit="" />
              <Tooltip content={<ChartTooltip format={(v) => `${fmt(v)} Mbps`} />} />
              {CELL_IDS.map((i) => (
                <Area key={i} type="monotone" dataKey={`tp${i}`} name={`Cell ${i}`} stackId="tp" stroke={t.cells[i]} fill={t.cells[i]} fillOpacity={0.18} strokeWidth={1.5} isAnimationActive={false} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Latency Evolution" subtitle="Per-cell latency (ms) with warning and critical thresholds"
          actions={<Legend items={[...CELL_IDS.map((i) => ({ label: `Cell ${i}`, color: t.cells[i], shape: 'line' })), { label: 'Thresholds', color: t.warning, shape: 'line', dashed: true }]} />}>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={cellRows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis {...xTickProps(t)} />
              <YAxis {...yProps(t)} domain={[0, 110]} />
              <Tooltip content={<ChartTooltip format={(v) => `${fmt(v)} ms`} />} />
              <ReferenceLine y={THRESHOLDS.latency.warning} stroke={t.warning} strokeDasharray="4 4" />
              <ReferenceLine y={THRESHOLDS.latency.critical} stroke={t.critical} strokeDasharray="4 4" />
              {CELL_IDS.map((i) => (
                <Line key={i} type="monotone" dataKey={`lat${i}`} name={`Cell ${i}`} stroke={t.cells[i]} strokeWidth={1.75} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <ChartCard title="Traffic Distribution" subtitle="Connected UEs by 5QI traffic profile and by serving cell">
          <div className="grid grid-cols-2 gap-3 items-center">
            <div className="relative">
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={profileData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {profileData.map((d) => <Cell key={d.name} fill={t.profiles[d.name] ?? t.fgMuted} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip labelFormatter={() => 'Traffic profile'} format={(v) => `${v} UEs`} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="num text-[20px] font-semibold text-fg">{current?.ues?.length ?? 0}</span>
                <span className="text-[11px] text-fg-3">UEs</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {profileData.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-2 text-fg-2"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.profiles[d.name] ?? t.fgMuted }} />{d.name}</span>
                  <span className="num text-fg font-medium">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-line">
            <ResponsiveContainer width="100%" height={92}>
              <BarChart data={perCellUes} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <XAxis type="number" hide domain={[0, 'dataMax']} />
                <YAxis type="category" dataKey="name" tick={t.axis} tickLine={false} axisLine={false} width={50} />
                <Tooltip content={<ChartTooltip labelFormatter={(l) => l} format={(v) => `${v} UEs`} />} cursor={false} />
                <Bar dataKey="ues" name="Served UEs" radius={[0, 3, 3, 0]} barSize={12} isAnimationActive={false}
                  label={{ position: 'right', fill: t.fgSecondary, fontSize: 11 }}>
                  {perCellUes.map((d) => <Cell key={d.i} fill={t.cells[d.i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard className="xl:col-span-2" title="Congestion Monitoring" subtitle="Ensemble congestion probability per cell, forecast 30 s ahead"
          info="Probability that the cell will be congested in 30 ticks (0.6 × LSTM + 0.4 × XGBoost). Warning ≥ 40%, critical ≥ 70%."
          actions={<button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('predictions')}>Details</button>}>
          <div className="grid grid-cols-3 gap-3 mb-3">
            {CELL_IDS.map((i) => {
              const p = congestionProb(current, i);
              const lvl = levelHigh(p, THRESHOLDS.congestion);
              return (
                <div key={i} className="rounded-md border border-line px-3 py-2" style={{ background: 'var(--surface)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-fg-2">Cell {i}</span>
                    <span className="status-dot" style={{ background: `var(--${lvl === 'critical' ? 'critical' : lvl === 'warning' ? 'warning' : 'success'})` }} />
                  </div>
                  <div className="num text-[18px] font-semibold text-fg mt-0.5">{pct(p, 0)}<span className="text-[12px] text-fg-3 ml-0.5">%</span></div>
                </div>
              );
            })}
          </div>
          <ResponsiveContainer width="100%" height={170}>
            <LineChart data={cellRows} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis {...xTickProps(t)} />
              <YAxis {...yProps(t)} domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
              <Tooltip content={<ChartTooltip format={(v) => `${(v * 100).toFixed(1)}%`} />} />
              <ReferenceLine y={THRESHOLDS.congestion.warning} stroke={t.warning} strokeDasharray="4 4" />
              <ReferenceLine y={THRESHOLDS.congestion.critical} stroke={t.critical} strokeDasharray="4 4" />
              {CELL_IDS.map((i) => (
                <Line key={i} type="monotone" dataKey={`p${i}`} name={`Cell ${i}`} stroke={t.cells[i]} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <div className="text-[11px] text-fg-3 mt-1 num">Mean probability across cells: {pct(mean(CELL_IDS.map((i) => congestionProb(current, i))))}%</div>
        </ChartCard>
      </div>
    </>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded border border-line px-2 py-1" style={{ background: 'var(--surface)' }}>
      <div className="num text-[12.5px] font-semibold text-fg leading-tight">{value}</div>
      <div className="text-[10.5px] text-fg-3 leading-tight">{label}</div>
    </div>
  );
}
