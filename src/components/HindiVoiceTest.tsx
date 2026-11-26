import { useGameStore } from '../state/gameStore';
import { resolveHindiVoice } from '../game/voicePreference';
import { useEffect, useRef, useState } from 'react';
import { audioController } from '../game/audio';

const sentence = 'नमस्ते। ज्योति की स्वच्छ दुनिया में आपका स्वागत है। चलिए खेल शुरू करें।';

/** Shared browser-local Hindi voice preference and independent listening test. */
export function HindiVoiceTest() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const preference = useGameStore(state => state.settings.hindiVoice);
  const updateSettings = useGameStore(state => state.updateSettings);
  const selected = preference?.voiceURI ?? '';
  const resolved = resolveHindiVoice(voices, preference);
  const [status, setStatus] = useState('Loading Hindi voices…');
  const current = useRef<SpeechSynthesisUtterance | undefined>(undefined);
  useEffect(() => {
    if (!('speechSynthesis' in window)) { setStatus('Speech synthesis unavailable.'); return; }
    const update = () => {
      const available = speechSynthesis.getVoices().filter(v => /^hi(?:[-_]|$)/i.test(v.lang));
      setVoices(available);
      setStatus(available.length ? `${available.length} Hindi voice(s) available. Listen to confirm the complete sentence.` : 'No Hindi voice available yet.');
    };
    const stop = () => {
      if (!current.current) return;
      console.info('[Hindi direct test] cancelled before game narration');
      current.current.onstart = current.current.onend = current.current.onerror = null;
      speechSynthesis.cancel();
      current.current = undefined;
    };
    window.addEventListener('stop-hindi-direct-test', stop);
    speechSynthesis.addEventListener('voiceschanged', update);
    update();
    return () => {
      window.removeEventListener('stop-hindi-direct-test', stop);
      speechSynthesis.removeEventListener('voiceschanged', update);
      if (current.current) {
        console.info('[Hindi direct test] cancelled on leaving landing page');
        current.current.onstart = current.current.onend = current.current.onerror = null;
        speechSynthesis.cancel();
        current.current = undefined;
      }
    };
  }, []);
  return <details className="hindi-voice-test">
    <summary>Hindi voice and listening test</summary>
    <p lang="hi">{sentence}</p>
    <label>Hindi voice <select value={selected} onChange={e => {
      window.dispatchEvent(new Event('stop-hindi-direct-test'));
      const voice = voices.find(v => v.voiceURI === e.target.value);
      updateSettings({ hindiVoice: voice ? { voiceURI: voice.voiceURI, language: voice.lang } : undefined });
    }}>
      <option value="">Automatic Hindi voice</option>
      {preference && !resolved && <option value={preference.voiceURI}>Saved voice is not available yet</option>}
      {voices.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
    </select></label>
    <button type="button" disabled={!resolved} onClick={() => {
      // Cancel existing game speech once BEFORE this independent utterance.
      audioController.stopSpeech();
      speechSynthesis.cancel();
      const voice = resolveHindiVoice(speechSynthesis.getVoices(), useGameStore.getState().settings.hindiVoice);
      if (!voice) { setStatus('Selected Hindi voice is unavailable. Choose an available voice.'); return; }
      const utterance = new SpeechSynthesisUtterance(sentence);
      current.current = utterance;
      utterance.voice = voice;
      utterance.lang = 'hi-IN';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;
      const details = { text: JSON.stringify(utterance.text), language: utterance.lang, voice: voice.name, voiceLanguage: voice.lang, voiceURI: voice.voiceURI, rate: utterance.rate, pitch: utterance.pitch };
      console.info('[Hindi direct test] submitted', details);
      utterance.onstart = () => { console.info('[Hindi direct test] start', details); setStatus(`Started with ${voice.name}. Listen for the entire sentence.`); };
      utterance.onend = e => { console.info('[Hindi direct test] end', { ...details, charIndex: e.charIndex, elapsedTime: e.elapsedTime }); current.current = undefined; setStatus('Browser reported end. Did you hear the complete sentence, or only “comma”?'); };
      utterance.onerror = e => { console.warn('[Hindi direct test] error', { ...details, error: e.error }); current.current = undefined; setStatus(`Speech error: ${e.error}`); };
      try { if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(utterance); }
      catch (error) { console.warn('[Hindi direct test] exception', error); current.current = undefined; setStatus('Speech request failed; see console.'); }
    }}>Speak direct Hindi sentence</button>
    <button type="button" onClick={() => { speechSynthesis.cancel(); current.current = undefined; setStatus('Stopped.'); }}>Stop test</button>
    <p>Saved for Preview, Let’s Play and browser narration in this browser.</p>
    <p role="status">{preference && !resolved ? 'Waiting for your saved voice. It will not be replaced automatically.' : status}</p>
  </details>;
}
