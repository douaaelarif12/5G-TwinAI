import { useEffect, useMemo, useRef, useState } from 'react';
import { useTicks } from '../hooks/useTicks';
import { useChartTheme } from '../hooks/useChartTheme';
import DataGate from '../components/feedback/DataGate';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/ui/ChartCard';
import StatusBadge from '../components/ui/StatusBadge';
import ProgressBar from '../components/ui/ProgressBar';
import Segmented from '../components/ui/Segmented';
import Sparkline from '../components/ui/Sparkline';
import Legend from '../components/ui/Legend';
import Icon from '../components/icons/Icon';
import { CELL_IDS, THRESHOLDS, ACTION_NAMES } from '../constants';
import {
  cellLoad, cellThroughput, cellLatency, congestionProb, ppoAction, uesOn, cellSinr, levelHigh, levelLow, handoverEvents,
} from '../lib/metrics';
import { levelColor } from '../components/ui/status';
import { fmt, pct } from '../lib/format';

// gNodeB positions and nominal coverage radius used by the original map (simulation grid: 1000 × 1000 m).
const GNB = [{ id: 0, x: 200, y: 500 }, { id: 1, x: 500, y: 200 }, { id: 2, x: 800, y: 700 }];
const COVERAGE_RADIUS = 280;
const TRAIL = 30;

export default function TopologyPage() {
  return <DataGate><TopologyContent /></DataGate>;
}

function TopologyContent() {
  const t = useChartTheme();
  const { ticks, current } = useTicks(120);
  const [sel, setSel] = useState(null);            // {type:'gnb'|'ue', id}
  const [hover, setHover] = useState(null);        // {ue, x, y}
  const [colorBy, setColorBy] = useState('cell');
  const [layers, setLayers] = useState({ coverage: true, links: true, labels: true, trail: true });
  const wrapRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setSel(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ues = current?.ues ?? [];
  const selUe = sel?.type === 'ue' ? ues.find((u) => u.ue_id === sel.id) : null;
  const focusCell = sel?.type === 'gnb' ? sel.id : selUe ? selUe.connected_cell : null;
  const hos = useMemo(() => handoverEvents(ticks, 12), [ticks]);

  const trail = selUe
    ? ticks.slice(-TRAIL).map((tk) => tk.ues?.find((u) => u.ue_id === selUe.ue_id)).filter(Boolean)
    : [];

  const ueColor = (u) => (colorBy === 'cell' ? t.cells[u.connected_cell] ?? t.fgMuted : t.profiles[u.traffic_profile] ?? t.fgMuted);
  const toggle = (k) => setLayers((l) => ({ ...l, [k]: !l[k] }));

  const onUeEnter = (e, u) => {
    const r = wrapRef.current?.getBoundingClientRect();
    if (r) setHover({ ue: u, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width });
  };

  return (
    <>
      <PageHeader
        title="Network Topology"
        description="Live positions of the 3 gNodeBs and 20 UEs on the 1 km × 1 km simulation grid. Click a station or a device to inspect its connection; press Esc to clear the selection."
        meta={<>
          <span className="num">Tick {current?.tick}</span>
          <span>{ues.length} UEs · {current?.cells?.length ?? 0} gNodeBs</span>
          <span className="num">{ues.filter((u) => u.is_handover).length} handovers this tick</span>
        </>}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <section className="card xl:col-span-8 flex flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-line">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ['coverage', 'Coverage'], ['links', 'Links'], ['labels', 'Labels'], ['trail', 'UE trail'],
              ].map(([k, label]) => (
                <button key={k} type="button" onClick={() => toggle(k)} aria-pressed={layers[k]}
                  className={`btn btn-sm ${layers[k] ? 'btn-secondary' : 'btn-ghost'}`}>
                  <span className="w-3 h-3 rounded-sm border flex items-center justify-center" style={{ borderColor: layers[k] ? 'var(--primary)' : 'var(--border-strong)', background: layers[k] ? 'var(--primary)' : 'transparent' }}>
                    {layers[k] && <Icon name="check" size={9} strokeWidth={3} style={{ color: '#fff' }} />}
                  </span>
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] text-fg-3 hidden sm:inline">Color UEs by</span>
              <Segmented ariaLabel="UE color mode" value={colorBy} onChange={setColorBy}
                options={[{ value: 'cell', label: 'Serving cell' }, { value: 'profile', label: 'Traffic profile' }]} />
            </div>
          </div>

          <div ref={wrapRef} className="relative" style={{ background: 'var(--map-bg)' }} onMouseLeave={() => setHover(null)}>
            <svg viewBox="0 0 1000 1000" className="block w-full h-auto max-h-[78vh]" role="img" aria-label="Network topology map"
              onClick={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
              <defs>
                <pattern id="grid-minor" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path d="M50 0H0V50" fill="none" stroke={t.grid} strokeWidth="1" opacity="0.5" />
                </pattern>
                <pattern id="grid-major" width="250" height="250" patternUnits="userSpaceOnUse">
                  <rect width="250" height="250" fill="url(#grid-minor)" />
                  <path d="M250 0H0V250" fill="none" stroke={t.grid} strokeWidth="1.5" />
                </pattern>
              </defs>
              <rect width="1000" height="1000" fill="url(#grid-major)" onClick={() => setSel(null)} />
              {[0, 250, 500, 750].map((v) => (
                <text key={v} x={v + 6} y={990} fontSize="16" fill={t.fgMuted} fontFamily="Inter, sans-serif">{v} m</text>
              ))}

              {/* Coverage */}
              {layers.coverage && GNB.map((g) => {
                const lvl = levelHigh(cellLoad(current, g.id), THRESHOLDS.load);
                const dim = focusCell !== null && focusCell !== g.id;
                return (
                  <g key={`cov-${g.id}`} opacity={dim ? 0.35 : 1} style={{ transition: 'opacity .2s' }}>
                    <circle cx={g.x} cy={g.y} r={COVERAGE_RADIUS} fill={t.cells[g.id]} fillOpacity={0.06}
                      stroke={lvl === 'healthy' ? t.cells[g.id] : levelColor(lvl)} strokeOpacity={lvl === 'healthy' ? 0.35 : 0.8}
                      strokeWidth={lvl === 'healthy' ? 1.5 : 2.5} strokeDasharray="10 8" />
                    <circle cx={g.x} cy={g.y} r={COVERAGE_RADIUS * 0.55} fill={t.cells[g.id]} fillOpacity={0.05} />
                  </g>
                );
              })}

              {/* Links */}
              {layers.links && ues.map((u) => {
                const g = GNB[u.connected_cell];
                if (!g) return null;
                const isSel = selUe?.ue_id === u.ue_id;
                const dim = focusCell !== null && focusCell !== u.connected_cell;
                return (
                  <line key={`l-${u.ue_id}`} x1={u.x} y1={u.y} x2={g.x} y2={g.y}
                    stroke={t.cells[u.connected_cell]} strokeWidth={isSel ? 3 : 1.25}
                    strokeOpacity={isSel ? 0.95 : dim ? 0.06 : 0.3} strokeDasharray={u.is_handover ? '6 5' : undefined} />
                );
              })}

              {/* Selected UE trail */}
              {layers.trail && trail.length > 1 && (
                <polyline points={trail.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={t.fg} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="3 6" strokeLinecap="round" />
              )}

              {/* gNodeBs */}
              {GNB.map((g) => {
                const load = cellLoad(current, g.id) ?? 0;
                const lvl = levelHigh(load, THRESHOLDS.load);
                const r = 30;
                const C = 2 * Math.PI * r;
                const isSel = sel?.type === 'gnb' && sel.id === g.id;
                const dim = focusCell !== null && focusCell !== g.id;
                return (
                  <g key={`g-${g.id}`} className="map-node" opacity={dim ? 0.45 : 1}
                    onClick={(e) => { e.stopPropagation(); setSel(isSel ? null : { type: 'gnb', id: g.id }); }}
                    role="button" aria-label={`gNB-${g.id}, load ${pct(load, 0)}%`}>
                    <circle cx={g.x} cy={g.y} r={r + 12} fill="transparent" />
                    {isSel && <circle cx={g.x} cy={g.y} r={r + 10} fill="none" stroke={t.fg} strokeOpacity={0.7} strokeWidth={2} />}
                    <circle cx={g.x} cy={g.y} r={r} fill={t.card} stroke={t.border} strokeWidth={6} />
                    <circle cx={g.x} cy={g.y} r={r} fill="none" stroke={levelColor(lvl)} strokeWidth={6}
                      strokeDasharray={`${load * C} ${C}`} transform={`rotate(-90 ${g.x} ${g.y})`} strokeLinecap="round" />
                    <path d={`M${g.x} ${g.y - 13} L${g.x - 10} ${g.y + 11} L${g.x + 10} ${g.y + 11} Z`} fill={t.cells[g.id]} />
                    {layers.labels && (
                      <>
                        <text x={g.x} y={g.y + r + 26} textAnchor="middle" fontSize="20" fontWeight="600" fill={t.fg} fontFamily="Inter, sans-serif">gNB-{g.id}</text>
                        <text x={g.x} y={g.y + r + 46} textAnchor="middle" fontSize="16" fill={t.fgSecondary} fontFamily="Inter, sans-serif">
                          {pct(load, 0)}% · {uesOn(current, g.id).length} UEs
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* UEs */}
              {ues.map((u) => {
                const isSel = selUe?.ue_id === u.ue_id;
                const dim = focusCell !== null && focusCell !== u.connected_cell && !isSel;
                const c = ueColor(u);
                return (
                  <g key={`u-${u.ue_id}`} className="map-node" opacity={dim ? 0.3 : 1}
                    onClick={(e) => { e.stopPropagation(); setSel(isSel ? null : { type: 'ue', id: u.ue_id }); }}
                    onMouseEnter={(e) => onUeEnter(e, u)} onMouseMove={(e) => onUeEnter(e, u)} onMouseLeave={() => setHover(null)}
                    role="button" aria-label={`UE ${u.ue_id}`}>
                    <circle cx={u.x} cy={u.y} r={16} fill="transparent" />
                    {u.is_handover && <circle className="ue-ho-ring" cx={u.x} cy={u.y} r={14} fill="none" stroke={t.critical} strokeWidth={2.5} />}
                    {isSel && <circle cx={u.x} cy={u.y} r={14} fill="none" stroke={t.fg} strokeWidth={2.5} />}
                    <circle cx={u.x} cy={u.y} r={8} fill={c} stroke={u.is_handover ? t.critical : t.mapBg} strokeWidth={u.is_handover ? 2.5 : 2} />
                    {layers.labels && isSel && (
                      <text x={u.x + 14} y={u.y - 12} fontSize="16" fontWeight="600" fill={t.fg} fontFamily="Inter, sans-serif">UE {u.ue_id}</text>
                    )}
                  </g>
                );
              })}
            </svg>

            {hover && (
              <div className="absolute pointer-events-none z-10 rounded-md border border-line-strong px-3 py-2 text-[12px] shadow-xl"
                style={{ left: Math.min(hover.x + 14, hover.w - 190), top: Math.max(hover.y - 10, 8), background: 'var(--elevated)', width: 180 }}>
                <div className="font-semibold text-fg mb-1">UE {hover.ue.ue_id}</div>
                <Row k="Serving cell" v={`gNB-${hover.ue.connected_cell}`} />
                <Row k="SINR" v={`${fmt(hover.ue.sinr_db)} dB`} />
                <Row k="Throughput" v={`${fmt(hover.ue.throughput_mbps, 2)} Mbps`} />
                <Row k="Profile" v={`${hover.ue.traffic_profile ?? '—'} (5QI-${hover.ue.qos_class ?? '?'})`} />
                {hover.ue.is_handover && <div className="mt-1 text-[11.5px]" style={{ color: 'var(--critical)' }}>Handover in progress</div>}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-line">
            <Legend items={colorBy === 'cell'
              ? [...CELL_IDS.map((i) => ({ label: `Served by gNB-${i}`, color: t.cells[i] })), { label: 'Handover', color: t.critical, shape: 'ring' }]
              : [...Object.entries(t.profiles).map(([k, v]) => ({ label: k, color: v })), { label: 'Handover', color: t.critical, shape: 'ring' }]} />
            <Legend items={[{ label: 'Load < 70%', color: t.success, shape: 'line' }, { label: '70–90%', color: t.warning, shape: 'line' }, { label: '≥ 90%', color: t.critical, shape: 'line' }]} />
          </div>
        </section>

        <div className="xl:col-span-4 flex flex-col gap-3 min-w-0">
          {sel?.type === 'gnb' ? (
            <GnbInspector id={sel.id} current={current} ticks={ticks} t={t} onClose={() => setSel(null)} onSelectUe={(id) => setSel({ type: 'ue', id })} />
          ) : selUe ? (
            <UeInspector ue={selUe} ticks={ticks} t={t} onClose={() => setSel(null)} onSelectCell={(id) => setSel({ type: 'gnb', id })} />
          ) : (
            <ChartCard title="Cells" subtitle="Select a gNodeB to inspect it">
              <div className="flex flex-col gap-2">
                {CELL_IDS.map((i) => {
                  const load = cellLoad(current, i);
                  const lvl = levelHigh(load, THRESHOLDS.load);
                  return (
                    <button key={i} type="button" onClick={() => setSel({ type: 'gnb', id: i })}
                      className="text-left rounded-md border border-line px-3 py-2.5 hover:border-line-strong transition-colors" style={{ background: 'var(--surface)' }}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="flex items-center gap-2 text-[13px] font-semibold text-fg"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.cells[i] }} />gNB-{i}</span>
                        <StatusBadge level={lvl} label={`${pct(load, 0)}%`} />
                      </div>
                      <ProgressBar value={load} level={lvl} height={4} />
                      <div className="flex justify-between text-[11.5px] text-fg-3 mt-2 num">
                        <span>{uesOn(current, i).length} UEs</span>
                        <span>{fmt(cellThroughput(current, i))} Mbps</span>
                        <span>{fmt(cellSinr(current, i))} dB</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </ChartCard>
          )}

          <ChartCard title="Recent Handovers" subtitle="UEs flagged is_handover in the buffer">
            {hos.length === 0 ? (
              <p className="text-[12px] text-fg-3 py-3">No handover in the last {ticks.length} ticks.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-[var(--border)] -mt-1">
                {hos.map((h, k) => (
                  <li key={`${h.tick}-${h.ue}-${k}`}>
                    <button type="button" onClick={() => setSel({ type: 'ue', id: h.ue })} className="w-full flex items-center justify-between py-2 text-[12px] hover:text-fg text-fg-2">
                      <span>UE {h.ue}</span>
                      <span className="num">{h.from !== null ? `gNB-${h.from} → ` : '→ '}gNB-{h.to}</span>
                      <span className="num text-fg-3">#{h.tick}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>
      </div>
    </>
  );
}

function Row({ k, v }) {
  return <div className="flex justify-between gap-3 text-fg-2"><span className="text-fg-3">{k}</span><span className="num text-fg">{v}</span></div>;
}

function Field({ label, value, unit }) {
  return (
    <div className="rounded-md border border-line px-3 py-2" style={{ background: 'var(--surface)' }}>
      <div className="text-[11px] text-fg-3">{label}</div>
      <div className="num text-[15px] font-semibold text-fg mt-0.5">{value}{unit && <span className="text-[11px] text-fg-3 font-normal ml-1">{unit}</span>}</div>
    </div>
  );
}

function InspectorShell({ title, badge, onClose, children }) {
  return (
    <section className="card">
      <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line">
        <div className="flex items-center gap-2 min-w-0">{title}{badge}</div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Clear selection"><Icon name="x" /></button>
      </header>
      <div className="p-4 flex flex-col gap-3">{children}</div>
    </section>
  );
}

function GnbInspector({ id, current, ticks, t, onClose, onSelectUe }) {
  const load = cellLoad(current, id);
  const lvl = levelHigh(load, THRESHOLDS.load);
  const served = uesOn(current, id);
  const loadHist = ticks.slice(-60).map((tk) => cellLoad(tk, id));
  const action = ppoAction(current, id);
  return (
    <InspectorShell onClose={onClose}
      title={<><span className="w-3 h-3 rounded-sm" style={{ background: t.cells[id] }} /><span className="text-[14px] font-semibold text-fg">gNB-{id}</span></>}
      badge={<StatusBadge level={lvl} />}>
      <div>
        <div className="flex justify-between text-[12px] mb-1.5"><span className="text-fg-3">PRB load</span><span className="num text-fg font-semibold">{pct(load)}%</span></div>
        <ProgressBar value={load} level={lvl} markers={[{ at: 0.7, color: 'var(--warning)' }, { at: 0.9, color: 'var(--critical)' }]} />
        <div className="mt-2"><Sparkline data={loadHist} domain={[0, 1]} color={t.cells[id]} height={34} /></div>
        <div className="text-[11px] text-fg-3">Load over the last {loadHist.length} ticks</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Throughput" value={fmt(cellThroughput(current, id))} unit="Mbps" />
        <Field label="Latency" value={fmt(cellLatency(current, id))} unit="ms" />
        <Field label="Mean UE SINR" value={fmt(cellSinr(current, id))} unit="dB" />
        <Field label="Congestion +30 s" value={pct(congestionProb(current, id), 0)} unit="%" />
      </div>
      <div className="flex items-center justify-between text-[12px] rounded-md border border-line px-3 py-2" style={{ background: 'var(--surface)' }}>
        <span className="text-fg-3">PPO action this tick</span><span className="font-semibold text-fg">{ACTION_NAMES[action] ?? '—'}</span>
      </div>
      <div>
        <div className="eyebrow mb-1.5">Served UEs ({served.length})</div>
        <div className="flex flex-wrap gap-1.5">
          {served.map((u) => (
            <button key={u.ue_id} type="button" onClick={() => onSelectUe(u.ue_id)} className="btn btn-secondary btn-sm num" title={`SINR ${fmt(u.sinr_db)} dB`}>
              <span className="status-dot" style={{ background: levelColor(levelLow(u.sinr_db, THRESHOLDS.sinr)) }} />UE {u.ue_id}
            </button>
          ))}
          {!served.length && <span className="text-[12px] text-fg-3">No UE attached.</span>}
        </div>
      </div>
    </InspectorShell>
  );
}

function UeInspector({ ue, ticks, t, onClose, onSelectCell }) {
  const hist = ticks.slice(-60).map((tk) => tk.ues?.find((u) => u.ue_id === ue.ue_id));
  const sinrLvl = levelLow(ue.sinr_db, THRESHOLDS.sinr);
  return (
    <InspectorShell onClose={onClose}
      title={<><Icon name="device" size={16} style={{ color: t.profiles[ue.traffic_profile] ?? t.fgMuted }} /><span className="text-[14px] font-semibold text-fg">UE {ue.ue_id}</span></>}
      badge={ue.is_handover ? <StatusBadge level="critical" label="Handover" /> : <StatusBadge level={sinrLvl} label={`SINR ${sinrLvl === 'healthy' ? 'good' : sinrLvl}`} />}>
      <button type="button" onClick={() => onSelectCell(ue.connected_cell)} className="flex items-center justify-between rounded-md border border-line px-3 py-2.5 hover:border-line-strong transition-colors" style={{ background: 'var(--surface)' }}>
        <span className="text-[12px] text-fg-3">Serving cell</span>
        <span className="flex items-center gap-2 text-[13px] font-semibold text-fg"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: t.cells[ue.connected_cell] }} />gNB-{ue.connected_cell}<Icon name="chevronRight" size={14} /></span>
      </button>
      <div className="grid grid-cols-2 gap-2">
        <Field label="SINR" value={fmt(ue.sinr_db)} unit="dB" />
        <Field label="Throughput" value={fmt(ue.throughput_mbps, 2)} unit="Mbps" />
        <Field label="Traffic profile" value={ue.traffic_profile ?? '—'} />
        <Field label="QoS class" value={`5QI-${ue.qos_class ?? '?'}`} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-[11px] text-fg-3 mb-1">SINR (last {hist.length} ticks)</div>
          <Sparkline data={hist.map((u) => u?.sinr_db)} color={t.cyan} height={34} />
        </div>
        <div>
          <div className="text-[11px] text-fg-3 mb-1">Throughput</div>
          <Sparkline data={hist.map((u) => u?.throughput_mbps)} color={t.primary} height={34} />
        </div>
      </div>
      <div className="text-[11.5px] text-fg-3 num">Position: x {fmt(ue.x, 0)} m · y {fmt(ue.y, 0)} m</div>
    </InspectorShell>
  );
}
