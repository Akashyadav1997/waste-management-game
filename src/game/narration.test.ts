import { hasNarrationRecording } from './recordings';
import { itemNarration } from './itemNarration';
import { getWasteItem } from '../data/wasteItems';
import { HINDI_PACE } from './narration';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chapterOneLine, createNarrationPlayer } from './narration';
import { defaultSettings } from '../state/storage';
import catalogue from '../data/narration/chapter1.json';
import { getChapter } from '../data/chapters';

class MockAudio {
  static instances: MockAudio[] = [];
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onplaying: (() => void) | null = null;
  preload = '';
  volume = 1;
  pause = vi.fn();
  load = vi.fn();
  removeAttribute = vi.fn();
  play() { return Promise.resolve(); }
  constructor(public src: string) { MockAudio.instances.push(this); }
}

class MockUtterance {
  voice?: SpeechSynthesisVoice;
  lang = '';
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

vi.mock('./recordings', () => ({ hasNarrationRecording: vi.fn(() => false) }));

const voices = [{ name: 'Samantha', lang: 'en-US' }, { name: 'Hindi voice', lang: 'hi-IN' }];
const voiceEvents = new EventTarget();
const speech = { addEventListener: voiceEvents.addEventListener.bind(voiceEvents), removeEventListener: voiceEvents.removeEventListener.bind(voiceEvents), getVoices: vi.fn(() => voices), speak: vi.fn(), cancel: vi.fn() };
let player: ReturnType<typeof createNarrationPlayer>;
const last = () => MockAudio.instances.at(-1)!;

beforeEach(() => {
  vi.useFakeTimers();
  MockAudio.instances = [];
  vi.stubGlobal('Audio', MockAudio);
  vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
  vi.stubGlobal('speechSynthesis', speech);
  speech.getVoices.mockReturnValue(voices);
  vi.clearAllMocks();
  player = createNarrationPlayer();
});
afterEach(() => { player.stop(true); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('recorded narration', () => {
  it('lets each gameplay action replace instructions and results immediately', () => {
    player.play(chapterOneLine('ch1.instruction.sort', 'en'), defaultSettings);
    const instruction = last();
    player.play(chapterOneLine('ch1.item.banana-peel.name', 'en'), defaultSettings);
    const selection = last();
    player.play(chapterOneLine('ch1.item.banana-peel.success', 'en'), defaultSettings);
    const feedback = last();
    player.play(chapterOneLine('ch1.item.clean-paper.name', 'en'), defaultSettings);
    expect(MockAudio.instances).toHaveLength(4);
    for (const take of [instruction, selection, feedback]) expect(take.pause).toHaveBeenCalledOnce();
    expect(last().src).toContain('/en/ch1.item.clean-paper.name.mp3');
  });

  it('stops old audio and discards pending feedback on a language change', () => {
    player.play(chapterOneLine('ch1.instruction.sort', 'en'), defaultSettings);
    const old = last();
    const staleError = old.onerror!;
    const staleEnd = old.onended!;
    player.play(chapterOneLine('ch1.item.banana-peel.success', 'en'), defaultSettings);
    const hindiSettings = { ...defaultSettings, language: 'hi' as const };
    player.configure(hindiSettings, defaultSettings);
    player.play(chapterOneLine('ch1.instruction.sort', 'hi'), hindiSettings);
    staleError(); staleEnd();
    expect(old.pause).toHaveBeenCalledOnce();
    expect(MockAudio.instances).toHaveLength(3);
    expect(last().src).toContain('/hi/ch1.instruction.sort.mp3');
    expect(player.getSnapshot().line?.language).toBe('hi');
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it('keeps captions on missing audio and leaves browser fallback off by default', () => {
    const line = chapterOneLine('ch1.intro.welcome', 'hi');
    player.play(line, defaultSettings);
    last().onerror!();
    expect(player.getSnapshot()).toEqual({ line, status: 'unavailable', failure: { reason: 'fallback-disabled' } });
    expect(speech.speak).not.toHaveBeenCalled();
    player.play(chapterOneLine('ch1.item.banana-peel.name', 'hi'), defaultSettings);
    expect(MockAudio.instances).toHaveLength(2);
  });

  it('uses a matching language voice only when fallback is enabled, once per failed take', async () => {
    const settings = { ...defaultSettings, browserSpeechFallback: true };
    player.play(chapterOneLine('ch1.intro.welcome', 'hi'), settings);
    const failure = last().onerror!;
    failure(); failure();
    await Promise.resolve();
    expect(speech.speak).toHaveBeenCalledOnce();
    expect(speech.speak.mock.calls[0][0].lang).toBe('hi-IN');
    player.stop();
    expect(speech.cancel).toHaveBeenCalled();
  });

  it('does not use English voices for Hindi when a matching fallback is absent', () => {
    speech.getVoices.mockReturnValue([voices[0]]);
    player.play(chapterOneLine('ch1.intro.welcome', 'hi'), { ...defaultSettings, browserSpeechFallback: true });
    last().onerror!();
    expect(speech.speak).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(player.getSnapshot().status).toBe('unavailable');
  });

  it('keeps captions when muted, updates volume, and stops immediately on mute', () => {
    const line = chapterOneLine('ch1.intro.welcome', 'en');
    player.play(line, { ...defaultSettings, narration: false });
    expect(MockAudio.instances).toHaveLength(0);
    expect(player.getSnapshot()).toEqual({ line, status: 'silent' });
    player.play(line, defaultSettings);
    player.configure({ ...defaultSettings, narrationVolume: 0.3 }, defaultSettings);
    expect(last().volume).toBe(0.3);
    player.configure({ ...defaultSettings, narration: false }, defaultSettings);
    expect(last().pause).toHaveBeenCalledOnce();
    expect(player.getSnapshot().line).toEqual(line);
  });

  it('releases stalled loads and never resurrects stopped audio from a pending promise', async () => {
    player.play(chapterOneLine('ch1.intro.welcome', 'en'), defaultSettings);
    vi.advanceTimersByTime(8000);
    expect(player.getSnapshot().status).toBe('unavailable');
    player.play(chapterOneLine('ch1.instruction.sort', 'en'), { ...defaultSettings, browserSpeechFallback: true });
    const stale = last().onerror!;
    player.stop(true);
    stale();
    vi.runAllTimers();
    await Promise.resolve();
    expect(player.getSnapshot()).toEqual({ line: undefined, status: 'idle' });
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it('cancels an instruction on explicit replay and discards obsolete pending results', () => {
    player.play(chapterOneLine('ch1.instruction.sort', 'en'), defaultSettings);
    const first = last();
    player.play(chapterOneLine('ch1.item.banana-peel.success', 'en'), defaultSettings);
    player.play(chapterOneLine('ch1.complete', 'en'), defaultSettings, true);
    last().onended!();
    expect(first.pause).toHaveBeenCalledOnce();
    expect(MockAudio.instances).toHaveLength(3);
  });
});

it('has bilingual names, hints, handling and feedback for every Chapter 1 item and five distinct samples', () => {
  const ids = catalogue.dialogue.map((line) => line.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(new Set(catalogue.sampleIds).size).toBe(5);
  for (const id of getChapter('kitchen')!.itemIds) {
    for (const kind of ['name', 'hint', 'handling', 'success']) {
      for (const language of ['en', 'hi'] as const) {
        expect(chapterOneLine(`ch1.item.${id}.${kind}`, language).text.trim().length).toBeGreaterThan(0);
      }
    }
  }
});


it('waits for asynchronous voices and speaks once despite repeated events', () => {
  speech.getVoices.mockReturnValue([]);
  player.play(chapterOneLine('ch1.intro.welcome', 'en'), { ...defaultSettings, browserSpeechFallback: true });
  last().onerror!();
  expect(player.getSnapshot().status).toBe('loading');
  speech.getVoices.mockReturnValue(voices);
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  expect(speech.speak).toHaveBeenCalledOnce();
});

it('cancels voice waits on stop and does not speak after the deadline', () => {
  speech.getVoices.mockReturnValue([]);
  const settings = { ...defaultSettings, browserSpeechFallback: true };
  player.play(chapterOneLine('ch1.intro.welcome', 'en'), settings);
  last().onerror!();
  player.stop();
  speech.getVoices.mockReturnValue(voices);
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  expect(speech.speak).not.toHaveBeenCalled();
  speech.getVoices.mockReturnValue([]);
  player.play(chapterOneLine('ch1.intro.welcome', 'hi'), settings);
  last().onerror!();
  vi.advanceTimersByTime(3000);
  expect(player.getSnapshot().status).toBe('unavailable');
  speech.getVoices.mockReturnValue(voices);
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  expect(speech.speak).not.toHaveBeenCalled();
});

it('speaks only the new language when voices arrive after switching', () => {
  speech.getVoices.mockReturnValue([]);
  const settings = { ...defaultSettings, browserSpeechFallback: true };
  player.play(chapterOneLine('ch1.intro.welcome', 'en'), settings);
  last().onerror!();
  const hindi = { ...settings, language: 'hi' as const };
  player.configure(hindi, settings);
  player.play(chapterOneLine('ch1.intro.welcome', 'hi'), hindi);
  last().onerror!();
  speech.getVoices.mockReturnValue(voices);
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  expect(speech.speak).toHaveBeenCalledOnce();
  expect(speech.speak.mock.calls[0][0].lang).toBe('hi-IN');
});


it('waits for a female English voice instead of using an early male voice', () => {
  speech.getVoices.mockReturnValue([{ name: 'Daniel', lang: 'en-GB' }]);
  player.play(chapterOneLine('ch1.intro.welcome', 'en'), { ...defaultSettings, browserSpeechFallback: true });
  last().onerror!();
  expect(speech.speak).not.toHaveBeenCalled();
  speech.getVoices.mockReturnValue([{ name: 'Daniel', lang: 'en-GB' }, { name: 'Karen', lang: 'en-AU' }, voices[0]]);
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  expect(speech.speak).toHaveBeenCalledOnce();
  expect(speech.speak.mock.calls[0][0].voice.name).toBe('Samantha');
});

it('keeps captions rather than silently substituting a male English voice', () => {
  speech.getVoices.mockReturnValue([{ name: 'Daniel', lang: 'en-GB' }]);
  player.play(chapterOneLine('ch1.intro.welcome', 'en'), { ...defaultSettings, browserSpeechFallback: true });
  last().onerror!();
  vi.advanceTimersByTime(3000);
  expect(speech.speak).not.toHaveBeenCalled();
  expect(player.getSnapshot().status).toBe('unavailable');
});

it('does not restart the welcome when Play follows a voice preview', () => {
  const line = { text: 'Welcome.', language: 'en' as const, priority: 'instruction' as const };
  const settings = { ...defaultSettings, browserSpeechFallback: true };
  player.play(line, settings);
  player.play(line, settings);
  expect(speech.speak).toHaveBeenCalledOnce();
  expect(speech.cancel).not.toHaveBeenCalled();
});

it('replaces feedback immediately without resurrecting it on completion', () => {
  player.play(chapterOneLine('ch1.item.banana-peel.success', 'en'), defaultSettings);
  const first = last();
  const staleEnd = first.onended!;
  player.play(chapterOneLine('ch1.item.clean-paper.success', 'en'), defaultSettings);
  expect(first.pause).toHaveBeenCalledOnce();
  staleEnd();
  expect(last().src).toContain('ch1.item.clean-paper.success');
  expect(player.getSnapshot().line?.id).toBe('ch1.item.clean-paper.success');
});

it('waits for the saved Hindi URI rather than substituting Lekha', () => {
  const lekha = { name: 'Lekha', lang: 'hi-IN', voiceURI: 'local-lekha' };
  const google = { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'google-hi' };
  speech.getVoices.mockReturnValue([lekha]);
  const settings = { ...defaultSettings, browserSpeechFallback: true, hindiVoice: { voiceURI: google.voiceURI, language: google.lang } };
  player.play({ text: 'नमस्ते।', language: 'hi', priority: 'instruction' }, settings);
  expect(speech.speak).not.toHaveBeenCalled();
  speech.getVoices.mockReturnValue([lekha, google]);
  voiceEvents.dispatchEvent(new Event('voiceschanged'));
  expect(speech.speak).toHaveBeenCalledOnce();
  expect(speech.speak.mock.calls[0][0].voice.voiceURI).toBe('google-hi');
});

for (const language of ['en', 'hi'] as const) {
  for (const result of ['correct', 'retry'] as const) {
    it(`${language}: selection A, ${result} drop, then B never resumes A`, () => {
      const a = getWasteItem('banana-peel')!;
      const b = getWasteItem('empty-plastic-bottle')!;
      player.play(itemNarration(a, 'selection', language), defaultSettings);
      const first = speech.speak.mock.calls.at(-1)![0];
      const staleEnd = first.onend;
      player.play(itemNarration(a, result, language), defaultSettings);
      const feedback = speech.speak.mock.calls.at(-1)![0];
      const staleError = feedback.onerror;
      player.play(itemNarration(b, 'selection', language), defaultSettings);
      staleEnd({}); staleError({});
      vi.advanceTimersByTime(9000);
      expect(speech.speak).toHaveBeenCalledTimes(3);
      expect(speech.cancel).toHaveBeenCalled();
      expect(player.getSnapshot().line?.itemId).toBe(b.id);
      expect(speech.speak.mock.calls.at(-1)![0].text).toContain(language === 'hi' ? 'बोतल' : 'bottle');
    });
  }

  it(`${language}: only B speaks after delayed voices for A arrive`, () => {
    speech.getVoices.mockReturnValue([]);
    player.play(itemNarration(getWasteItem('banana-peel')!, 'selection', language), defaultSettings);
    player.play(itemNarration(getWasteItem('empty-plastic-bottle')!, 'selection', language), defaultSettings);
    speech.getVoices.mockReturnValue(voices);
    voiceEvents.dispatchEvent(new Event('voiceschanged'));
    expect(speech.speak).toHaveBeenCalledOnce();
    expect(player.getSnapshot().line?.itemId).toBe('empty-plastic-bottle');
  });

  it(`${language}: late clip rejection, end and error cannot replace B`, async () => {
    let rejectLoad!: (error: Error) => void;
    vi.spyOn(MockAudio.prototype, 'play').mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectLoad = reject; }));
    player.play(chapterOneLine('ch1.item.banana-peel.name', language), { ...defaultSettings, browserSpeechFallback: true });
    const old = last();
    const error = old.onerror!;
    const end = old.onended!;
    const playing = old.onplaying!;
    player.play(itemNarration(getWasteItem('empty-plastic-bottle')!, 'selection', language), defaultSettings);
    rejectLoad(new Error('late network failure'));
    error(); end(); playing();
    await Promise.resolve();
    vi.advanceTimersByTime(9000);
    expect(speech.speak).toHaveBeenCalledOnce();
    expect(old.pause).toHaveBeenCalledOnce();
    expect(player.getSnapshot().line?.itemId).toBe('empty-plastic-bottle');
    vi.restoreAllMocks();
  });
}

it('preserves Hindi identity and pitch while slowing both playback paths in one place', () => {
  player.play(chapterOneLine('ch1.intro.welcome', 'hi'), defaultSettings);
  expect(last()).toMatchObject({ playbackRate: HINDI_PACE, preservesPitch: true });
  player.play(itemNarration(getWasteItem('banana-peel')!, 'selection', 'hi'), defaultSettings);
  expect(speech.speak.mock.calls.at(-1)![0]).toMatchObject({ rate: 0.94 * HINDI_PACE, pitch: 1, voice: voices[1] });
});

for (const action of ['stop', 'mute', 'language'] as const) {
  it(`invalidates speech callbacks and delayed voice waits on ${action}`, () => {
    const line = itemNarration(getWasteItem('banana-peel')!, 'selection', 'hi');
    player.play(line, defaultSettings);
    const stale = speech.speak.mock.calls.at(-1)![0].onend;
    if (action === 'stop') player.stop(true);
    else player.configure({ ...defaultSettings, ...(action === 'mute' ? { narration: false } : { language: 'en' as const }) }, defaultSettings);
    stale({});
    vi.runAllTimers();
    expect(player.getSnapshot().status).toBe('idle');
    expect(speech.speak).toHaveBeenCalledOnce();
    speech.getVoices.mockReturnValue([]);
    player.play(line, defaultSettings);
    if (action === 'stop') player.stop(true);
    else player.configure({ ...defaultSettings, ...(action === 'mute' ? { narration: false } : { language: 'en' as const }) }, defaultSettings);
    speech.getVoices.mockReturnValue(voices);
    voiceEvents.dispatchEvent(new Event('voiceschanged'));
    vi.runAllTimers();
    expect(speech.speak).toHaveBeenCalledOnce();
  });
}

it('starts recording-first modal speech immediately when the recording is absent, without waiting for a Vite HTML decode failure', () => {
  const line = { ...chapterOneLine('ch1.intro.welcome', 'hi'), source: 'recording-first' as const };
  player.play(line, defaultSettings, true);
  expect(MockAudio.instances).toHaveLength(0);
  expect(speech.speak).toHaveBeenCalledOnce();
  expect(speech.speak.mock.calls[0][0]).toMatchObject({ text: line.text, lang: 'hi-IN', rate: 0.94 * HINDI_PACE });
});

it('preserves an existing Hindi recording and its pace', () => {
  vi.mocked(hasNarrationRecording).mockReturnValueOnce(true);
  player.play({ ...chapterOneLine('ch1.intro.welcome', 'hi'), source: 'recording-first' }, defaultSettings, true);
  expect(last()).toMatchObject({ src: '/audio/narration/hi/ch1.intro.welcome.mp3', playbackRate: HINDI_PACE, preservesPitch: true });
  expect(speech.speak).not.toHaveBeenCalled();
});

it('distinguishes a gesture requirement from unavailable speech and lets Replay submit immediately', () => {
  const line = { ...chapterOneLine('ch1.intro.welcome', 'hi'), source: 'recording-first' as const };
  player.play(line, defaultSettings, true);
  const first = speech.speak.mock.calls[0][0];
  const staleError = first.onerror;
  first.onerror({ error: 'not-allowed' });
  expect(player.getSnapshot().status).toBe('blocked');
  player.play(line, defaultSettings, true);
  const replay = speech.speak.mock.calls[1][0];
  replay.onstart();
  staleError({ error: 'interrupted' });
  expect(player.getSnapshot().status).toBe('playing');
  expect(replay.text).toBe(line.text);
});

it('reports the unavailable saved Google Hindi voice without substituting another speaker', () => {
  player.play(itemNarration(getWasteItem('banana-peel')!, 'selection', 'hi'), { ...defaultSettings, hindiVoice: { voiceURI: 'Google हिन्दी', language: 'hi-IN' } });
  vi.advanceTimersByTime(3000);
  expect(speech.speak).not.toHaveBeenCalled();
  expect(player.getSnapshot().failure).toEqual({ reason: 'voice-missing', voice: 'Google हिन्दी' });
});
it('retains the original speech error and voice rather than just saying unavailable', () => {
  const google = { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी' };
  speech.getVoices.mockReturnValue([google]);
  player.play(itemNarration(getWasteItem('banana-peel')!, 'selection', 'hi'), { ...defaultSettings, hindiVoice: { voiceURI: google.voiceURI, language: google.lang } });
  speech.speak.mock.calls.at(-1)![0].onerror({ error: 'network' });
  expect(player.getSnapshot().failure).toEqual({ reason: 'speech-error', voice: 'Google हिन्दी', error: 'network' });
});
