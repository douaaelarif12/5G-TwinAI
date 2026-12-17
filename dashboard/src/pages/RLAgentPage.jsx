import { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell, Legend as RLegend } from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import ChartTooltip from '../components/ui/ChartTooltip';
import StatusBadge from '../components/ui/StatusBadge';
import DataTable from '../components/ui/DataTable';
import MetricCard from '../components/ui/MetricCard';
import ProgressBar from '../components/ui/ProgressBar';
import Legend from '../components/ui/Legend';
import { gridProps, xTickProps, yProps, yLabel } from '../components/ui/chartProps';
import { ACTIONS, CELL_IDS, NUM_UES, THRESHOLDS } from '../constants';
import { cellLoad, congestionProb, ppoAction, uesOn, levelHigh, mean } from '../lib/metrics';
import { fmt, pct, isNum } from '../lib/format';

const BANDS = [
  { key: 'low', label: 'Load < 70%', test: (l) => l < THRESHOLDS.load.warning },
  { key: 'mid', label: '70–90%', test: (l) => l >= THRESHOLDS.load.warning && l < THRESHOLDS.load.critical },
  { key: 'high', label: '≥ 90%', test: (l) => l >= THRESHOLDS.load.critical },
];

export default function RLAgentPage() {
  return <DataGate><RLContent /></DataGate>;
}

function RLContent() {
  const t = useChartTheme();
  const { ticks, current } = useTicks(300);
  const actionColor = [t.fgMuted, t.primary, t.purple, t.critical];
  const hasActions = current?.ppo_actions && Object.keys(current.ppo_actions).length > 0;

  const stats = useMemo(() => {
    const counts = [0, 0, 0, 0];
    const last = [null, null, null, null];
    const bands = BANDS.map((b) => ({ band: b.label, a0: 0, a1: 0, a2: 0, a3: 0, total: 0 }));
    ticks.forEach((tk) => CELL_IDS.forEach((i) => {
      const a = ppoAction(tk, i);
      if (!isNum(a) || a < 0 || a > 3) return;
      counts[a] += 1; last[a] = tk.tick;
      const l = cellLoad(tk, i);
      if (!isNum(l)) return;
      const bi = BANDS.findIndex((b) => b.test(l));
      bands[bi][`a${a}`] += 1; bands[bi].total += 1;
    }));
    const bandsPct = bands.map((b) => ({ ...b, ...Object.fromEntries([0, 1, 2, 3].map((a) => [`a${a}`, b.total ? (b[`a${a}`] / b.total) * 100 : 0])) }));
    const total = counts.reduce((x, y) => x + y, 0) || 1;
    const rewards = ticks.map((tk) => tk.ab_comparison?.ppo_reward).filter(isNum);
    return { counts, total, last, bandsPct, bandsRaw: bands, rewards };
  }, [ticks]);

  const rewardRows = useMemo(() => {
    const out = [];
    let cum = 0;
    for (const tk of ticks) {
      const r = tk.ab_comparison?.ppo_reward;
      if (isNum(r)) cum += r;
      out.push({ tick: tk.tick, reward: isNum(r) ? r : null, cum: isNum(r) ? cum : null });
    }
    return out;
  }, [ticks]);

  const strip = ticks.slice(-90);
  const curReward = current?.ab_comparison?.ppo_reward;
  const interventions = stats.counts.slice(1).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title="Reinforcement Learning"
        description="A Proximal Policy Optimization (PPO) agent observes cell load, congestion probability and UE distribution, then picks one of four actions for each cell at every tick. The agent learned this policy over 200,000 training steps."
        meta={<>
          <StatusBadge level={hasActions ? 'healthy' : 'unknown'} label={hasActions ? 'Agent active' : 'No action in stream'} />
          <span>Stable-Baselines3 · MlpPolicy 2×64 · lr 3e-4</span>
          <span>Observation 9-dim · Discrete(4)</span>
        </>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Current reward" value={fmt(curReward, 3)} level={isNum(curReward) ? (curReward >= 0 ? 'healthy' : curReward > -0.5 ? 'warning' : 'critical') : 'unknown'}
          info="PPO reward for this tick (ab_comparison.ppo_reward): +0.2 per cell below 70% load, −0.5 in warning, −1.0 when critical, plus a balance bonus." />
        <MetricCard label="Mean reward" value={fmt(mean(stats.rewards), 3)} level="info" sub={`Over ${stats.rewards.length} ticks`} info="Average PPO reward over the buffer." />
        <MetricCard label="Interventions" value={pct(interventions / stats.total, 1)} unit="%" level="info" sub={`${interventions} of ${stats.total} cell decisions`} info="Share of cell decisions that were not NoOp." />
        <MetricCard label="Observation window" value={`${ticks.length}`} unit="ticks" level="info" sub={ticks.length ? `#${ticks[0].tick} → #${ticks.at(-1).tick}` : ''}
          info="Episode boundaries and training statistics are not exposed by the stream; figures cover the ticks held in the dashboard buffer." />
      </div>

      <ChartCard title="Current decision" subtitle={`Network state observed by the agent and action selected per cell · tick ${current?.tick}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {CELL_IDS.map((i) => {
            const a = ppoAction(current, i);
            const act = ACTIONS[a] ?? null;
            const load = cellLoad(current, i);
            const prob = congestionProb(current, i);
            const ratio = uesOn(current, i).length / NUM_UES;
            return (
              <div key={i} className="rounded-md border border-line p-3.5 flex flex-col gap-3" style={{ background: 'var(--surface)' }}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-fg"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.cells[i] }} />Cell {i}</span>
                  <span className="badge" style={{ color: actionColor[a] ?? t.fgMuted, background: `color-mix(in srgb, ${actionColor[a] ?? t.fgMuted} 14%, transparent)` }}>{act?.name ?? '—'}</span>
                </div>
                <div className="flex flex-col gap-2 text-[11.5px]">
                  <ObsRow label="Cell load" value={load} level={levelHigh(load, THRESHOLDS.load)} />
                  <ObsRow label="Congestion prob." value={prob} level={levelHigh(prob, THRESHOLDS.congestion)} />
                  <ObsRow label="UE share" value={ratio} level="info" hint="derived" />
                </div>
                <p className="text-[11.5px] text-fg-3 leading-snug border-t border-line pt-2">{act?.desc ?? 'No action reported for this cell.'}</p>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-fg-3 mt-3">UE share is computed from the UE list (served UEs / 20). It may differ slightly from the normalisation used internally by the agent.</p>
      </ChartCard>

      <ChartCard title="Decision timeline" subtitle={`Action chosen per cell over the last ${strip.length} ticks`}
        actions={<Legend items={ACTIONS.map((a) => ({ label: a.name, color: actionColor[a.id] }))} />}>
        <div className="flex flex-col gap-1.5">
          {CELL_IDS.map((i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[11.5px] text-fg-2 w-12 shrink-0">Cell {i}</span>
              <div className="flex-1 flex gap-px h-6 rounded overflow-hidden" style={{ background: 'var(--elevated)' }}>
                {strip.map((tk) => {
                  const a = ppoAction(tk, i);
                  return <div key={tk.tick} className="flex-1" style={{ background: isNum(a) ? actionColor[a] : 'transparent', opacity: a === 0 ? 0.35 : 0.9 }} title={`Tick ${tk.tick}: ${ACTIONS[a]?.name ?? '—'} · load ${pct(cellLoad(tk, i), 0)}%`} />;
                })}
              </div>
            </div>
          ))}
          <div className="flex justify-between text-[11px] text-fg-3 num pl-14"><span>#{strip[0]?.tick}</span><span>#{strip.at(-1)?.tick}</span></div>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <ChartCard title="Reward over time" subtitle="Per-tick PPO reward and cumulative reward over the buffer"
          actions={<Legend items={[{ label: 'Reward', color: t.purple, shape: 'line' }, { label: 'Cumulative', color: t.cyan, shape: 'line', dashed: true }]} />}>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={rewardRows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis {...xTickProps(t)} />
              <YAxis yAxisId="r" {...yProps(t)} domain={[-1, 1]} />
              <YAxis yAxisId="c" orientation="right" {...yProps(t)} />
              <Tooltip content={<ChartTooltip format={(v) => fmt(v, 3)} />} />
              <ReferenceLine yAxisId="r" y={0} stroke={t.borderStrong} />
              <Line yAxisId="r" type="monotone" dataKey="reward" name="Reward" stroke={t.purple} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line yAxisId="c" type="monotone" dataKey="cum" name="Cumulative" stroke={t.cyan} strokeDasharray="5 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Action choice by load level" subtitle="Share of each action depending on the cell load at decision time"
          info="Built from the buffer: for every cell decision, the action is grouped by the cell load observed at the same tick.">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.bandsPct} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis dataKey="band" tick={t.axis} tickLine={false} axisLine={{ stroke: t.border }} />
              <YAxis {...yProps(t)} domain={[0, 100]} tickFormatter={(v) => `${v}%`} label={yLabel(t, 'share')} />
              <Tooltip cursor={{ fill: t.elevated }} content={<ChartTooltip labelFormatter={(l) => `${l} · ${stats.bandsRaw.find((b) => b.band === l)?.total ?? 0} decisions`} format={(v) => `${v.toFixed(1)}%`} hideZero />} />
              <RLegend wrapperStyle={{ fontSize: 11.5 }} iconSize={9} />
              {ACTIONS.map((a) => <Bar key={a.id} dataKey={`a${a.id}`} name={a.name} stackId="s" fill={actionColor[a.id]} fillOpacity={a.id === 0 ? 0.55 : 0.9} isAnimationActive={false} />)}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Available actions" subtitle={`Action space and usage over the last ${ticks.length} ticks (3 decisions per tick)`} bodyClassName="px-0 pb-0">
        <DataTable
          rowKey={(r) => r.id}
          columns={[
            { key: 'id', header: 'ID', mono: true, width: 50 },
            { key: 'name', header: 'Action', render: (r) => <span className="flex items-center gap-2 font-medium text-fg"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: actionColor[r.id] }} />{r.name}</span> },
            { key: 'desc', header: 'Effect' },
            { key: 'use', header: 'Usage', width: 180, render: (r) => (
              <div className="flex items-center gap-2"><ProgressBar value={stats.counts[r.id] / stats.total} color={actionColor[r.id]} height={5} /><span className="num text-[12px] w-12 text-right">{pct(stats.counts[r.id] / stats.total, 1)}%</span></div>
            ) },
            { key: 'last', header: 'Last used', align: 'right', mono: true, render: (r) => (stats.last[r.id] ? `#${stats.last[r.id]}` : '—') },
          ]}
          rows={ACTIONS}
        />
      </ChartCard>
      <p className="text-[11.5px] text-fg-3">This page reports the agent's decisions and rewards as streamed. It does not attribute KPI changes to individual actions; the A/B Testing view compares the agent with the rule-based baseline.</p>
    </>
  );
}

function ObsRow({ label, value, level, hint }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-fg-3 w-28 shrink-0">{label}{hint && <span className="text-[10px] ml-1 opacity-70">({hint})</span>}</span>
      <ProgressBar value={value} level={level} height={5} />
      <span className="num text-fg w-10 text-right">{pct(value, 0)}%</span>
    </div>
  );
}
