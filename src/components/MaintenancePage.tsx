import { useEffect } from 'react';
import './MaintenancePage.css';

export function MaintenancePage() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Under maintenance | Jyoti’s Clean World';
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <div className="maintenance-page">
      <header className="maintenance-brand">
        <img src="/icon.svg" alt="" width="36" height="36" />
        <span>Jyoti’s Clean World</span>
      </header>

      <main className="maintenance-main" aria-labelledby="maintenance-title">
        <div className="maintenance-art">
          <div className="maintenance-art-frame">
            <img
              src="/assets/landing-hero.jpg"
              alt="Jyoti and Mum sorting waste together"
              width="360"
              height="220"
            />
          </div>
          <span className="maintenance-art-note">Small steps. A cleaner world.</span>
        </div>
        <p className="maintenance-status">
          <span aria-hidden="true" />
          Under maintenance
        </p>
        <h1 id="maintenance-title">We’re tidying<br />things up.</h1>
        <p className="maintenance-description">
          Jyoti’s Clean World is taking a short break for maintenance.
          We’ll be back with more waste-sorting adventures soon.
        </p>
        <button
          className="maintenance-refresh"
          type="button"
          onClick={() => window.location.reload()}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M20 7v5h-5M19.3 12a7.5 7.5 0 1 0-1.8 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Check again
        </button>
        <p className="maintenance-thanks">Thanks for your patience and for caring for our planet.</p>
      </main>

      <footer className="maintenance-footer">A little care today. A greener tomorrow.</footer>
    </div>
  );
}
