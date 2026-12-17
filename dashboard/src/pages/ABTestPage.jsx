import { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend as RLegend } from 'recharts';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import ChartTooltip from '../components/ui/ChartTooltip';
import DataTable from '../components/ui/DataTable';
import EmptyState from '../components/ui/EmptyState';
import Legend from '../components/ui/Legend';
import { gridProps, xTickProps, yProps } from '../components/ui/chartProps';
import { ACTIONS, CELL_IDS, THRESHOLDS } from '../constants';
import { mean, max, summarize, cellLoad } from '../lib/metrics';
import { fmt, pct, isNum, titleCase } from '../lib/format';

const NON_METRIC = new Set(['action', 'reward']);

export default function ABTestPage() {
  return <DataGate><ABContent /></DataGate>;
}

function ABContent() {
  const t = useChartTheme();
  const { ticks } = useTicks(300);
  const C = { ppo: t.purple, rb: t.warning };

  const valid = useMemo(() => ticks.filter((tk) => tk.ab_comparison && isNum(tk.ab_comparison.ppo_reward) && isNum(tk.ab_comparison.rb_reward)), [ticks]);

  const res = useMemo(() => {
    const ppoR = valid.map((tk) => tk.ab_comparison.ppo_reward);
    const rbR = valid.map((tk) => tk.ab_comparison.rb_reward);
    const wins = ppoR.filter((p, i) => p > rbR[i]).length;
    const ties = ppoR.filter((p, i) => p === rbR[i]).length;
    const matrix = ACTIONS.map(() => ACTIONS.map(() => 0));
    const dist = ACTIONS.map((a) => ({ action: a.name, PPO: 0, Rule: 0 }));
    let agree = 0;
    valid.forEach((tk) => {
      const { ppo_action: pa, rb_action: ra } = tk.ab_comparison;
      if (isNum(pa) && pa >= 0 && pa <= 3) dist[pa].PPO += 1;
      if (isNum(ra) && ra >= 0 && ra <= 3) dist[ra].Rule += 1;
      if (isNum(pa) && isNum(ra) && pa >= 0 && pa <= 3 && ra >= 0 && ra <= 3) { matrix[pa][ra] += 1; if (pa === ra) agree += 1; }
    });
    // Extra paired metrics if the backend ever adds ppo_<x> / rb_<x> fields.
    const extraKeys = new Set();
    valid.forEach((tk) => Object.keys(tk.ab_comparison).forEach((k) => {
      const m = k.match(/^ppo_(.+)$/);
      if (m && !NON_METRIC.has(m[1]) && isNum(tk.ab_comparison[k]) && isNum(tk.ab_comparison[`rb_${m[1]}`])) extraKeys.add(m[1]);
    }));
    const extras = [...extraKeys].map((k) => ({
      key: k, label: titleCase(k),
      ppo: mean(valid.map((tk) => tk.ab_comparison[`ppo_${k}`])), rb: mean(valid.map((tk) => tk.ab_comparison[`rb_${k}`])),
    }));
    return {
      n: valid.length, ppoAvg: mean(ppoR), rbAvg: mean(rbR), wins, ties, losses: valid.length - wins - ties,
      winRate: valid.length ? wins / valid.length : null, agreeRate: valid.length ? agree / valid.length : null,
      matrix, dist, extras,
      ppoInterv: valid.length ? dist.slice(1).reduce((a, d) => a + d.PPO, 0) / valid.length : null,
      rbInterv: valid.length ? dist.slice(1).reduce((a, d) => a + d.Rule, 0) / valid.length : null,
    };
  }, [valid]);

  const series = useMemo(() => {
    const out = [];
    let adv = 0;
    for (const tk of valid) {
      const { ppo_reward: p, rb_reward: r } = tk.ab_comparison;
      adv += p - r;
      out.push({ tick: tk.tick, ppo: p, rb: r, adv });
    }
    return out;
  }, [valid]);

  const live = useMemo(() => {
    const sums = ticks.map(summarize);
    return {
      avgLoad: mean(sums.map((s) => s.avgLoad)), maxLoad: max(sums.map((s) => s.maxLoad)),
      tp: mean(sums.map((s) => s.totalThroughput)), lat: mean(sums.map((s) => s.avgLatency)),
      congestion: ticks.filter((tk) => CELL_IDS.some((i) => (cellLoad(tk, i) ?? 0) >= THRESHOLDS.load.critical)).length,
      handovers: sums.reduce((a, s) => a + (s.handovers ?? 0), 0),
    };
  }, [ticks]);

  if (!res.n) {
    return (
      <>
        <Header />
        <div className="card"><EmptyState title="No A/B comparison in the stream yet" description="Ticks do not contain an ab_comparison block with both rewards. The comparison appears as soon as the backend emits it." /></div>
      </>
    );
  }

  const latest = valid.at(-1).ab_comparison;
  const diff = res.ppoAvg - res.rbAvg;

  return (
    <>
      <Header />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <PolicyCard name="PPO agent" tag="Applied to the network" color={C.ppo} reward={res.ppoAvg} action={ACTIONS[latest.ppo_action]?.name} interv={res.ppoInterv} wins={res.wins} n={res.n} winsLabel="Ticks with higher reward" />
        <PolicyCard name="Rule-based baseline" tag="Shadow mode (not applied)" color={C.rb} reward={res.rbAvg} action={ACTIONS[latest.rb_action]?.name} interv={res.rbInterv} wins={res.losses} n={res.n} winsLabel="Ticks with higher reward" />
      </div>

      <div className="card px-4 py-3.5 flex flex-col gap-1.5">
        <div className="eyebrow">Experimental summary</div>
        <p className="text-[13px] text-fg-2 leading-relaxed">
          Over <strong className="text-fg num">{res.n}</strong> compared ticks, the PPO agent obtained a higher reward on{' '}
          <strong className="text-fg num">{pct(res.winRate)}%</strong> of ticks ({res.ties} ties). Mean reward is{' '}
          <strong className="text-fg num">{fmt(res.ppoAvg, 3)}</strong> for PPO versus <strong className="text-fg num">{fmt(res.rbAvg, 3)}</strong> for the baseline
          (difference <strong className="num" style={{ color: diff >= 0 ? 'var(--success)' : 'var(--critical)' }}>{diff >= 0 ? '+' : ''}{fmt(diff, 3)}</strong>).
          The two policies chose the same action on <strong className="text-fg num">{pct(res.agreeRate)}%</strong> of ticks.
        </p>
        <p className="text-[11.5px] text-fg-3">Rewards are computed by the backend for both policies on the same observed state. Results cover the ticks held in the dashboard buffer only.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <ChartCard title="Reward per tick" subtitle={`Both policies · last ${series.length} ticks`}
          actions={<Legend items={[{ label: 'PPO', color: C.ppo, shape: 'line' }, { label: 'Rule-based', color: C.rb, shape: 'line' }]} />}>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} domain={[-1, 1]} />
              <Tooltip content={<ChartTooltip format={(v) => fmt(v, 3)} />} />
              <ReferenceLine y={0} stroke={t.borderStrong} />
              <Line type="monotone" dataKey="ppo" name="PPO" stroke={C.ppo} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="rb" name="Rule-based" stroke={C.rb} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Cumulative reward advantage" subtitle="Running sum of (PPO reward − rule-based reward)" info="Rising curve: PPO accumulates more reward than the baseline. Falling curve: the baseline does better over that period.">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} /><XAxis {...xTickProps(t)} /><YAxis {...yProps(t)} />
              <Tooltip content={<ChartTooltip format={(v) => fmt(v, 3)} />} />
              <ReferenceLine y={0} stroke={t.borderStrong} />
              <Area type="monotone" dataKey="adv" name="Advantage" stroke={diff >= 0 ? t.success : t.critical} fill={diff >= 0 ? t.success : t.critical} fillOpacity={0.12} strokeWidth={1.5} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <ChartCard title="Action distribution" subtitle="Number of ticks each action was selected">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={res.dist} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps(t)} />
              <XAxis dataKey="action" tick={t.axis} tickLine={false} axisLine={{ stroke: t.border }} />
              <YAxis {...yProps(t)} allowDecimals={false} />
              <Tooltip cursor={{ fill: t.elevated }} content={<ChartTooltip labelFormatter={(l) => l} format={(v) => `${v} ticks`} />} />
              <RLegend wrapperStyle={{ fontSize: 11.5 }} iconSize={9} />
              <Bar dataKey="PPO" fill={C.ppo} radius={[2, 2, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Rule" name="Rule-based" fill={C.rb} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Decision agreement" subtitle="Rows: PPO action · columns: rule-based action (ticks)">
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-separate" style={{ borderSpacing: 3 }}>
              <thead>
                <tr>
                  <th className="text-left text-fg-3 font-medium p-1">PPO \ Rule</th>
                  {ACTIONS.map((a) => <th key={a.id} className="text-fg-3 font-medium p-1 text-center">{a.short}</th>)}
                </tr>
              </thead>
              <tbody>
                {ACTIONS.map((a, r) => {
                  const rowMax = Math.max(1, ...res.matrix.flat());
                  return (
                    <tr key={a.id}>
                      <td className="text-fg-2 p-1 whitespace-nowrap">{a.short}</td>
                      {res.matrix[r].map((v, c) => (
                        <td key={c} className="num text-center rounded h-10" style={{ background: v ? `color-mix(in srgb, ${r === c ? t.success : t.warning} ${10 + (v / rowMax) * 60}%, transparent)` : 'var(--surface)', color: v ? 'var(--fg)' : 'var(--fg-muted)' }}>{v}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11.5px] text-fg-3 mt-2">Diagonal (green): same decision. Off-diagonal (amber): the policies disagreed.</p>
        </ChartCard>
      </div>

      <ChartCard title="Network KPIs" subtitle="Metrics available for each arm of the experiment" bodyClassName="px-0 pb-0"
        info="The baseline runs in shadow mode: its actions are evaluated by the reward function but never applied, so network KPIs exist only for the PPO-controlled network.">
        <DataTable
          rowKey={(r) => r.k}
          columns={[
            { key: 'k', header: 'Metric', render: (r) => <span className="text-fg font-medium">{r.k}</span> },
            { key: 'ppo', header: 'PPO (applied)', align: 'right', mono: true },
            { key: 'rb', header: 'Rule-based (shadow)', align: 'right', mono: true, render: (r) => <span className={r.rbNA ? 'text-fg-3' : ''}>{r.rb}</span> },
          ]}
          rows={[
            { k: 'Mean reward', ppo: fmt(res.ppoAvg, 3), rb: fmt(res.rbAvg, 3) },
            ...res.extras.map((e) => ({ k: e.label, ppo: fmt(e.ppo, 3), rb: fmt(e.rb, 3) })),
            { k: 'Average cell load', ppo: `${pct(live.avgLoad)}%`, rb: 'Not measured', rbNA: true },
            { k: 'Maximum cell load', ppo: `${pct(live.maxLoad)}%`, rb: 'Not measured', rbNA: true },
            { k: 'Mean network throughput', ppo: `${fmt(live.tp)} Mbps`, rb: 'Not measured', rbNA: true },
            { k: 'Mean latency', ppo: `${fmt(live.lat)} ms`, rb: 'Not measured', rbNA: true },
            { k: 'Congestion ticks (any cell ≥ 90%)', ppo: `${live.congestion}`, rb: 'Not measured', rbNA: true },
            { k: 'Handover events', ppo: `${live.handovers}`, rb: 'Not measured', rbNA: true },
          ]}
        />
      </ChartCard>
    </>
  );
}

function Header() {
  return (
    <PageHeader
      title="A/B Testing"
      description="Live experiment: on every tick both policies see the same network state. Only the PPO agent's action is applied; the rule-based baseline runs in shadow mode and is scored with the same reward function."
      meta={<><span>Reward: +0.2 per cell below 70% · −0.5 warning · −1.0 critical · balance bonus</span></>}
    />
  );
}

function PolicyCard({ name, tag, color, reward, action, interv, wins, n, winsLabel }) {
  return (
    <div className="card p-4 flex flex-col gap-3" style={{ borderTop: `2px solid ${color}` }}>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[14px] font-semibold text-fg">{name}</div>
          <div className="text-[11.5px] text-fg-3">{tag}</div>
        </div>
        <span className="badge" style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>Now: {action ?? '—'}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Box label="Mean reward" value={fmt(reward, 3)} />
        <Box label="Interventions" value={`${pct(interv, 0)}%`} />
        <Box label={winsLabel} value={`${wins} / ${n}`} />
      </div>
    </div>
  );
}

function Box({ label, value }) {
  return (
    <div className="rounded-md border border-line px-3 py-2" style={{ background: 'var(--surface)' }}>
      <div className="text-[11px] text-fg-3 leading-tight">{label}</div>
      <div className="num text-[17px] font-semibold text-fg mt-0.5">{value}</div>
    </div>
  );
}
