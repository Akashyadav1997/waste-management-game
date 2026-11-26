import { useSyncExternalStore } from 'react';
import { narrationPlayer } from '../game/narration';
import { useGameStore } from '../state/gameStore';

/** Show what this browser actually reported, without silently replacing a chosen voice. */
export function NarrationStatus({ mutedOnly = false }: { mutedOnly?: boolean }) {
  const settings = useGameStore(state => state.settings);
  const snapshot = useSyncExternalStore(narrationPlayer.subscribe, narrationPlayer.getSnapshot);
  const hi = settings.language === 'hi';
  if (!settings.narration || settings.narrationVolume <= 0) {
    return <div className="narration-status" role="status">
      <span>{hi ? 'कहानी की आवाज़ बंद है।' : 'Narration is off.'} </span>
      <button type="button" className="secondary-button compact-button" onClick={() => {
        const line = snapshot.line;
        useGameStore.getState().updateSettings({ narration: true, narrationVolume: settings.narrationVolume > 0 ? settings.narrationVolume : 0.9 });
        if (line && !mutedOnly) narrationPlayer.play(line, useGameStore.getState().settings, true);
      }}>{hi ? 'आवाज़ चालू करें' : 'Enable narration'}</button>
    </div>;
  }
  if (mutedOnly || !['blocked', 'unavailable'].includes(snapshot.status)) return null;
  const failure = snapshot.failure;
  let message = hi ? 'आवाज़ शुरू नहीं हो सकी।' : 'Narration could not start.';
  if (failure?.reason === 'voice-missing') message = hi ? 'चुनी हुई आवाज़ इस ब्राउज़र में उपलब्ध नहीं हुई।' : 'The selected voice did not become available in this browser.';
  if (failure?.reason === 'start-timeout') message = hi ? 'ब्राउज़र ने आवाज़ शुरू नहीं की। फिर से सुनें दबाएँ।' : 'The browser did not start the voice. Press Replay to try again.';
  if (snapshot.status === 'blocked') message = hi ? 'आवाज़ सुनने के लिए फिर से सुनें दबाएँ।' : 'The browser requires a click. Press Replay.';
  return <div className="narration-status" role="status">
    <p>{message}</p>
    <details><summary>{hi ? 'आवाज़ की समस्या का विवरण' : 'Audio failure details'}</summary>
      <p>{hi ? 'आवाज़' : 'Voice'}: {failure?.voice ?? (snapshot.line?.language === 'hi' ? settings.hindiVoice?.voiceURI : undefined) ?? 'Automatic'}</p>
      <p>{hi ? 'कारण' : 'Reason'}: <code>{failure?.reason ?? snapshot.status}{failure?.error ? ` / ${failure.error}` : ''}</code></p>
      <p>{hi ? 'भाषा' : 'Language'}: {snapshot.line?.language ?? settings.language} · {Math.round(settings.narrationVolume * 100)}%</p>
    </details>
  </div>;
}
