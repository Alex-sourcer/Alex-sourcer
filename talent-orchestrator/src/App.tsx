import { CandidateDrawer } from './components/CandidateDrawer';
import { Layout } from './components/Layout';
import { Welcome } from './components/Welcome';
import { DemoPanel } from './demo/DemoPanel';
import { StoreProvider } from './store/store';
import { UIProvider, useUI } from './store/ui';
import { Calibration } from './views/Calibration';
import { Dashboard } from './views/Dashboard';
import { Discovery } from './views/Discovery';
import { Governance } from './views/Governance';
import { MarketSourcing } from './views/MarketSourcing';
import { RoleIntelligence } from './views/RoleIntelligence';
import { Settings } from './views/Settings';
import { Shortlist } from './views/Shortlist';

function Router() {
  const { view } = useUI();
  switch (view) {
    case 'dashboard':
      return <Dashboard />;
    case 'role':
      return <RoleIntelligence />;
    case 'market':
      return <MarketSourcing />;
    case 'discovery':
      return <Discovery />;
    case 'shortlist':
      return <Shortlist />;
    case 'calibration':
      return <Calibration />;
    case 'governance':
      return <Governance />;
    case 'settings':
      return <Settings />;
  }
}

export default function App() {
  return (
    <StoreProvider>
      <UIProvider>
        <Layout>
          <Router />
        </Layout>
        <CandidateDrawer />
        <DemoPanel />
        <Welcome />
      </UIProvider>
    </StoreProvider>
  );
}
