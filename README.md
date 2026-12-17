<div align="center">

# 5G TwinAI

**Jumeau numérique 5G pour la prévision de congestion et l’optimisation des ressources radio**

Projet académique · **Douaa El Arif** · ENSA El Jadida

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](requirements.txt)
[![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)](dashboard/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![Licence](https://img.shields.io/badge/Licence-MIT-334155)](LICENSE)

[Comprendre le projet](#fonctionnement) · [Voir le tableau de bord](#tableau-de-bord) · [Lancer le projet](#démarrage)

<img src="docs/screenshots/hero.jpg" alt="Vue d’ensemble du tableau de bord 5G TwinAI" width="100%"/>

</div>

## Le projet

**Comment anticiper une congestion sur un réseau 5G avant qu’elle ne se produise ?** 5G TwinAI simule un réseau 5G urbain pour étudier l’évolution de la charge des cellules, prévoir les épisodes de congestion et comparer des stratégies de répartition de la charge.

| Réseau simulé | Jeu de données | Horizon de prévision |
| :---: | :---: | :---: |
| **3 stations de base · 20 utilisateurs** | **10 800 observations · 22 colonnes** | **30 secondes simulées** |

## Ma contribution

J’ai réalisé la **simulation 5G et la génération du jeu de données synthétique**. J’ai travaillé sur la modélisation des cellules et de leurs utilisateurs, la collecte des indicateurs à chaque seconde simulée et la préparation de scénarios de congestion étiquetés. Chaque observation regroupe les indicateurs réseau du tick et la cible binaire `is_congested`.

## Fonctionnement

| Étape | Ce que fait le système |
| --- | --- |
| **Simuler le réseau** | SimPy reproduit la mobilité des utilisateurs, la propagation radio, le SINR et les changements de cellule. |
| **Construire le jeu de données** | Les KPI sont calculés à chaque tick. Les observations sont stockées dans SQLite puis exportées dans [`data/kpi_dataset.csv`](data/kpi_dataset.csv). |
| **Prévoir la congestion** | Un ensemble **LSTM + XGBoost** exploite les 10 derniers ticks pour estimer le risque de congestion 30 ticks plus tard. Le partage chronologique permet d’évaluer les modèles sur une période ultérieure à celle de l’entraînement. |
| **Analyser les signaux** | **Isolation Forest** détecte les anomalies. **SHAP** montre quels indicateurs contribuent aux prédictions de XGBoost. |
| **Comparer les stratégies** | Un agent **PPO** teste des décisions de changement de cellule pour répartir la charge dans la simulation. Une stratégie à règles sert de référence. |

## Tableau de bord

<table>
<tr>
<td width="50%"><img src="docs/screenshots/topology.jpg" alt="Carte des stations de base et des utilisateurs simulés"/><br/><b>Topologie 5G</b> · Cellules, utilisateurs et associations radio.</td>
<td width="50%"><img src="docs/screenshots/predictions.jpg" alt="Écran de prévision de congestion"/><br/><b>Prévision</b> · Risque de congestion et évolution de la charge simulée.</td>
</tr>
<tr>
<td><img src="docs/screenshots/live.jpg" alt="Courbes des indicateurs réseau au fil de la simulation"/><br/><b>Suivi réseau</b> · Indicateurs et événements au fil de la simulation.</td>
<td><img src="docs/screenshots/rl.jpg" alt="Actions et récompenses de l’agent PPO"/><br/><b>Optimisation</b> · Décisions et récompenses de l’agent PPO.</td>
</tr>
</table>

<details>
<summary><b>Voir les autres captures et les schémas</b></summary>

| | |
| --- | --- |
| ![Écran d’accueil](docs/screenshots/landing.jpg) **Accueil** | ![Vue d’ensemble](docs/screenshots/overview.jpg) **Vue d’ensemble** |
| ![Inspecteur de topologie](docs/screenshots/topology-inspector.jpg) **Inspecteur de topologie** | ![Analyse de performance](docs/screenshots/analytics.jpg) **Analyse de performance** |
| ![Détail d’une prévision](docs/screenshots/prediction-detail.jpg) **Détail d’une prévision** | ![Historique des anomalies](docs/screenshots/anomaly.jpg) **Détection des anomalies** |
| ![Explication SHAP](docs/screenshots/explainability.jpg) **Explication SHAP** | ![Comparaison des stratégies](docs/screenshots/abtest.jpg) **Comparaison PPO et règles** |
| ![Liste des alertes](docs/screenshots/alerts-menu.jpg) **Alertes** | ![Affichage mobile](docs/screenshots/mobile.jpg) **Version mobile** |
| ![Thème clair](docs/screenshots/light.jpg) **Thème clair** | ![Suivi hors ligne](docs/screenshots/offline-live.jpg) **Suivi hors ligne** |
| ![État sans données](docs/screenshots/empty-state.jpg) **État sans données** | ![Architecture du tableau de bord](docs/screenshots/dashboard-architecture.png) **Architecture du tableau de bord** |
| ![Flux de données du tableau de bord](docs/screenshots/dashboard-data-flow.png) **Flux de données** | |

</details>

Les captures montrent le tableau de bord alimenté par un flux de test. Les valeurs affichées sont illustratives.

## Résultats

Les modèles ont été évalués sur une période de test du **jeu de données simulé**. [Voir le rapport d’évaluation](reports/phase4_results.json).

| Modèle | F1 | AUC-ROC | Précision | Rappel |
| --- | ---: | ---: | ---: | ---: |
| LSTM | 0,829 | 0,976 | 0,993 | 0,711 |
| XGBoost | 0,859 | 0,958 | 0,902 | 0,821 |
| **Ensemble** | **0,871** | **0,984** | **1,000** | **0,771** |

Sur ce test, l’ensemble a détecté **155 des 201 cas de congestion**, avec **zéro faux positif**. XGBoost seul a détecté **165 cas**, avec **18 faux positifs**.

## Structure du projet

| Dossier | Rôle |
| --- | --- |
| [`simulation/`](simulation/) | Modélisation du réseau, mobilité et canal radio. |
| [`kpi/`](kpi/) | Calcul des indicateurs, stockage et export des observations. |
| [`data/`](data/) et [`reports/`](reports/) | Jeu de données synthétique et résultats des expérimentations. |
| [`ml/`](ml/) et [`models/`](models/) | Prétraitement, modèles entraînés, prédiction et analyse des anomalies. |
| [`optimizer/`](optimizer/) | Environnement de simulation, agent PPO et stratégie à règles. |
| [`dashboard/`](dashboard/) | Interface React et visualisation des données. |

## Démarrage

Avec Git et Docker Compose installés, lance les commandes suivantes.

```bash
git clone https://github.com/douaaelarif12/5G-TwinAI.git
cd 5G-TwinAI
docker compose up --build
```

Ouvre ensuite le [tableau de bord](http://localhost).

## Origine et licence

5G TwinAI s’appuie sur le projet open source [5G Digital Twin](https://github.com/poornachandran2006/5G_Digital_Twin). Le dépôt est distribué sous [licence MIT](LICENSE).
