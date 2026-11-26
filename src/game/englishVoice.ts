/** Independent of Hindi identity, pace and pitch. All English speech uses this policy. */
export const ENGLISH_VOICE = { rate: 0.9, pitch: 1 };
const preferred = [/\bsamantha\b/i, /\bkaren\b/i, /\bmoira\b/i, /\btessa\b/i, /\bfiona\b/i, /\bvictoria\b/i, /\bzira\b/i, /\bsusan\b/i, /\bhazel\b/i, /\bfemale\b/i];
export function resolveEnglishVoice(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter(v => /^en(?:[-_]|$)/i.test(v.lang));
  return preferred.map(name => english.find(v => v.localService && name.test(v.name)) ?? english.find(v => name.test(v.name))).find(Boolean);
}
