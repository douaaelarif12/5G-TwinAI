import { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell } from 'recharts';
import { useShap } from '../hooks/useShap';
import { useChartTheme } from '../hooks/useChartTheme';
import { useNow } from '../hooks/useNow';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import Segmented from '../components/ui/Segmented';
import DataTable from '../components/ui/DataTable';
import EmptyState from '../components/ui/EmptyState';
import MetricCard from '../components/ui/MetricCard';
import Legend from '../components/ui/Legend';
import { SkeletonBlock } from '../components/ui/LoadingSkeleton';
import Icon from '../components/icons/Icon';
import { fmt, titleCase, relTime, isNum } from '../lib/format';

export default function ExplainabilityPage() {
  const t = useChartTheme();
  const { data, error, loading, fetchedAt, refetch, pollMs } = useShap();
  const now = useNow(1000);
  const [topN, setTopN] = useState(10);

  const features = useMemo(() => (data?.features ?? []).filter((f) => isNum(f.shap_value)), [data]);
  const shown = useMemo(() => [...features].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value)).slice(0, topN === 'all' ? undefined : topN)
    .map((f) => ({ ...f, name: titleCase(f.feature) })), [features, topN]);
  const pos = features.filter((f) => f.shap_value > 0);
  const neg = features.filter((f) => f.shap_value < 0);
  const sumPos = pos.reduce((s, f) => s + f.shap_value, 0);
  const sumNeg = neg.reduce((s, f) => s + f.shap_value, 0);
  const top = shown[0];
  const maxAbs = Math.max(0.01, ...shown.map((f) => Math.abs(f.shap_value)));

  const header = (
    <PageHeader
      title="Explainable AI"
      description="SHAP (SHapley Additive exPlanations) splits the XGBoost congestion prediction into the contribution of each input feature. Positive values push the prediction towards congestion, negative values pull it away."
      meta={data && <>
        <span className="num">Explanation for tick #{data.tick ?? '—'}</span>
        <span className="num">Base rate {fmt((data.base_value ?? 0) * 100)}%</span>
        <span className="num">Fetched {relTime(fetchedAt, now)} · auto-refresh every {pollMs / 1000}s</span>
      </>}
      actions={<button type="button" className="btn btn-secondary" onClick={refetch}><Icon name="refresh" size={14} />Refresh now</button>}
    />
  );

  if (loading && !data) {
    return (<>{header}<div className="card p-4 flex flex-col gap-3"><SkeletonBlock height={12} width="25%" /><SkeletonBlock height={320} /></div></>);
  }
  if (error && !data) {
    return (<>{header}<div className="card"><EmptyState tone="error" icon="anomaly" title="SHAP explanation unavailable"
      description={`GET /api/shap/explanation failed (${error}). The endpoint is served by the backend on port 8000; the page retries every ${pollMs / 1000}s.`}
      action={<button type="button" className="btn btn-secondary" onClick={refetch}><Icon name="refresh" size={14} />Retry now</button>} /></div></>);
  }
  if (!features.length) {
    return (<>{header}<div className="card"><EmptyState title="No SHAP values returned" description="The endpoint answered but did not include any feature contribution." /></div></>);
  }

  return (
    <>
      {header}
      {error && (
        <div className="text-[12px] px-3.5 py-2 rounded-md border" style={{ color: 'var(--warning)', borderColor: 'color-mix(in srgb, var(--warning) 35%, transparent)' }}>
          Last refresh failed ({error}). Showing the previous explanation.
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Top driver" value={top ? top.name : '—'} level={top?.shap_value > 0 ? 'critical' : 'info'} info="Feature with the largest absolute SHAP value." sub={top ? `${top.shap_value > 0 ? '+' : ''}${fmt(top.shap_value * 100, 2)} pts` : ''} />
        <MetricCard label="Pushing towards congestion" value={`${pos.length}`} unit="features" level={pos.length ? 'warning' : 'healthy'} sub={`Sum +${fmt(sumPos * 100, 2)} pts`} info="Features with a positive SHAP value." />
        <MetricCard label="Pulling away from congestion" value={`${neg.length}`} unit="features" level="healthy" sub={`Sum ${fmt(sumNeg * 100, 2)} pts`} info="Features with a negative SHAP value." />
        <MetricCard label="Base rate" value={fmt((data.base_value ?? 0) * 100)} unit="%" level="info" info="Average model prediction over the training data; SHAP values are measured relative to it." sub={`${features.length} features explained`} />
      </div>

      <ChartCard title="Feature contributions" subtitle="SHAP value per feature (percentage points), sorted by absolute impact"
        actions={<>
          <Legend items={[{ label: 'Increases congestion risk', color: t.critical }, { label: 'Decreases risk', color: t.cyan }]} />
          <Segmented ariaLabel="Number of features" value={topN} onChange={setTopN} options={[{ value: 10, label: 'Top 10' }, { value: 'all', label: `All (${features.length})` }]} />
        </>}>
        <ResponsiveContainer width="100%" height={Math.max(220, shown.length * 30 + 40)}>
          <BarChart data={shown} layout="vertical" margin={{ top: 4, right: 48, left: 8, bottom: 4 }}>
            <CartesianGrid stroke={t.grid} horizontal={false} />
            <XAxis type="number" domain={[-maxAbs * 1.1, maxAbs * 1.1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}`} tick={t.axis} tickLine={false} axisLine={{ stroke: t.border }} />
            <YAxis type="category" dataKey="name" width={150} tick={{ ...t.axis, fill: t.fgSecondary, fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: t.elevated }} content={<ShapTip />} />
            <ReferenceLine x={0} stroke={t.borderStrong} />
            <Bar dataKey="shap_value" barSize={16} radius={2} isAnimationActive={false}
              label={{ position: 'right', fill: t.fgSecondary, fontSize: 11, formatter: (v) => `${v > 0 ? '+' : ''}${(v * 100).toFixed(1)}` }}>
              {shown.map((f) => <Cell key={f.feature} fill={f.shap_value >= 0 ? t.critical : t.cyan} fillOpacity={0.85} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Feature values" subtitle="Input value used for this explanation and its contribution" bodyClassName="px-0 pb-0">
        <DataTable
          rowKey={(r) => r.feature}
          columns={[
            { key: 'name', header: 'Feature', render: (r) => <span className="text-fg font-medium">{r.name}</span> },
            { key: 'feature', header: 'Raw name', render: (r) => <code className="text-[11.5px] text-fg-3">{r.feature}</code> },
            { key: 'feature_value', header: 'Input value', align: 'right', mono: true, render: (r) => (isNum(r.feature_value) ? fmt(r.feature_value, 3) : String(r.feature_value ?? '—')) },
            { key: 'shap_value', header: 'SHAP (pts)', align: 'right', mono: true, render: (r) => <span style={{ color: r.shap_value >= 0 ? 'var(--critical)' : 'var(--cyan)' }}>{r.shap_value > 0 ? '+' : ''}{fmt(r.shap_value * 100, 2)}</span> },
            { key: 'dir', header: 'Effect', render: (r) => <span className="text-[12px]">{r.shap_value >= 0 ? 'Raises risk' : 'Lowers risk'}</span> },
          ]}
          rows={shown}
        />
      </ChartCard>
    </>
  );
}

function ShapTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-line-strong px-3 py-2 text-[12px] shadow-xl" style={{ background: 'var(--elevated)' }}>
      <div className="font-semibold text-fg mb-1">{d.name}</div>
      <div className="num" style={{ color: d.shap_value >= 0 ? 'var(--critical)' : 'var(--cyan)' }}>SHAP {d.shap_value > 0 ? '+' : ''}{(d.shap_value * 100).toFixed(2)} pts</div>
      <div className="num text-fg-2">Input value {isNum(d.feature_value) ? d.feature_value.toFixed(3) : String(d.feature_value ?? '—')}</div>
    </div>
  );
}
