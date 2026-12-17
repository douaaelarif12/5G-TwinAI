<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0B1A33,50:2563EB,100:06B6D4&height=140&section=header&text=5G%20Network%20Digital%20Twin&fontSize=38&fontColor=ffffff&fontAlignY=38&desc=Network%20Intelligence%20Platform%20%E2%80%A2%20ML%20Congestion%20Forecasting%20%E2%80%A2%20RL%20Optimization&descSize=14&descAlignY=62" />

<p>
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white"/>
  <img src="https://img.shields.io/badge/PyTorch-LSTM-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white"/>
  <img src="https://img.shields.io/badge/XGBoost-Ensemble-189FDD?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Stable--Baselines3-PPO-8B5CF6?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/FastAPI-WebSocket-009688?style=for-the-badge&logo=fastapi&logoColor=white"/>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black"/>
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white"/>
</p>

<p>
  <img src="https://img.shields.io/badge/Ensemble%20AUC--ROC-0.984-22C55E?style=flat-square"/>
  <img src="https://img.shields.io/badge/F1-0.871-22C55E?style=flat-square"/>
  <img src="https://img.shields.io/badge/Precision-1.000-22C55E?style=flat-square"/>
  <img src="https://img.shields.io/badge/Forecast%20horizon-30%20s-3B82F6?style=flat-square"/>
  <img src="https://img.shields.io/badge/PPO-200K%20steps-8B5CF6?style=flat-square"/>
  <img src="https://img.shields.io/badge/Dashboard-9%20views-06B6D4?style=flat-square"/>
  <img src="https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square"/>
</p>

**A software-only digital twin of an urban 5G network — from radio physics to AI decisions, streamed live to an operations-grade dashboard.**

**Academic project showcased by Douaa El Arif**

<sub>Physics-based simulation → real-time KPIs → LSTM + XGBoost congestion forecasting → IsolationForest anomaly detection → SHAP explainability → PPO load balancing → Network Intelligence Platform</sub>

<br/>

| **3** gNodeBs | **20** mobile UEs | **30 s** early warning | **0.984** AUC-ROC | **200K** PPO steps | **9** dashboard views |
|:---:|:---:|:---:|:---:|:---:|:---:|
| 3.5 GHz · n78 | Random Waypoint | Ahead of congestion | Offline test set | Stable-Baselines3 | NOC-grade UI |

<br/>

<img src="docs/screenshots/hero.jpg" alt="Network Intelligence Platform — overview" width="100%"/>

</div>

---

## Table of contents

1. [Overview](#overview)
2. [My contribution](#my-contribution)
3. [System architecture](#system-architecture)
4. [Real-time data flow](#real-time-data-flow)
5. [Network Intelligence Platform (dashboard)](#network-intelligence-platform-dashboard)
6. [Machine learning](#machine-learning)
7. [Reinforcement learning](#reinforcement-learning)
8. [Simulation and 5G physics](#simulation-and-5g-physics)
9. [Results](#results)
10. [Tech stack](#tech-stack)
11. [Project structure](#project-structure)
12. [API reference](#api-reference)
13. [Getting started](#getting-started)
14. [Roadmap](#roadmap)
15. [Credits and license](#credits-and-license)

---

## Overview

A **digital twin** is a live software replica of a physical system. Telecom operators use them to model, predict and optimise networks without touching hardware. This project builds every layer of such a system for 5G:

| Physical network | Digital twin |
|---|---|
| 3 base stations in a city | 3 simulated gNodeBs at fixed positions, 43 dBm, 100 PRBs each |
| Users moving through the city | 20 UEs with Random Waypoint mobility and 3GPP 5QI traffic profiles |
| Radio propagation | 3GPP TR 38.901 UMa path loss at 3.5 GHz, SINR from first principles |
| Operators watching a NOC | Network Intelligence Platform streaming one tick per second |
| Anticipating congestion | LSTM + XGBoost ensemble forecasting 30 seconds ahead |
| Rebalancing traffic | PPO agent choosing handover actions, benchmarked against a rule-based policy |

**Why it stands out**

- **Grounded in standards** — 3GPP TR 38.901 propagation, TS 23.501 QoS classes, hysteresis-based handover.
- **End-to-end ML pipeline** — feature engineering, sequence buffering, ensemble inference in the live loop.
- **Trustworthy alerts** — ensemble precision of 1.000 on the test set: no false congestion alarm.
- **Explainable** — SHAP shows which features drive each prediction.
- **Measured, not claimed** — the RL agent is compared live with a hand-coded baseline on every tick.
- **Operations-ready** — Prometheus metrics, historical replay, Docker deployment.

---

## My contribution

This repository extends the open-source [5G Digital Twin](https://github.com/poornachandran2006/5G_Digital_Twin) by Poornachandran (simulation engine, ML models, PPO agent, FastAPI backend). My work as an AI/ML engineer focused on making the system's intelligence **observable, explainable and usable**:

| Area | What I delivered |
|---|---|
| **Network Intelligence Platform** | Complete redesign of the React dashboard: 8 panels → 9 views, collapsible navigation, deep links, alerts centre |
| **AI observability** | Forecast-vs-reality timeline aligned to the 30 s horizon, probability heatmap, anomaly history with network context, SHAP diverging chart, PPO decision timeline and "action by load level" analysis |
| **Experiment analysis** | A/B view with cumulative reward advantage, decision-agreement matrix and fact-based experimental summary |
| **Data integrity** | No fabricated values: offline and stalled states freeze the data and say so; unavailable metrics are labelled, optional backend fields auto-activate |
| **Engineering quality** | Design-token system (dark/light), reusable component library, code-split bundle (669 kB → 334 kB largest chunk), lint-clean, 38 automated UI checks across 4 screen sizes |
| **Scope discipline** | Zero backend change, zero new dependency, API contract preserved |

---

## System architecture

Five layers, each with a single responsibility:

```
┌──────────────────────────────────────────────────────────────────────┐
│  SIMULATION    engine.py · gnb.py · ue.py · channel.py               │
│                SimPy loop, 1 s ticks · 3 gNBs · 20 UEs · NumPy SINR  │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ per-tick network state
┌───────────────────────────────▼──────────────────────────────────────┐
│  KPI           calculator.py · data_generator.py · storage.py        │
│                load · throughput · latency · handovers · SQLite      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ 10,800-row labelled dataset
┌───────────────────────────────▼──────────────────────────────────────┐
│  ML            LSTM (10 × 18) + XGBoost (300 trees) → 0.6 / 0.4      │
│                IsolationForest · SHAP explainer                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ congestion probability · anomaly score
┌───────────────────────────────▼──────────────────────────────────────┐
│  OPTIMIZER     Gymnasium env (obs 9, Discrete(4)) · PPO · rule-based │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ actions · rewards
┌───────────────────────────────▼──────────────────────────────────────┐
│  API + UI      FastAPI: WebSocket · REST · Prometheus · Replay       │
│                Network Intelligence Platform (React 19 · Vite 8)     │
└──────────────────────────────────────────────────────────────────────┘
```

**Dashboard architecture** — one stream, one store, one metrics module, many views:

<p align="center"><img src="docs/screenshots/dashboard-architecture.png" alt="Dashboard architecture" width="85%"/></p>

---

## Real-time data flow

Every second:

```
Tick N
 ├─ Simulation   UEs move (≤ 3 m/s) · SINR for every UE↔gNB pair · handover if neighbour > serving + 3 dB
 ├─ KPIs         load = PRBs / 100 · throughput = Σ UE · latency = 15 + 85 × load
 ├─ ML           10-tick buffer → LSTM + XGBoost → P = 0.6·P_lstm + 0.4·P_xgb · IsolationForest score
 ├─ RL           PPO and rule-based agents act on the same 9-dim state · both rewards logged
 └─ Broadcast    JSON over WebSocket → dashboard updates every view
```

<details>
<summary><b>WebSocket tick payload</b></summary>

```json
{
  "tick": 1432,
  "cells": [{ "cell_id": 0, "load_percent": 0.49, "throughput_mbps": 437.11, "latency_ms": 56.65 }],
  "ues": [{ "ue_id": 3, "x": 208.0, "y": 317.0, "connected_cell": 0, "sinr_db": 7.96,
            "throughput_mbps": 57.19, "is_handover": false, "traffic_profile": "Gaming", "qos_class": 3 }],
  "kpis": { "total_throughput": 1456.03, "mean_latency": 31.2, "handover_count": 0, "active_ues": 20 },
  "congestion_predictions": { "0": 0.12, "1": 0.08, "2": 0.31 },
  "ppo_actions": { "0": 2, "1": 0, "2": 0 },
  "anomaly": { "anomaly_score": 0.3852, "is_anomaly": false, "severity": "normal" },
  "ab_comparison": { "tick": 1432, "ppo_action": 0, "ppo_reward": 0.6, "rb_action": 1, "rb_reward": 0.3 }
}
```
</details>

---

## Network Intelligence Platform (dashboard)

A NOC-inspired interface where each view answers one operational question. Dark and light themes, responsive from 390 px to wide screens, each view addressable by URL (`#/topology`).

<table>
<tr>
<td width="50%"><img src="docs/screenshots/overview.jpg" alt="Overview"/><br/><b>Overview</b> — Is the network healthy? 8 KPI cards with sparklines, network health from load, forecast and anomaly signals, per-cell utilisation.</td>
<td width="50%"><img src="docs/screenshots/topology.jpg" alt="Topology"/><br/><b>Network Topology</b> — Where is the pressure? Live map of gNodeBs, UEs, coverage and links; click any node to inspect it.</td>
</tr>
<tr>
<td><img src="docs/screenshots/live.jpg" alt="Live monitoring"/><br/><b>Live Monitoring</b> — Seven real-time charts, event stream of handovers and threshold crossings, freeze-view control.</td>
<td><img src="docs/screenshots/analytics.jpg" alt="Analytics"/><br/><b>Performance Analytics</b> — Per-cell time series with zoom, min/mean/P95/max statistics, distributions, load-vs-latency correlation.</td>
</tr>
<tr>
<td><img src="docs/screenshots/predictions.jpg" alt="AI predictions"/><br/><b>AI Predictions</b> — Which cell congests in 30 s? Forecasts plotted at their target time next to measured load.</td>
<td><img src="docs/screenshots/anomaly.jpg" alt="Anomaly detection"/><br/><b>Anomaly Detection</b> — Score gauge, flagged-tick timeline, detection history with network state at each event.</td>
</tr>
<tr>
<td><img src="docs/screenshots/explainability.jpg" alt="Explainable AI"/><br/><b>Explainable AI</b> — Why does the model predict congestion? Diverging SHAP contributions and feature values.</td>
<td><img src="docs/screenshots/rl.jpg" alt="Reinforcement learning"/><br/><b>Reinforcement Learning</b> — What does the agent decide? Observed state, chosen action per cell, rewards, policy by load level.</td>
</tr>
<tr>
<td><img src="docs/screenshots/abtest.jpg" alt="A/B testing"/><br/><b>A/B Testing</b> — Does RL beat rules? Reward comparison, cumulative advantage, decision-agreement matrix.</td>
<td><img src="docs/screenshots/mobile.jpg" alt="Mobile"/><br/><b>Responsive</b> — Full experience on tablet and phone, with a navigation drawer.</td>
</tr>
</table>

### Additional dashboard screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/dashboard-data-flow.png" alt="Dashboard data flow"/><br/><b>Dashboard data flow</b></td>
<td width="50%"><img src="docs/screenshots/prediction-detail.jpg" alt="Prediction detail"/><br/><b>Prediction detail</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/alerts-menu.jpg" alt="Alerts menu"/><br/><b>Alerts menu</b></td>
<td width="50%"><img src="docs/screenshots/empty-state.jpg" alt="Dashboard empty state"/><br/><b>Dashboard empty state</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/landing.jpg" alt="Landing page"/><br/><b>Landing page</b></td>
<td width="50%"><img src="docs/screenshots/topology-inspector.jpg" alt="Topology inspector"/><br/><b>Topology inspector</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/light.jpg" alt="Light theme"/><br/><b>Light theme</b></td>
<td width="50%"><img src="docs/screenshots/offline-live.jpg" alt="Live monitoring during a disconnection"/><br/><b>Live monitoring during a disconnection</b></td>
</tr>
</table>

<sub>Screenshots captured with a test stream that reproduces the backend message format; values are illustrative.</sub>

**Design principles**

- **Data honesty** — when the stream drops, values freeze and an offline banner is shown; nothing is extrapolated.
- **Colour means status** — green / amber / red for thresholds (load 70 % / 90 %, latency 50 / 80 ms); one fixed colour per cell.
- **Single source of truth** — one 300-tick store and one metrics module feed every view, so numbers never disagree.
- **Forward-compatible** — optional fields (`kpis.packet_loss`, separate LSTM/XGBoost outputs, extra A/B metrics) appear automatically when the backend sends them.

---

## Machine learning

### Features (18)

Per-cell load, throughput, UE count and average SINR (×3 cells), system throughput, SINR and latency, handover count and rate, packet-loss rate.

### Models

| Component | Configuration | Role |
|---|---|---|
| **LSTM** (PyTorch) | input 10 × 18 · 2 layers · hidden 64 · dropout 0.3 | Captures load *trajectories*: 60 % and rising ≠ 60 % and recovering |
| **XGBoost** | 300 trees · depth 6 · lr 0.05 · `scale_pos_weight` 7.3 | Captures sharp threshold interactions (high load AND many UEs) |
| **Ensemble** | `P = 0.6 · P_lstm + 0.4 · P_xgb` | Temporal awareness + threshold precision |
| **IsolationForest** | 100 estimators · contamination 0.05 | Unsupervised: flags failure modes never seen in training |
| **SHAP** | XGBoost explainer | Per-feature contribution to each prediction |

### Why precision matters most

In a NOC, a false alarm triggers investigations and unnecessary handovers that degrade service. With **precision = 1.000**, every congestion alarm on the test set was real; the **0.771 recall** is acceptable for a proactive layer backed by reactive monitoring.

---

## Reinforcement learning

**Environment** — custom Gymnasium env. Observation (9): load, congestion probability and UE ratio for each cell. Actions — `Discrete(4)`:

| ID | Action | Effect |
|:-:|---|---|
| 0 | NoOp | Network healthy, no intervention |
| 1 | LoadBalance | Soft handover from the busiest to the least-loaded cell |
| 2 | MassBalance | Aggressive rebalancing across all cells |
| 3 | EmergencyHandover | Hard handover for critical overload |

**Reward**

```python
reward = Σ_cells (+0.2 if load < 0.70 else -0.5 if load < 0.90 else -1.0)
reward += max(0, 0.1 - std(loads))      # balance bonus
reward  = clip(reward, -1, 1)
```

**Training** — PPO (Stable-Baselines3), MlpPolicy 2 × 64, 200,000 steps, lr 3e-4, clip 0.2.

**Evaluation** — on every tick the rule-based baseline acts in shadow mode on the same state and is scored with the same reward. The dashboard reports win rate, cumulative advantage and decision agreement.

---

## Simulation and 5G physics

| Parameter | Value |
|---|---|
| Grid | 1,000 m × 1,000 m, urban |
| gNodeBs | (200, 500) · (500, 200) · (800, 700) m — 43 dBm TX, 15 dB antenna gain, 100 PRBs |
| Carrier | 3.5 GHz (5G NR n78) |
| Path loss | `PL = 20·log10(d) + 20·log10(f) + 92.4 + 10·α·log10(d/1000)`, α = 3.5 |
| Noise | −104 dBm (kTB over 20 MHz + 3 dB noise figure) |
| SINR | P_rx(serving) / (noise + Σ interference), clipped to [−6, +30] dB |
| Handover | Neighbour SINR > serving + 3 dB (hysteresis) |
| Duration | 10,800 ticks of 1 s (3 hours) |

| Traffic profile | 5QI | Demand | Share |
|---|:-:|---|:-:|
| Video streaming | 2 | 10–20 Mbps | 35 % |
| Gaming | 3 | 4–10 Mbps | 30 % |
| IoT sensor | 5 | 0.1–1 Mbps | 20 % |
| VoIP | 1 | 0.5–2 Mbps | 15 % |

---

## Results

| Model | F1 | AUC-ROC | Precision | Recall |
|---|:-:|:-:|:-:|:-:|
| LSTM | 0.829 | — | — | — |
| XGBoost | 0.847 | 0.971 | — | — |
| **Ensemble** | **0.871** | **0.984** | **1.000** | **0.771** |

Dataset: 10,800 rows × 22 columns, 88 % normal / 12 % congested, with injected warning (70–90 %) and critical (90–100 %) events.

---

## Tech stack

| Layer | Technologies |
|---|---|
| Simulation | Python 3.11, SimPy 4.1, NumPy |
| Machine learning | PyTorch, XGBoost, scikit-learn, SHAP |
| Reinforcement learning | Stable-Baselines3, Gymnasium |
| Backend | FastAPI, Uvicorn, WebSocket, prometheus-client, SQLite |
| Frontend | React 19, Vite 8, Tailwind CSS 3, Recharts 3, SVG |
| DevOps | Docker, Docker Compose, NGINX, AWS EC2 |
| Quality | pytest (24 backend tests), ESLint, Playwright UI checks |

---

## Project structure

```
5G_Digital_Twin/
├── config.py                 Global constants
├── simulation/               SimPy engine, gNB, UE, channel, mobility
├── kpi/                      KPI calculator, dataset generator, SQLite storage
├── ml/                       LSTM, XGBoost, ensemble, preprocessing, anomaly, SHAP
├── optimizer/                Gymnasium env, PPO agent, rule-based baseline
├── api/                      FastAPI app (WebSocket, REST, Prometheus, replay)
├── dashboard/                Network Intelligence Platform
│   └── src/
│       ├── App.jsx           Shell, hash routing, lazy-loaded pages
│       ├── theme/            Design tokens (dark + light)
│       ├── context/ hooks/   Stream store, WebSocket, SHAP, theme, routing
│       ├── lib/              Derived KPIs, status levels, alert detection
│       ├── components/       layout · ui · feedback · icons
│       └── pages/            Overview, Topology, Live, Analytics, Predictions,
│                             Anomaly, Explainability, RL Agent, A/B Testing
├── models/                   lstm_best.pt · xgboost_model.json · scaler.pkl · ppo_agent.zip · anomaly_detector.pkl
├── data/                     kpi_dataset.csv
├── scripts/                  Training scripts
├── tests/                    Backend unit tests
└── docs/                     Screenshots and diagrams
```

---

## API reference

| Method | Endpoint | Description |
|---|---|---|
| `WS` | `/ws/simulation` | Live tick stream (history on connect, then 1 tick/s) |
| `GET` | `/health` · `/api/status` | Health and simulation status |
| `POST` | `/api/simulation/start` · `/stop` | Control the simulation loop |
| `GET` | `/api/history?limit=100` | Recent ticks |
| `GET` | `/api/kpis/summary` · `/api/cells/{id}/metrics` | KPI aggregates and per-cell history |
| `GET` | `/api/shap/explanation` | Feature contributions |
| `GET` | `/api/anomaly/current` · `/history` | Anomaly scores |
| `GET` | `/api/ab/history` · `/api/ab/summary` | A/B comparison |
| `POST` | `/api/predict` | KPI snapshot → congestion probabilities (model as a service) |
| `POST` | `/api/agent/action` | 9-dim state → PPO and rule-based actions |
| `GET` | `/metrics` | Prometheus endpoint (11 gauges) |
| `POST/GET` | `/api/replay/*` | Record, play (1×–8×), stop, status |

<details>
<summary><b>Example — <code>POST /api/predict</code></b></summary>

```bash
curl -X POST http://localhost:8000/api/predict -H "Content-Type: application/json" \
  -d '{"cell0_load":0.85,"cell1_load":0.40,"cell2_load":0.30,
       "cell0_throughput":200,"cell1_throughput":400,"cell2_throughput":300,
       "cell0_ue_count":9,"cell1_ue_count":6,"cell2_ue_count":5}'
```

```json
{
  "system_congestion_probability": 0.3412,
  "cell_congestion_probabilities": { "0": 0.5613, "1": 0.2641, "2": 0.1981 },
  "prediction_horizon_ticks": 30,
  "model": "lstm_xgboost_ensemble_0.6_0.4"
}
```
</details>

---

## Getting started

**Prerequisites** — Python 3.11+, Node.js 18+, Git.

```bash
# 1. Clone
git clone https://github.com/<your-username>/5G_Digital_Twin.git
cd 5G_Digital_Twin

# 2. Backend dependencies
pip install -r requirements.txt

# 3. Dashboard dependencies
cd dashboard && npm install && cd ..
```

Trained artifacts must be in `models/`. To regenerate them:

```bash
python -m kpi.data_generator
python -m ml.train
python scripts/train_anomaly_detector.py
python scripts/train_rl_agent.py        # ~10 min on CPU
```

**Run**

```bash
# Terminal 1 — backend (http://localhost:8000, docs at /docs)
cd api && python run.py

# Terminal 2 — dashboard (http://localhost:5173)
cd dashboard && npm run dev
```

---

## Roadmap

- [ ] Stream individual LSTM and XGBoost outputs to compare models live
- [ ] Expose packet loss in the tick KPIs (dashboard support already built)
- [ ] Simulate the baseline's network effect for a full KPI-level A/B comparison
- [ ] Publish PPO training metrics and episode boundaries through the API
- [ ] Grafana dashboards on top of the Prometheus endpoint
- [ ] Scale the simulation to more cells and UEs

---

## Credits and license

- **Original project** — [5G Digital Twin](https://github.com/poornachandran2006/5G_Digital_Twin) by **Poornachandran**: simulation engine, KPI pipeline, ML models, PPO agent and FastAPI backend.

Released under the **MIT License**. Keep the original copyright notice in `LICENSE`.
