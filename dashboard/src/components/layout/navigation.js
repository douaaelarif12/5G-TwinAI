// Every entry maps to a view backed by data the current backend already provides.
export const NAV_GROUPS = [
  {
    label: 'Network',
    items: [
      { id: 'overview', label: 'Overview', icon: 'overview', desc: 'Network health at a glance' },
      { id: 'topology', label: 'Network Topology', icon: 'topology', desc: 'gNodeBs, UEs and coverage' },
      { id: 'live', label: 'Live Monitoring', icon: 'live', desc: 'Real-time stream and events' },
      { id: 'analytics', label: 'Performance Analytics', icon: 'analytics', desc: 'Per-cell KPI analysis' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'predictions', label: 'AI Predictions', icon: 'predictions', desc: 'Congestion forecast (+30 s)' },
      { id: 'anomaly', label: 'Anomaly Detection', icon: 'anomaly', desc: 'IsolationForest monitoring' },
      { id: 'explainability', label: 'Explainable AI', icon: 'explain', desc: 'SHAP feature contributions' },
    ],
  },
  {
    label: 'Optimization',
    items: [
      { id: 'rl', label: 'Reinforcement Learning', icon: 'rl', desc: 'PPO agent decisions' },
      { id: 'abtest', label: 'A/B Testing', icon: 'abtest', desc: 'PPO vs rule-based baseline' },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));
export const NAV_IDS = NAV_ITEMS.map((i) => i.id);
export const findNav = (id) => NAV_ITEMS.find((i) => i.id === id) ?? NAV_ITEMS[0];
