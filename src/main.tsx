import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './components/shop-game.css';

const App = lazy(() => import('./App'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <Suspense fallback={<p role="status">Loading Jyoti’s Clean World…</p>}>
        <App />
      </Suspense>
  </StrictMode>,
);
