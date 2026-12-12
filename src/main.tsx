import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MaintenancePage } from './components/MaintenancePage';
import './styles.css';

// Keep the game and its services unloaded while maintenance mode is active.
const maintenanceMode = import.meta.env.VITE_MAINTENANCE_MODE !== 'false';
const App = lazy(() => import('./App'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {maintenanceMode ? <MaintenancePage /> : (
      <Suspense fallback={<p role="status">Loading Jyoti’s Clean World…</p>}>
        <App />
      </Suspense>
    )}
  </StrictMode>,
);
