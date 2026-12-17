# 5G Network Digital Twin — Network Intelligence Platform (dashboard)

React + Vite front-end for the 5G Network Digital Twin. It consumes the existing backend
without any change to the API contract.

## Run

```bash
cd dashboard
npm install          # first time only (no new dependency was added)
npm run dev          # http://localhost:5173 — backend expected on http://localhost:8000
npm run build        # production build in dist/
npm run lint
```

The Vite dev server proxies `/api` and `/ws` to `localhost:8000` (unchanged `vite.config.js`).

## Data sources (unchanged contract)

| Source | Used for |
|---|---|
| `WS /ws/simulation` — `history`, `tick_update`, `replay_end` | All live views (buffer of the last 300 ticks) |
| `GET :8000/api/shap/explanation` (polled every 3 s) | Explainable AI |

Tick fields read: `tick`, `kpis.{total_throughput, mean_latency, handover_count, active_ues}`,
`cells[i].{load_percent, throughput_mbps, latency_ms}`, `ues[].{ue_id, x, y, connected_cell, sinr_db,
throughput_mbps, is_handover, traffic_profile, qos_class}`, `congestion_predictions`, `ppo_actions`,
`anomaly`, `ab_comparison`, `replay`.

Optional fields are detected automatically and only displayed when present:
`kpis.packet_loss` (or `packet_loss_rate/_percent/_pct`), `lstm_predictions` / `xgb_predictions`,
and any extra `ab_comparison.ppo_<metric>` / `rb_<metric>` pair.

## Structure

```
src/
  App.jsx                 shell, hash routing (#/overview …), lazy-loaded pages
  theme/tokens.js         design tokens (dark + light) → CSS variables
  constants.js            thresholds, PPO action space, cell ids
  lib/                    metrics.js (derived KPIs, alerts), format.js
  context/                SimContext (stream store), ThemeContext
  hooks/                  useSimSocket, useShap, useSim, useTicks, useStreamStatus, useHashRoute, …
  components/
    layout/               AppSidebar, AppHeader, AlertsMenu, navigation
    ui/                   MetricCard, ChartCard, StatusBadge, DataTable, Segmented, InfoTip, …
    feedback/             ToastProvider, StreamNotifier, DataGate, StaleBanner
    icons/Icon.jsx        inline SVG icon set
    LandingPage.jsx
  pages/                  Overview, Topology, LiveMonitoring, Analytics, Predictions,
                          Anomaly, Explainability, RLAgent, ABTest
```
