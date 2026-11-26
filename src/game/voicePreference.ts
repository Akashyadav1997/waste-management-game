export type VoicePreference = { voiceURI: string; language: string };

export function parseVoicePreference(value: unknown): VoicePreference | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Partial<VoicePreference>;
  return typeof candidate.voiceURI === 'string' && candidate.voiceURI.length > 0 &&
    typeof candidate.language === 'string' && /^hi(?:[-_]|$)/i.test(candidate.language)
    ? { voiceURI: candidate.voiceURI, language: candidate.language } : undefined;
}

export function resolveHindiVoice(voices: SpeechSynthesisVoice[], preference?: VoicePreference): SpeechSynthesisVoice | undefined {
  const hindi = voices.filter(v => /^hi(?:[-_]|$)/i.test(v.lang));
  // An explicit choice must wait for that exact voice, never silently substitute.
  if (preference) return hindi.find(v => v.voiceURI === preference.voiceURI && v.lang === preference.language);
  return hindi.find(v => /veena|aditi|kavya|lekha|female/i.test(v.name)) ?? hindi[0];
}
