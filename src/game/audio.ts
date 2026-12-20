import { audioDiagnostic } from './audioDiagnostics';
import type { GameSettings } from './types';
import { narrationPlayer, type NarrationPriority } from './narration';

let audioContext: AudioContext | undefined;
let ambienceGain: GainNode | undefined;
let ambienceOscillators: OscillatorNode[] = [];
let ambienceScene = 'kitchen';
let ambienceTimer: ReturnType<typeof setTimeout> | undefined;

function getAudioContext(): AudioContext | undefined {
  try {
    if (!audioContext || audioContext.state === 'closed') {
      audioContext = new AudioContext();
      const context = audioContext;
      context.onstatechange = () => audioDiagnostic('effects context state', { state: context.state });
    }
    if (audioContext.state !== 'running') void resumeEffects(audioContext);
    return audioContext;
  } catch (error) {
    audioDiagnostic('effects context creation failed', error, true);
    return undefined;
  }
}

let resumePending: Promise<void> | undefined;
function resumeEffects(context: AudioContext): Promise<void> {
  if (resumePending) return resumePending;
  audioDiagnostic('resuming effects context', { state: context.state, userActivation: navigator.userActivation?.isActive });
  // Invoke resume synchronously in the click handler, then verify its outcome.
  try {
    const resume = context.resume();
    resumePending = (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([resume, new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('AudioContext resume timed out')), 3000);
        })]);
        if (context.state !== 'running') throw new Error(`AudioContext is still ${context.state}`);
        audioDiagnostic('effects context running', { state: context.state });
      } catch (error) {
        audioDiagnostic('effects resume failed; click an item to retry', error, true);
      } finally {
        if (timer) clearTimeout(timer);
        resumePending = undefined;
      }
    })();
    return resumePending;
  } catch (error) {
    audioDiagnostic('effects resume failed', error, true);
    return Promise.resolve();
  }
}

function clampVolume(volume: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0));
}

function playTone(frequency: number, endFrequency: number, duration: number, volume: number): void {
  const context = getAudioContext();
  if (!context || volume <= 0) return;

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, context.currentTime + duration * 0.58);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(clampVolume(volume) * 0.12, context.currentTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration + 0.02);
}

function playFirecrackerCrackles(volume: number): void {
  const context = getAudioContext();
  if (!context || volume <= 0) return;

  const now = context.currentTime;
  const clamped = clampVolume(volume) * 0.18;

  // 1. Festive pops / mini explosions
  const burstCount = 6;
  for (let i = 0; i < burstCount; i++) {
    const burstTime = now + i * 0.045 + Math.random() * 0.02;
    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.type = i % 2 === 0 ? 'triangle' : 'square';
    const startFreq = 280 + Math.random() * 400;
    osc.frequency.setValueAtTime(startFreq, burstTime);
    osc.frequency.exponentialRampToValueAtTime(60, burstTime + 0.04);

    gain.gain.setValueAtTime(0.0001, burstTime);
    gain.gain.linearRampToValueAtTime(clamped * (0.8 + Math.random() * 0.4), burstTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.045);

    osc.connect(gain);
    gain.connect(context.destination);

    osc.start(burstTime);
    osc.stop(burstTime + 0.05);
  }

  // 2. Sparkling high chimes
  const chimeNotes = [784, 880, 1046, 1174, 1318];
  chimeNotes.forEach((freq, idx) => {
    const chimeTime = now + 0.08 + idx * 0.04;
    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, chimeTime);

    gain.gain.setValueAtTime(0.0001, chimeTime);
    gain.gain.linearRampToValueAtTime(clamped * 0.5, chimeTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, chimeTime + 0.22);

    osc.connect(gain);
    gain.connect(context.destination);

    osc.start(chimeTime);
    osc.stop(chimeTime + 0.24);
  });
}

export const audioController = {
  unlock() {
    void getAudioContext();
  },
  selection(settings: GameSettings) {
    if (settings.effects) playTone(440, 560, 0.1, settings.effectsVolume);
  },
  success(settings: GameSettings) {
    if (settings.effects) {
      // Crackers festive celebration sound!
      playFirecrackerCrackles(settings.effectsVolume);
    }
  },
  retry(settings: GameSettings) {
    if (settings.effects) playTone(260, 200, 0.2, settings.effectsVolume * 0.7);
  },
  complete(settings: GameSettings) {
    if (!settings.effects) return;
    playFirecrackerCrackles(settings.effectsVolume);
    window.setTimeout(() => playTone(659, 1046, 0.35, settings.effectsVolume), 180);
  },
  say: narrationPlayer.play,
  configure: narrationPlayer.configure,
  speak(text: string, settings: GameSettings, priority: NarrationPriority = 'instruction') {
    // Legacy chapter introductions and English hints use this opt-in speech path.
    // Item selection and drops use bilingual itemNarration through say().
    narrationPlayer.play({ text, language: 'en', priority, source: 'speech' }, settings);
  },
  stopSpeech(clearCaption = false) {
    narrationPlayer.stop(clearCaption);
  },
  setAmbience(settings: GameSettings, scene = 'kitchen') {
    if (!settings.ambience || settings.ambienceVolume <= 0) {
      this.stopAmbience();
      return;
    }
    const context = getAudioContext();
    if (!context) return;
    if (ambienceScene !== scene) this.stopAmbience();
    ambienceScene = scene;
    if (ambienceGain) {
      ambienceGain.gain.setTargetAtTime(clampVolume(settings.ambienceVolume) * 0.05, context.currentTime, 0.18);
      return;
    }

    ambienceGain = context.createGain();
    ambienceGain.gain.setValueAtTime(clampVolume(settings.ambienceVolume) * 0.04, context.currentTime);
    ambienceGain.connect(context.destination);

    const chord = scene === 'salon' ? [130.81, 196] : scene === 'confectionery' ? [146.83, 220] : [96, 142];
    ambienceOscillators = chord.map((frequency) => {
      const oscillator = context.createOscillator();
      oscillator.type = scene === 'kitchen' ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(ambienceGain!);
      oscillator.start();
      return oscillator;
    });
    if (scene !== 'kitchen') {
      // A quiet, original music-box phrase. All notes belong to the ambience bus,
      // so changing volume, muting or leaving the scene also stops scheduled notes.
      const notes = scene === 'salon' ? [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66] : [293.66, 369.99, 440, 587.33, 493.88, 440, 369.99, 329.63];
      let index = 0;
      const tick = () => {
        if (!ambienceGain) return;
        const note = context.createOscillator();
        const envelope = context.createGain();
        const now = context.currentTime;
        note.type = 'sine';
        note.frequency.setValueAtTime(notes[index++ % notes.length], now);
        envelope.gain.setValueAtTime(0.0001, now);
        envelope.gain.exponentialRampToValueAtTime(0.65, now + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
        note.connect(envelope); envelope.connect(ambienceGain);
        ambienceOscillators.push(note);
        note.onended = () => { note.disconnect(); envelope.disconnect(); ambienceOscillators = ambienceOscillators.filter(active => active !== note); };
        note.start(); note.stop(now + 1.3);
        ambienceTimer = setTimeout(tick, index % 8 === 0 ? 2400 : 750);
      };
      tick();
    }
  },
  stopAmbience() {
    if (ambienceTimer) clearTimeout(ambienceTimer);
    ambienceTimer = undefined;
    ambienceOscillators.forEach((oscillator) => {
      try {
        oscillator.stop();
        oscillator.disconnect();
      } catch {
        // Already stopped.
      }
    });
    ambienceOscillators = [];
    ambienceGain?.disconnect();
    ambienceGain = undefined;
  },
  stopAll() {
    this.stopSpeech(true);
    this.stopAmbience();
  },
};
