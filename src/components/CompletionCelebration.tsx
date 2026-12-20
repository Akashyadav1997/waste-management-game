import { CompletionRegistration } from './RegistrationExperience';
import { useGameStore } from '../state/gameStore';
import { audioController } from '../game/audio';
import { chapterTitle } from '../game/chapterDialogue';
import { LanguageToggle } from './LanguageToggle';
import { useEffect, useState } from 'react';
import { availableChapters } from '../data/chapters';
import { ConfettiBurst } from './ConfettiBurst';

export function CompletionCelebration({ completedChapters, reducedMotion, onReplay, onReset }: {
  completedChapters: string[];
  reducedMotion: boolean;
  onReplay: () => void;
  onReset: () => void;
}) {
  const profile = useGameStore(state => state.profile);
  const chapters = availableChapters(profile);
  const settings = useGameStore(state => state.settings);
  const hi = settings.language === 'hi';
  const body = hi ? 'शाबाश! तुमने ज्योति के साथ कचरा अलग किया और अपना सीखने का सफ़र पूरा किया।' : 'Well done! You helped Jyoti separate waste and completed your learning path.';
  useEffect(() => {
    audioController.say({ text: body, language: settings.language, priority: 'instruction', source: 'speech' }, useGameStore.getState().settings, true);
    return () => audioController.stopSpeech(true);
  }, [body, settings.language]);
  const [paused, setPaused] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const motionAllowed = !reducedMotion && !systemReducedMotion;

  return (
    <>
      <ConfettiBurst active={motionAllowed && !paused} repeat />
      <section lang={settings.language} className="celebration" aria-labelledby="completion-title">
        <div className="champion-award">
          <span className="award-stars" aria-hidden="true">✦ ★ ✦</span>
          <svg viewBox="0 0 180 200" className="champion-medal" aria-hidden="true">
            <path d="M48 112 31 192l51-27 21 14 29-67" fill="#15803d" />
            <path d="m97 113 20 78 20-20 24 7-22-78" fill="#2563eb" />
            <circle cx="90" cy="78" r="68" fill="#fbbf24" stroke="#e9a318" strokeWidth="7" />
            <circle cx="90" cy="78" r="54" fill="#fff6cb" stroke="#fffdf0" strokeWidth="3" />
            <path d="m90 37 12 25 28 4-20 20 5 28-25-13-25 13 5-28-20-20 28-4Z" fill="#15803d" />
            <path d="m77 77 9 9 18-19" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <strong>{hi ? 'स्वच्छ दुनिया के चैंपियन' : 'Clean-world champion'}</strong>
          <span>{hi ? 'थोड़ी सी देखभाल। बड़ा बदलाव।' : 'A little care. A big difference.'}</span>
        </div>
        <div className="celebration-copy">
          <LanguageToggle /><span className="eyebrow-pill">{hi ? 'सभी अध्याय पूरे हुए' : 'All chapters complete'}</span>
          <h1 id="completion-title" tabIndex={-1}>{hi ? 'ज्योति का मोहल्ला और साफ़ हो गया!' : 'Jyoti’s neighbourhood is cleaner!'}</h1>
          <p>{body}</p>
          <div className="completion-stats">
            <div><strong>{completedChapters.length}/{chapters.length}</strong><span>{hi ? 'अध्याय पूरे हुए' : 'chapters completed'}</span></div>
            <div><strong>{chapters.length === 1 ? 2 : profile?.subcategory === 'Confectionery shop' ? 3 : 5}</strong><span>{hi ? 'कचरे के प्रकार सीखे' : 'waste types explored'}</span></div>
          </div>
          <CompletionRegistration />
          <div className="title-actions">
            <button type="button" className="lets-play-button" onClick={onReplay}>{hi ? 'सफ़र फिर शुरू करें' : 'Replay adventure'}</button>
            <button type="button" className="continue-button" onClick={onReset}>{hi ? 'प्रगति मिटाएँ' : 'Reset progress'}</button>
          </div>
        </div>
        <div className="completed-journey">
          <h2>{hi ? 'स्वच्छ दुनिया का तुम्हारा सफ़र' : 'Your clean-world journey'}</h2>
          <ul>{chapters.filter((chapter) => completedChapters.includes(chapter.id)).map((chapter) => (
            <li key={chapter.id}><span aria-hidden="true">✓</span> {chapterTitle(chapter, settings.language)}</li>
          ))}</ul>
        </div>
      </section>
      {motionAllowed && <button type="button" className="celebration-toggle" onClick={() => setPaused(!paused)}>{hi ? paused ? 'जश्न फिर शुरू करें' : 'जश्न रोकें' : paused ? 'Resume celebration' : 'Pause celebration'}</button>}
    </>
  );
}
