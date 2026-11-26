import type { NarrationLanguage, NarrationLine } from './narration';

export function welcomeLine(language: NarrationLanguage): NarrationLine {
  return {
    language,
    source: 'speech',
    priority: 'instruction',
    text: language === 'hi'
      ? 'ज्योति की स्वच्छ दुनिया में आपका स्वागत है। चलो, खेलने के लिए एक अध्याय चुनें।'
      : 'Welcome to Jyoti’s Clean World. Let’s choose a chapter to play.',
  };
}
