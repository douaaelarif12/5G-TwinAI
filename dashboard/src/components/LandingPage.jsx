import { useTheme } from '../hooks/useTheme';
import Icon from './icons/Icon';

const STATS = [
  { value: '3', label: 'gNodeB cell towers' },
  { value: '20', label: 'Mobile UEs' },
  { value: '30 s', label: 'Early-warning window' },
  { value: '0.984', label: 'AUC-ROC (offline test set)' },
];

const PILLARS = [
  {
    icon: 'topology', tag: 'SimPy · NumPy', title: 'The simulation',
    body: 'A virtual 1 km × 1 km city with 3 cell towers and 20 moving phones. Every second, radio signal quality (SINR) is computed with the 3GPP path-loss model used by real 5G networks.',
  },
  {
    icon: 'predictions', tag: 'LSTM + XGBoost', title: 'The AI prediction',
    body: 'An LSTM watches 10 seconds of history and predicts tower overload 30 seconds ahead. It is combined with XGBoost in a weighted ensemble; the offline test showed no false alarm.',
  },
  {
    icon: 'rl', tag: 'PPO · 200K steps', title: 'The smart agent',
    body: 'A reinforcement learning agent trained for 200,000 steps redistributes users across towers every second, and is compared live with a hand-coded rule-based policy.',
  },
];

const VIEWS = [
  { icon: 'overview', title: 'Network overview', body: 'Health status, KPIs and per-cell utilisation of the whole network.' },
  { icon: 'topology', title: 'Network topology', body: 'Interactive map of gNodeBs, UEs, coverage, serving links and handovers.' },
  { icon: 'live', title: 'Live monitoring', body: 'Real-time throughput, latency, load, SINR and an event stream.' },
  { icon: 'analytics', title: 'Performance analytics', body: 'Per-cell time series, statistics, distributions and correlations.' },
  { icon: 'predictions', title: 'AI predictions', body: 'Congestion probability per tower, 30 seconds into the future.' },
  { icon: 'anomaly', title: 'Anomaly detection', body: 'IsolationForest flags unusual patterns such as faults or sudden spikes.' },
  { icon: 'explain', title: 'Explainable AI', body: 'SHAP shows which inputs pushed each prediction up or down.' },
  { icon: 'rl', title: 'Reinforcement learning', body: 'Live PPO decisions per cell, rewards and decision patterns.' },
  { icon: 'abtest', title: 'A/B testing', body: 'PPO agent versus rule-based baseline, scored on the same reward.' },
];

const TECH = ['Python · SimPy', 'PyTorch LSTM', 'XGBoost', 'PPO · Stable-Baselines3', 'FastAPI · WebSocket', 'React · D3.js', 'Prometheus', 'Docker · AWS EC2'];

export default function LandingPage({ onEnter }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-line backdrop-blur" style={{ background: 'color-mix(in srgb, var(--bg) 85%, transparent)' }}>
        <div className="max-w-6xl mx-auto h-14 px-5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-md flex items-center justify-center text-[12px] font-bold text-white" style={{ background: 'linear-gradient(135deg, var(--primary), var(--cyan))' }}>5G</div>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">Network Digital Twin</div>
            <div className="text-[11px] text-fg-3">Network Intelligence Platform</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" className="btn btn-ghost btn-icon" onClick={toggle} aria-label="Toggle theme"><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} /></button>
            <button type="button" className="btn btn-primary" onClick={onEnter}>Open dashboard<Icon name="chevronRight" size={14} /></button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 pointer-events-none opacity-60" style={{ backgroundImage: 'linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px)', backgroundSize: '48px 48px', maskImage: 'radial-gradient(ellipse at 50% 0%, black 30%, transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse at 50% 0%, black 30%, transparent 75%)' }} />
        <div className="relative max-w-6xl mx-auto px-5 pt-20 pb-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <span className="badge" style={{ color: 'var(--primary)', background: 'color-mix(in srgb, var(--primary) 12%, transparent)' }}>
              <Icon name="live" size={12} />Real-time simulation · 1 s ticks
            </span>
            <h1 className="mt-5 text-[40px] sm:text-[52px] font-semibold tracking-tight leading-[1.05]">
              5G Network<br /><span style={{ color: 'var(--primary)' }}>Digital Twin</span>
            </h1>
            <p className="mt-5 text-[16px] text-fg-2 leading-relaxed max-w-xl">
              A live software simulation of an urban 5G cellular network, with AI that predicts tower congestion{' '}
              <span className="text-fg font-medium">30 seconds before it happens</span> and a reinforcement learning agent that rebalances traffic automatically.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary h-10 px-5 text-[13.5px]" onClick={onEnter}>Launch live dashboard<Icon name="chevronRight" size={15} /></button>
              <a className="btn btn-secondary h-10 px-5 text-[13.5px]" href="https://github.com/douaaelarif12/5G-TwinAI" target="_blank" rel="noreferrer"><Icon name="github" size={15} />View on GitHub</a>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {STATS.map((s) => (
              <div key={s.label} className="card p-5">
                <div className="num text-[30px] font-semibold tracking-tight">{s.value}</div>
                <div className="text-[12px] text-fg-3 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-5 py-16">
        <div className="eyebrow" style={{ color: 'var(--primary)' }}>How it works</div>
        <h2 className="text-[26px] font-semibold tracking-tight mt-2">What is this project?</h2>
        <p className="text-[14px] text-fg-2 mt-2 max-w-2xl">No hardware and no real towers: everything runs in software, but with real radio physics, real machine learning and real reinforcement learning.</p>
        <div className="grid md:grid-cols-3 gap-4 mt-8">
          {PILLARS.map((p) => (
            <div key={p.title} className="card card-interactive p-5">
              <div className="w-9 h-9 rounded-md flex items-center justify-center border border-line" style={{ background: 'var(--elevated)', color: 'var(--primary)' }}><Icon name={p.icon} size={18} /></div>
              <div className="mt-4 text-[11px] font-mono text-fg-3">{p.tag}</div>
              <h3 className="text-[16px] font-semibold mt-1">{p.title}</h3>
              <p className="text-[13px] text-fg-2 mt-2 leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Views */}
      <section className="border-y border-line" style={{ background: 'var(--surface)' }}>
        <div className="max-w-6xl mx-auto px-5 py-16">
          <div className="eyebrow" style={{ color: 'var(--cyan)' }}>Dashboard</div>
          <h2 className="text-[26px] font-semibold tracking-tight mt-2">What you'll see inside</h2>
          <p className="text-[14px] text-fg-2 mt-2">Nine views, each showing a different layer of the network's intelligence.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-8">
            {VIEWS.map((v) => (
              <div key={v.title} className="card p-4 flex gap-3">
                <span className="text-fg-3 mt-0.5"><Icon name={v.icon} size={17} /></span>
                <div>
                  <h3 className="text-[13.5px] font-semibold">{v.title}</h3>
                  <p className="text-[12.5px] text-fg-3 mt-1 leading-relaxed">{v.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-8">
            {TECH.map((b) => <span key={b} className="badge border border-line text-fg-2" style={{ background: 'var(--card)', fontWeight: 500 }}>{b}</span>)}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-5 py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <div className="text-[14px] font-semibold">Poornachandran</div>
          <div className="text-[12.5px] text-fg-3">AI/ML Engineer &amp; Full Stack Developer </div>
        </div>
        <div className="flex gap-2">
          <a className="btn btn-secondary" href="https://github.com/douaaelarif12/5G-TwinAI" target="_blank" rel="noreferrer"><Icon name="github" size={14} />GitHub</a>
          <button type="button" className="btn btn-primary" onClick={onEnter}>Launch dashboard<Icon name="chevronRight" size={14} /></button>
        </div>
      </footer>
    </div>
  );
}
