import { JoinProgrammeButton, RegistrationProvider } from './components/RegistrationExperience';
import { NarrationStatus } from './components/NarrationStatus';
import { EnglishNarrationSamples } from './components/EnglishNarrationSamples';
import { HindiVoiceTest } from './components/HindiVoiceTest';
import { LanguageToggle } from './components/LanguageToggle';
import { welcomeLine } from './game/welcome';
import { useEffect, useMemo, useState } from 'react';
import { binScheme, classificationSource } from './data/bins';
import { useGameStore } from './state/gameStore';
import { chapters } from './data/chapters';
import { wasteItems } from './data/wasteItems';
import { CompletionCelebration } from './components/CompletionCelebration';
import { ChapterSelect } from './components/ChapterSelect';
import { GameScreen } from './components/GameScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { audioController } from './game/audio';

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function App() {
  return <RegistrationProvider><GameApp /></RegistrationProvider>;
}

function GameApp() {
  const screen = useGameStore((state) => state.screen);
  const hydrate = useGameStore((state) => state.hydrate);
  const startNew = useGameStore((state) => state.startNew);
  const continueGame = useGameStore((state) => state.continueGame);
  const saveAvailable = useGameStore((state) => state.saveAvailable);
  const settings = useGameStore((state) => state.settings);
  const resetProgress = useGameStore((state) => state.resetProgress);
  const completedChapters = useGameStore((state) => state.completedChapters);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const webglAvailable = useMemo(hasWebGL, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (screen === 'title') {
    return (
      <main className="app-shell title-shell student-home">
        <section className="title-scene refreshed-hero" aria-labelledby="game-title">
          <div className="title-copy">
            <span className="eyebrow-pill">Our goal for 2029: a cleaner South Delhi</span>
            <p className="hero-brand">Jyoti’s Clean World</p>
            <h1 id="game-title">Learn to sort waste at school. <span>Show your family how.</span></h1>
            <p className="title-desc">
              Join Jyoti for six short adventures in the kitchen, school courtyard and neighbourhood. Then teach someone a sorting trick you learned.
            </p>
            <p className="learning-summary">{chapters.length} chapters · {wasteItems.length} everyday items · 4 kinds of waste</p>
            <div className="title-actions">
              <button
                type="button"
                className="lets-play-button"
                aria-label="Play with Jyoti"
                onClick={() => {
                  window.dispatchEvent(new Event('stop-hindi-direct-test'));
                  audioController.unlock();
                  audioController.say(welcomeLine(settings.language), settings);
                  startNew();
                }}
              >
                <span className="play-icon" aria-hidden="true">▶</span>
                <span>Play with Jyoti</span>
              </button>

              {saveAvailable && (
                <button
                  type="button"
                  className="continue-button"
                  onClick={() => {
                    window.dispatchEvent(new Event('stop-hindi-direct-test'));
                  audioController.unlock();
                    continueGame();
                    audioController.say(welcomeLine(useGameStore.getState().settings.language), useGameStore.getState().settings);
                  }}
                >
                  Continue
                </button>
              )}

              <button
                type="button"
                className="settings-entry-button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Game settings"
              >
                <span className="gear-icon">⚙</span>
                <span>Settings</span>
              </button>
            </div>
            <JoinProgrammeButton />
            <div className="landing-language">
              <span>Choose your narration language / अपनी भाषा चुनें</span>
              <LanguageToggle />
              <button type="button" className="secondary-button" onClick={() => {
                window.dispatchEvent(new Event('stop-hindi-direct-test'));
                  audioController.unlock();
                audioController.say(welcomeLine(settings.language), settings, true);
              }}>{settings.language === 'hi' ? 'आवाज़ सुनें' : 'Preview voice'}</button>
              <p lang={settings.language}>{welcomeLine(settings.language).text}</p>
            </div>
            <details className="hero-voice-options">
              <summary>More voice options</summary>
              <HindiVoiceTest />
            </details>
          </div>

          <div className="hero-lesson-group">
          <div className="title-hero-frame">
            <img
              src="/assets/landing-hero.jpg"
              alt="Jyoti and Mum happily sorting kitchen waste into green wet and blue dry bins"
              className="hero-image"
              loading="eager"
            />
          </div>
          <aside className="breakfast-lesson" aria-labelledby="breakfast-title">
            <h2 id="breakfast-title">Where does your breakfast waste go?</h2>
            <div className="breakfast-story-icons" aria-hidden="true"><span className="breakfast-item-icon">🍌</span><span className="breakfast-item-icon">📦</span></div>
            <ol className="breakfast-story">
              <li>
                <h3>At breakfast</h3>
                <p>Jyoti puts her banana peel in the <strong className="lesson-wet">wet-waste bin</strong> and her clean cardboard box in the <strong className="lesson-dry">dry-waste bin</strong>.</p>
              </li>
              <li>
                <h3>Why keep them apart?</h3>
                <p>Food scraps can make cardboard soggy and harder to recycle. A banana peel can become compost, and a clean, dry box can be recycled.</p>
              </li>
              <li>
                <h3>At collection time</h3>
                <p>Jyoti and her family hand over the wet and dry waste separately.</p>
              </li>
            </ol>
          </aside>
          </div>
          <section className="family-activity" aria-labelledby="family-activity-title">
            <h2 id="family-activity-title">Teach someone in two minutes</h2>
            <ol>
              <li><strong>Pick two things.</strong> At school or at home, point to a fruit peel and a clean sheet of paper.</li>
              <li><strong>Let them choose.</strong> Ask a classmate or someone at home, “Which bin would you choose for each one?”</li>
              <li><strong>Ask why.</strong> “What happens to the paper if it gets wet?” Take turns explaining your answer.</li>
            </ol>
          </section>
        </section>

        <section className="landing-bins" aria-labelledby="landing-bins-title">
          <div className="landing-bins-heading">
            <h2 id="landing-bins-title">Meet the four bins</h2>
            <p>Your sorting guide for this adventure</p>
          </div>
          <div className="landing-bin-grid">
            {binScheme.map((bin) => (
              <article className="landing-bin-card" key={bin.id}>
                <svg className="landing-bin-icon" viewBox="0 0 56 64" aria-hidden="true">
                  <path d="M11 17h34l-3 42H14z" fill={bin.color} stroke="#173b2d" strokeOpacity=".18" strokeWidth="2" />
                  <rect x="7" y="10" width="42" height="8" rx="3" fill={bin.color} />
                  <path d="M22 10V6h12v4" fill="none" stroke={bin.color} strokeWidth="4" />
                  <rect x="19" y="28" width="18" height="20" rx="4" fill="white" />
                  <text x="28" y="42" textAnchor="middle" fontSize="12" fontWeight="800" fill="#173b2d">{bin.symbol}</text>
                </svg>
                <div>
                  <span className="landing-bin-color">{bin.colorName} bin</span>
                  <h3>{bin.shortLabel} waste</h3>
                  <p>{bin.examples[0]}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="landing-care-note">Learn to rinse packaging, wrap waste safely and ask an adult for help with hazardous items.</p>
        </section>

        <section className="classroom-section" aria-labelledby="classroom-title">
          <h2 id="classroom-title">Use Jyoti’s Clean World in your classroom</h2>
          <p>Start with one sorting lesson at school. Over the next month, give students chances to practise at home and share what they learned.</p>
          <details className="classroom-plan">
            <summary>Five-session classroom plan</summary>
            <table className="classroom-table" role="table">
              <caption>Proposed five-session plan · One month is a suggested practice period.</caption>
              <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Session</th><th scope="col" role="columnheader">Activity</th><th scope="col" role="columnheader">Learning outcome</th></tr></thead>
              <tbody role="rowgroup">
                {[
                  ['Introduce the four groups', 'Show pictures of familiar items and ask students which bin each belongs in.', 'Students can name the four groups used in the game.'],
                  ['Practise together', 'In pairs, sort picture cards or clean sample objects and explain one choice.', 'Students can give a reason for a sorting decision.'],
                  ['Play with Jyoti', 'Play “Breakfast Sorting”, then discuss one choice from the chapter.', 'Students can explain why wet scraps and clean cardboard should stay apart.'],
                  ['Walk the school grounds', 'On a teacher-led walk, spot bin locations and discuss how to keep waste separate at collection.', 'Students can describe one improvement for their school.'],
                  ['Teach someone at home', 'Ask students to try ‘Teach someone in two minutes’ at home. In the next class, invite them to share one question their family asked.', 'Students can explain sorting in their own words.'],
                ].map(([session, activity, outcome], index) => (
                  <tr key={session} role="row">
                    <th scope="row" role="rowheader">{index + 1}. {session}</th>
                    <td role="cell"><span className="classroom-mobile-label" aria-hidden="true">Activity</span>{activity}</td>
                    <td role="cell"><span className="classroom-mobile-label" aria-hidden="true">Learning outcome</span>{outcome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>


        {new URLSearchParams(window.location.search).get('voiceSamples') === 'en' && <EnglishNarrationSamples />}

        <footer className="title-footer">
          <button
            type="button"
            className="info-pill-button"
            onClick={() => setInfoModalOpen(true)}
          >
            <span>ℹ️</span> Waste Guidelines & Parent Guide
          </button>
        </footer>

        {infoModalOpen && (
          <div className="modal-backdrop" role="presentation">
            <section className="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-modal-title">
              <header>
                <h2 id="info-modal-title">Waste Segregation Guidelines</h2>
                <button
                  type="button"
                  className="modal-close-button"
                  onClick={() => setInfoModalOpen(false)}
                  aria-label="Close information"
                >
                  ✕
                </button>
              </header>
              <div className="modal-body">
                <p><strong>Guidance source:</strong> {classificationSource.title}</p>
                <p>{classificationSource.summary}</p>
                <h3>Official References:</h3>
                <ul>
                  {classificationSource.urls.map((url) => (
                    <li key={url}>
                      <a href={url} target="_blank" rel="noreferrer">
                        {url}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <footer>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => setInfoModalOpen(false)}
                >
                  Got it!
                </button>
              </footer>
            </section>
          </div>
        )}

        {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      </main>
    );
  }

  if (screen === 'chapters') {
    return (
      <main className="app-shell">
        <TopBar onSettings={() => setSettingsOpen(true)} currentScreen="chapters" />
        <ChapterSelect />
        {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      </main>
    );
  }

  if (screen === 'complete') {
    return (
      <main className="app-shell celebration-shell">
        <CompletionCelebration
          completedChapters={completedChapters}
          reducedMotion={settings.reducedMotion}
          onReplay={() => useGameStore.getState().openChapters()}
          onReset={() => { if (window.confirm(settings.language === 'hi' ? 'सारी सहेजी गई प्रगति मिटाएँ?' : 'Reset all saved progress?')) resetProgress(); }}
        />
        {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      </main>
    );
  }

  return (
    <main className="app-shell game-shell">
      <TopBar onSettings={() => setSettingsOpen(true)} currentScreen="game" />
      <GameScreen webglAvailable={webglAvailable} reducedMotion={settings.reducedMotion} />
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </main>
  );
}

function TopBar({
  onSettings,
  currentScreen,
}: {
  onSettings: () => void;
  currentScreen: 'chapters' | 'game';
}) {
  const openChapters = useGameStore((state) => state.openChapters);
  const openTitle = useGameStore((state) => state.openTitle);
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);

  const toggleSound = () => {
    const isMuted = !settings.effects && !settings.narration;
    if (isMuted) {
      updateSettings({ effects: true, narration: true });
    } else {
      updateSettings({ effects: false, narration: false });
    }
  };

  const soundActive = settings.effects || settings.narration;

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        {currentScreen === 'game' ? (
          <button
            type="button"
            className="nav-action-button"
            onClick={() => {
              audioController.stopAll();
              openChapters();
            }}
            aria-label="Return to chapter selection"
          >
            <span className="arrow">←</span> Chapters
          </button>
        ) : (
          <button
            type="button"
            className="nav-action-button"
            onClick={() => {
              audioController.stopAll();
              openTitle();
            }}
            aria-label="Return to home screen"
          >
            <span className="arrow">←</span> Home
          </button>
        )}
      </div>

      <div className="top-bar-branding">
        <strong>Jyoti’s Clean World</strong>
        <span>A waste-sorting adventure</span>
      </div>

      <nav className="top-bar-controls" aria-label="Game controls">
        <LanguageToggle />
        <NarrationStatus mutedOnly />
        <button
          type="button"
          className="header-icon-button"
          onClick={toggleSound}
          aria-label={soundActive ? 'Mute audio' : 'Unmute audio'}
          title={soundActive ? 'Mute audio' : 'Unmute audio'}
        >
          {soundActive ? '🔊' : '🔇'}
        </button>

        <button
          type="button"
          className="header-icon-button"
          onClick={onSettings}
          aria-label="Open settings"
          title="Settings"
        >
          ⚙️
        </button>
      </nav>
    </header>
  );
}
