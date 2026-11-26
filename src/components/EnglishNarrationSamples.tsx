import { useSyncExternalStore } from 'react';
import { chapterLine } from '../game/chapterDialogue';
import { getChapter } from '../data/chapters';
import { getWasteItem } from '../data/wasteItems';
import { itemNarration } from '../game/itemNarration';
import { audioController } from '../game/audio';
import { narrationPlayer } from '../game/narration';
import { useGameStore } from '../state/gameStore';

const samples = [
  { label: 'Chapter introduction', line: chapterLine(getChapter('kitchen')!, 'intro', 'en') },
  { label: 'Item instruction', line: itemNarration(getWasteItem('empty-plastic-bottle')!, 'selection', 'en') },
  { label: 'Retry', line: itemNarration(getWasteItem('empty-plastic-bottle')!, 'retry', 'en') },
];
/** These are the actual gameplay lines and player, not independently generated demos. */
export function EnglishNarrationSamples() {
  const settings = useGameStore(state => state.settings);
  const narration = useSyncExternalStore(narrationPlayer.subscribe, narrationPlayer.getSnapshot);
  return <details id="english-narrator-samples" className="classroom-section" open={new URLSearchParams(window.location.search).get('voiceSamples') === 'en'}>
    <summary>Listen to the English narrator</summary>
    <p>Three examples from the game. These use your browser’s English voice and respect narration mute.</p>
    {samples.map(({ label, line }) => <div key={label}>
      <button type="button" className="secondary-button" disabled={!settings.narration || settings.narrationVolume <= 0} onClick={() => { audioController.unlock(); audioController.say(line, settings, true); }}>{label}</button>
      <p lang="en">{line.text}</p>
    </div>)}
    <button type="button" className="secondary-button" onClick={() => audioController.stopSpeech()}>Stop sample</button>
    <p role="status">{!settings.narration ? 'Narration is muted.' : narration.status === 'unavailable' ? 'No supported English voice is available in this browser.' : narration.status}</p>
  </details>;
}
