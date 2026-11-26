import { useGameStore } from '../state/gameStore';

export function LanguageToggle() {
  const language = useGameStore((state) => state.settings.language);
  const updateSettings = useGameStore((state) => state.updateSettings);
  return (
    <div className="language-toggle" role="group" aria-label="Narration language">
      {(['en', 'hi'] as const).map((value) => (
        <button key={value} type="button" lang={value} aria-pressed={language === value} onClick={() => { window.dispatchEvent(new Event('stop-hindi-direct-test')); updateSettings({ language: value }); }}>
          {value === 'en' ? 'English' : 'हिन्दी'}
        </button>
      ))}
    </div>
  );
}
