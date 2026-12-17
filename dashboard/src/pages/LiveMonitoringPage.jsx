import { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import { useStreamStatus } from '../hooks/useStreamStatus';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import ChartTooltip from '../components/ui/ChartTooltip';
import StatusBadge from '../components/ui/StatusBadge';
import DataTable from '../components/ui/DataTable';
import Legend from '../components/ui/Legend';
import Icon from '../components/icons/Icon';
import { gridProps, xTickProps, yProps } from '../components/ui/chartProps';
import { CELL_IDS, THRESHOLDS } from '../constants';
import { summarize, cellLoad, cellThroughput, cellLatency, cellSinr, uesOn, levelHigh, handoverEvents, deriveAlerts } from '../lib/metrics';
import { levelColor } from '../components/ui/status';
import { fmt, fmtInt, pct, clock, relTime } from '../lib/format';

const WINDOW = 60;

export default function LiveMonitoringPage() {
  return <DataGate><LiveContent /></DataGate>;
}

function LiveContent() {
  const t = useChartTheme();
  const { ticks: liveTicks, state } = useTicks(WINDOW);
  const stream = useStreamStatus();
  const [frozen, setFrozen] = useState(null); // snapshot of ticks while the view is frozen

  const ticks = frozen ?? liveTicks;
  const current = ticks[ticks.length - 1];

  const rows = useMemo(() => ticks.map((tk) => {
    const s = summarize(tk);
    const r = { tick: tk.tick, tp: s.totalThroughput, lat: s.avgLatency, sinr: s.avgSinr, ues: s.connectedUes, ho: s.handovers, pl: s.packetLoss };
    CELL_IDS.forEach((i) => { r[`l${i}`] = cellLoad(tk, i); });
    return r;
  }), [ticks]);
  const hasPL = rows.some((r) => r.pl !== null);

  const events = useMemo(() => {
    const ho = handoverEvents(ticks, 40).map((h) => ({
      key: `h-${h.tick}-${h.ue}`, tick: h.tick, level: 'info', type: 'Handover',
      text: `UE ${h.ue} ${h.from !== null ? `gNB-${h.from} → ` : '→ '}gNB-${h.to}`, extra: `SINR ${fmt(h.sinr)} dB`,
    }));
    const al = deriveAlerts(ticks, 40).map((a) => ({ key: a.id, tick: a.tick, level: a.level, type: a.kind === 'anomaly' ? 'Anomaly' : a.kind === 'load' ? 'Overload' : 'Congestion', text: a.title, extra: a.detail }));
    return [...ho, ...al].sort((a, b) => b.tick - a.tick).slice(0, 40);
  }, [ticks]);

  const cellTable = CELL_IDS.map((i) => ({
    i, load: cellLoad(current, i), tp: cellThroughput(current, i), lat: cellLatency(current, i), sinr: cellSinr(current, i), ues: uesOn(current, i).length,
  }));

  const chartH = 150;

  return (
    <>
      <PageHeader
        title="Live Monitoring"
        description="Real-time KPIs streamed over the WebSocket, one point per simulation tick. Nothing is extrapolated: when the stream stops, the charts stop."
        meta={<>
          <span className="flex items-center gap-1.5"><span className="status-dot" style={{ background: stream.color }} />{stream.label} · {stream.detail}</span>
          <span className="num">Last tick {clock(stream.lastUpdateAt)} ({stream.ago})</span>
          <span className="num">{fmtInt(state.messagesReceived)} messages received</span>
          {state.connectedAt && <span className="num">Connected {relTime(state.connectedAt, stream.now)}</span>}
        </>}
        actions={
          <button type="button" className={`btn ${frozen ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFrozen(frozen ? null : liveTicks)}
            title={frozen ? 'Resume following the live stream' : 'Freeze the charts to inspect them (data keeps arriving in the background)'}>
            <Icon name={frozen ? 'play' : 'pause'} size={14} />{frozen ? `Resume (frozen at tick ${current?.tick})` : 'Freeze view'}
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
        <ChartCard title="Throughput" subtitle="Network total · Mbps" actions={<Now v={fmt(rows.at(-1)?.tp)} u="Mbps" />}>
          <ResponsiveContainer width="100%" height={chartH}>
            <AreaChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} />
              <Tooltip content={<ChartTooltip format={(v) => `${fmt(v)} Mbps`} />} />
              <Area type="monotone" dataKey="tp" name="Throughput" stroke={t.primary} fill={t.primary} fillOpacity={0.15} strokeWidth={1.75} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Latency" subtitle="Network mean · ms" actions={<Now v={fmt(rows.at(-1)?.lat)} u="ms" level={levelHigh(rows.at(-1)?.lat, THRESHOLDS.latency)} />}>
          <ResponsiveContainer width="100%" height={chartH}>
            <LineChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} domain={[0, 110]} />
              <Tooltip content={<ChartTooltip format={(v) => `${fmt(v)} ms`} />} />
              <ReferenceLine y={50} stroke={t.warning} strokeDasharray="4 4" /><ReferenceLine y={80} stroke={t.critical} strokeDasharray="4 4" />
              <Line type="monotone" dataKey="lat" name="Latency" stroke={t.purple} strokeWidth={1.75} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Cell Utilization" subtitle="PRB load per cell · %" actions={<Legend items={CELL_IDS.map((i) => ({ label: `C${i}`, color: t.cells[i], shape: 'line' }))} />}>
          <ResponsiveContainer width="100%" height={chartH}>
            <LineChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} domain={[0, 1]} tickFormatter={(v) => `${v * 100}`} />
              <Tooltip content={<ChartTooltip format={(v) => `${pct(v)}%`} />} />
              <ReferenceLine y={0.7} stroke={t.warning} strokeDasharray="4 4" /><ReferenceLine y={0.9} stroke={t.critical} strokeDasharray="4 4" />
              {CELL_IDS.map((i) => <Line key={i} type="monotone" dataKey={`l${i}`} name={`Cell ${i}`} stroke={t.cells[i]} strokeWidth={1.5} dot={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Average SINR" subtitle="Mean over all UEs · dB" actions={<Now v={fmt(rows.at(-1)?.sinr)} u="dB" />}>
          <ResponsiveContainer width="100%" height={chartH}>
            <LineChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} />
              <Tooltip content={<ChartTooltip format={(v) => `${fmt(v)} dB`} />} />
              <Line type="monotone" dataKey="sinr" name="Avg SINR" stroke={t.cyan} strokeWidth={1.75} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Connected UEs" subtitle="kpis.active_ues" actions={<Now v={fmtInt(rows.at(-1)?.ues)} u="/ 20" />}>
          <ResponsiveContainer width="100%" height={chartH}>
            <LineChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} domain={[0, 20]} allowDecimals={false} />
              <Tooltip content={<ChartTooltip format={(v) => `${v} UEs`} />} />
              <Line type="stepAfter" dataKey="ues" name="Connected" stroke={t.success} strokeWidth={1.75} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Handover Events" subtitle="Handovers per tick" actions={<Now v={fmtInt(rows.at(-1)?.ho)} u="this tick" />}>
          <ResponsiveContainer width="100%" height={chartH}>
            <BarChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} allowDecimals={false} />
              <Tooltip content={<ChartTooltip format={(v) => `${v}`} />} cursor={{ fill: t.elevated }} />
              <Bar dataKey="ho" name="Handovers" fill={t.primary} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        {hasPL && (
          <ChartCard title="Packet Loss" subtitle="Reported by the backend · %" actions={<Now v={fmt(rows.at(-1)?.pl, 2)} u="%" />}>
            <ResponsiveContainer width="100%" height={chartH}>
              <LineChart data={rows} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} />
                <Tooltip content={<ChartTooltip format={(v) => `${fmt(v, 2)}%`} />} />
                <Line type="monotone" dataKey="pl" name="Packet loss" stroke={t.critical} strokeWidth={1.75} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
      {!hasPL && (
        <p className="text-[12px] text-fg-3 -mt-1 flex items-center gap-1.5"><Icon name="info" size={13} />Packet loss is not part of the current tick payload, so no packet-loss chart is shown.</p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">
        <ChartCard className="xl:col-span-3" title="Event Stream" subtitle={`Handovers and threshold crossings detected in the last ${ticks.length} ticks`} bodyClassName="px-0 pb-0">
          <DataTable
            maxHeight={340}
            rowKey={(r) => r.key}
            columns={[
              { key: 'tick', header: 'Tick', mono: true, width: 70, render: (r) => `#${r.tick}` },
              { key: 'type', header: 'Type', width: 110, render: (r) => <StatusBadge level={r.level} label={r.type} /> },
              { key: 'text', header: 'Event', render: (r) => <span className="text-fg">{r.text}</span> },
              { key: 'extra', header: 'Detail', mono: true },
            ]}
            rows={events}
            empty={<p className="px-4 py-8 text-center text-[12px] text-fg-3">No event in the current window.</p>}
          />
        </ChartCard>
        <ChartCard className="xl:col-span-2" title="Current Tick" subtitle={`Per-cell snapshot · tick ${current?.tick}`} bodyClassName="px-0 pb-0">
          <DataTable
            rowKey={(r) => r.i}
            columns={[
              { key: 'i', header: 'Cell', render: (r) => <span className="flex items-center gap-2 text-fg font-medium"><span className="w-2 h-2 rounded-sm" style={{ background: t.cells[r.i] }} />gNB-{r.i}</span> },
              { key: 'load', header: 'Load', align: 'right', mono: true, render: (r) => <span style={{ color: levelColor(levelHigh(r.load, THRESHOLDS.load)) }}>{pct(r.load, 0)}%</span> },
              { key: 'tp', header: 'Mbps', align: 'right', mono: true, render: (r) => fmt(r.tp) },
              { key: 'lat', header: 'ms', align: 'right', mono: true, render: (r) => fmt(r.lat) },
              { key: 'sinr', header: 'SINR', align: 'right', mono: true, render: (r) => fmt(r.sinr) },
              { key: 'ues', header: 'UEs', align: 'right', mono: true },
            ]}
            rows={cellTable}
          />
        </ChartCard>
      </div>
    </>
  );
}

function Now({ v, u, level }) {
  return (
    <span className="flex items-baseline gap-1">
      {level && level !== 'healthy' && <span className="status-dot mr-1" style={{ background: levelColor(level) }} />}
      <span className="num text-[15px] font-semibold text-fg">{v}</span>
      <span className="text-[11px] text-fg-3">{u}</span>
    </span>
  );
}
