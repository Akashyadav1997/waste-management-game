import { hasNarrationRecording } from './recordings';
import { ENGLISH_VOICE, resolveEnglishVoice } from './englishVoice';
import { resolveHindiVoice } from './voicePreference';
import { audioDiagnostic } from './audioDiagnostics';
import catalogue from '../data/narration/chapter1.json';
import type { GameSettings } from './types';

export type NarrationLanguage = 'en' | 'hi';
export type NarrationPriority = 'item' | 'feedback' | 'instruction';
export type NarrationLine = {
  id?: string;
  source?: 'speech' | 'recording-first';
  itemId?: string;
  event?: 'selection' | 'correct' | 'retry';
  text: string;
  language: NarrationLanguage;
  priority: NarrationPriority;
};
export type NarrationFailure = { reason: 'unsupported' | 'fallback-disabled' | 'voice-missing' | 'speech-error' | 'start-timeout' | 'setup-error'; voice?: string; error?: string };
export type NarrationSnapshot = {
  failure?: NarrationFailure;
  line?: NarrationLine;
  status: 'idle' | 'loading' | 'playing' | 'silent' | 'unavailable' | 'blocked';
};

const dialogue = new Map(catalogue.dialogue.map((line) => [line.id, line]));

export function chapterOneLine(id: string, language: NarrationLanguage): NarrationLine {
  const line = dialogue.get(id);
  if (!line) throw new Error(`Unknown Chapter 1 dialogue: ${id}`);
  return { id, text: line[language], language, priority: line.priority as NarrationPriority };
}

export function chapterOneItemName(id: string, language: NarrationLanguage): string {
  return chapterOneLine(`ch1.item.${id}.name`, language).text.replace(/[.।]$/, '');
}

export function narrationPath(line: NarrationLine): string | undefined {
  // Recording-first modal lines must reach speech synchronously on Replay
  // when no take exists, rather than waiting for an HTML/404 decode failure.
  if (line.id && line.source === 'recording-first' && !hasNarrationRecording(line.language, line.id)) return undefined;
  return line.id && line.source !== 'speech' ? `${import.meta.env.BASE_URL}audio/narration/${line.language}/${line.id}.mp3` : undefined;
}

// A single owner, with no gameplay queue: the latest action always wins.
// Keep Hindi pace relative to the previously used clip / browser speeds.
export const HINDI_PACE = 0.93;
export function createNarrationPlayer() {
  let snapshot: NarrationSnapshot = { status: 'idle' };
  const listeners = new Set<() => void>();
  let audio: HTMLAudioElement | undefined;
  let utterance: SpeechSynthesisUtterance | undefined;
  let active: NarrationLine | undefined;
  let generation = 0;
  let cancelVoiceWait: (() => void) | undefined;
  let loadTimer: ReturnType<typeof setTimeout> | undefined;

  function publish(next: NarrationSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function release() {
    cancelVoiceWait?.();
    cancelVoiceWait = undefined;
    if (loadTimer) clearTimeout(loadTimer);
    loadTimer = undefined;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio = undefined;
    }
    if (utterance) {
      utterance.onstart = null;
      utterance.onend = null;
      utterance.onerror = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        audioDiagnostic('speech cancel', { text: JSON.stringify(utterance.text), language: utterance.lang, voice: utterance.voice?.name });
        window.speechSynthesis.cancel();
      }
      utterance = undefined;
    }
    active = undefined;
  }

  function stop(clearCaption = false) {
    generation++;
    release();
    publish({ line: clearCaption ? undefined : snapshot.line, status: 'idle' });
  }

  function finish(token: number, status: NarrationSnapshot['status'] = 'idle', failure?: NarrationFailure) {
    if (token !== generation) return;
    release();
    // Invalidate rejected promises or late events belonging to this take.
    generation++;
    publish({ line: snapshot.line, status, ...(failure ? { failure } : {}) });
  }

  function browserFallback(line: NarrationLine, settings: GameSettings, token: number) {
    if (token !== generation) return;
    release();
    token = ++generation;
    if ((!line.source && !settings.browserSpeechFallback) || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      finish(token, 'unavailable', { reason: typeof window === 'undefined' || !('speechSynthesis' in window) ? 'unsupported' : 'fallback-disabled' });
      return;
    }
    const synth = window.speechSynthesis;
    active = line;
    publish({ line, status: 'loading' });
    let started = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      synth.removeEventListener('voiceschanged', tryVoice);
      if (timer) clearTimeout(timer);
    };
    const tryVoice = () => {
      if (token !== generation || started) return;
      try {
        const available = synth.getVoices();
        const voices = available.filter((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === line.language);
        audioDiagnostic('voice availability', { language: line.language, total: available.length, matching: voices.length });
        // Browser voices have no gender field. Prefer known voice names in a
        // stable order; never grab an early male/default English voice while
        // the preferred voices are still loading.
        const voice = line.language === 'en'
          ? resolveEnglishVoice(voices)
          : resolveHindiVoice(voices, settings.hindiVoice);
        if (!voice) return;
        started = true;
        cleanup();
        cancelVoiceWait = undefined;
        utterance = new SpeechSynthesisUtterance(line.text);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.pitch = line.language === 'en' ? ENGLISH_VOICE.pitch : 1;
        utterance.rate = line.language === 'hi' ? 0.94 * HINDI_PACE : ENGLISH_VOICE.rate;
        utterance.volume = Math.min(1, Math.max(0, settings.narrationVolume));
        const speechDetails = { text: JSON.stringify(utterance.text), language: utterance.lang, voice: voice.name, voiceLanguage: voice.lang, voiceURI: voice.voiceURI, rate: utterance.rate, pitch: utterance.pitch };
        utterance.onstart = () => {
          if (token !== generation) return;
          if (loadTimer) clearTimeout(loadTimer);
          audioDiagnostic('speech started', speechDetails);
          publish({ line, status: 'playing' });
        };
        utterance.onend = (event) => {
          if (token !== generation) return;
          audioDiagnostic('speech ended', { ...speechDetails, charIndex: event.charIndex, elapsedTime: event.elapsedTime });
          // A completed utterance needs no global cancel call.
          utterance = undefined;
          finish(token);
        };
        utterance.onerror = (event) => {
          if (token !== generation) return;
          audioDiagnostic('speech failed', { ...speechDetails, error: event.error, charIndex: event.charIndex, elapsedTime: event.elapsedTime }, true);
          finish(token, event.error === 'not-allowed' ? 'blocked' : 'unavailable', { reason: 'speech-error', error: event.error, voice: voice.name });
        };
        loadTimer = setTimeout(() => {
          audioDiagnostic('speech start timed out', { language: line.language }, true);
          finish(token, 'unavailable', { reason: 'start-timeout', voice: voice.name });
        }, 8000);
        if (synth.paused) synth.resume();
        audioDiagnostic('speech submitted', { ...speechDetails, text: JSON.stringify(utterance.text) });
        synth.speak(utterance);
      } catch (error) {
        audioDiagnostic('speech setup failed', error, true);
        finish(token, 'unavailable', { reason: 'setup-error', error: error instanceof Error ? error.message : String(error) });
      }
    };
    cancelVoiceWait = cleanup;
    synth.addEventListener('voiceschanged', tryVoice);
    timer = setTimeout(() => {
      tryVoice();
      if (token !== generation || started) return;
      audioDiagnostic('no suitable voice after 3 seconds', { language: line.language, preference: line.language === 'en' ? 'known female voice' : settings.hindiVoice ?? 'matching language' }, true);
      finish(token, 'unavailable', { reason: 'voice-missing', voice: line.language === 'hi' ? settings.hindiVoice?.voiceURI : undefined });
    }, 3000);
    tryVoice();
  }

  function play(line: NarrationLine, settings: GameSettings, replace = false) {
    if (!line.text.trim()) return;
    // Repeated welcome/preview instructions may keep playing; gameplay actions
    // always cancel even when the new text happens to match the previous take.
    if (active && !replace && !line.event && line.priority === 'instruction' &&
        active.text === line.text && active.language === line.language) return;
    stop();
    const token = generation;
    if (!settings.narration || settings.narrationVolume <= 0) {
      publish({ line, status: 'silent' });
      return;
    }
    active = line;
    publish({ line, status: 'loading' });
    const path = narrationPath(line);
    if (!path) { browserFallback(line, settings, token); return; }
    try {
      audio = new Audio(path);
      audio.playbackRate = line.language === 'hi' ? HINDI_PACE : 1;
      audio.preservesPitch = true;
      audio.preload = 'auto';
      audio.volume = Math.min(1, Math.max(0, settings.narrationVolume));
      audio.onended = () => finish(token);
      audio.onerror = () => {
        if (token !== generation) return;
        audioDiagnostic('recording failed', { path, code: audio?.error?.code, message: audio?.error?.message }, true);
        browserFallback(line, settings, token);
      };
      audio.onplaying = () => {
        if (token !== generation) return;
        if (loadTimer) clearTimeout(loadTimer);
        publish({ line, status: 'playing' });
      };
      // A failed/stalled load must never hold the instruction lock indefinitely.
      loadTimer = setTimeout(() => {
        audioDiagnostic('recording load timed out', { path }, true);
        browserFallback(line, settings, token);
      }, 8000);
      void audio.play().catch((error) => {
        if (token !== generation) return;
        audioDiagnostic('recording play rejected', { path, error }, true);
        browserFallback(line, settings, token);
      });
    } catch (error) {
      audioDiagnostic('recording setup failed', error, true);
      browserFallback(line, settings, token);
    }
  }

  return {
    play,
    stop,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot: () => snapshot,
    configure(settings: GameSettings, previous: GameSettings) {
      if (settings.hindiVoice?.voiceURI !== previous.hindiVoice?.voiceURI || settings.hindiVoice?.language !== previous.hindiVoice?.language || settings.language !== previous.language || !settings.narration || settings.narrationVolume <= 0 || settings.browserSpeechFallback !== previous.browserSpeechFallback) stop();
      if (audio) audio.volume = Math.min(1, Math.max(0, settings.narrationVolume));
    },
  };
}

export const narrationPlayer = createNarrationPlayer();
