import { Suspense, lazy, useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { SimProvider } from './context/SimContext';
import { useSimSocket } from './hooks/useSimSocket';
import { useHashRoute, hasHashRoute } from './hooks/useHashRoute';
import ToastProvider from './components/feedback/ToastProvider';
import StreamNotifier from './components/feedback/StreamNotifier';
import StaleBanner from './components/feedback/StaleBanner';
import LandingPage from './components/LandingPage';
import AppSidebar from './components/layout/AppSidebar';
import AppHeader from './components/layout/AppHeader';
import { NAV_IDS } from './components/layout/navigation';
import LoadingSkeleton from './components/ui/LoadingSkeleton';
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const TopologyPage = lazy(() => import('./pages/TopologyPage'));
const LiveMonitoringPage = lazy(() => import('./pages/LiveMonitoringPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const PredictionsPage = lazy(() => import('./pages/PredictionsPage'));
const AnomalyPage = lazy(() => import('./pages/AnomalyPage'));
const ExplainabilityPage = lazy(() => import('./pages/ExplainabilityPage'));
const RLAgentPage = lazy(() => import('./pages/RLAgentPage'));
const ABTestPage = lazy(() => import('./pages/ABTestPage'));

const PAGES = {
  overview: OverviewPage,
  topology: TopologyPage,
  live: LiveMonitoringPage,
  analytics: AnalyticsPage,
  predictions: PredictionsPage,
  anomaly: AnomalyPage,
  explainability: ExplainabilityPage,
  rl: RLAgentPage,
  abtest: ABTestPage,
};

const COLLAPSE_KEY = '5g-sidebar-collapsed';

function DashboardShell({ onExit }) {
  useSimSocket();
  const [active, navigate] = useHashRoute(NAV_IDS, 'overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch { /* ignore */ }
  }, [collapsed]);

  const Page = PAGES[active] ?? OverviewPage;

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      <StreamNotifier />
      <AppSidebar
        active={active}
        onNavigate={navigate}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onExit={onExit}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <AppHeader active={active} onMenu={() => setMobileOpen(true)} onNavigate={navigate} />
        <main className="flex-1 min-w-0 px-3 sm:px-5 lg:px-6 py-5 flex flex-col gap-4 max-w-[1680px] w-full mx-auto">
          <StaleBanner />
          <div key={active} className="animate-page flex flex-col gap-4 min-w-0">
            <Suspense fallback={<LoadingSkeleton />}>
              <Page onNavigate={navigate} />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

function Dashboard({ onExit }) {
  return (
    <SimProvider>
      <ToastProvider>
        <DashboardShell onExit={onExit} />
      </ToastProvider>
    </SimProvider>
  );
}

export default function App() {
  // A deep link (e.g. #/topology) opens the dashboard directly; otherwise the landing page is shown first.
  const [entered, setEntered] = useState(hasHashRoute);

  const exit = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setEntered(false);
  };

  return (
    <ThemeProvider>
      {entered ? <Dashboard onExit={exit} /> : <LandingPage onEnter={() => setEntered(true)} />}
    </ThemeProvider>
  );
}
