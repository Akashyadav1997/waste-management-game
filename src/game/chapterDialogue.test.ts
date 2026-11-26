import { expect, it } from 'vitest';
import { chapters } from '../data/chapters';
import { chapterLine, chapterTitle, modalLabels } from './chapterDialogue';
import { narrationPath } from './narration';
import { welcomeLine } from './welcome';
import { ENGLISH_VOICE, resolveEnglishVoice } from './englishVoice';

for (const chapter of chapters) {
  it(`${chapter.id}: every Hindi modal step has Hindi text and no English audio path`, () => {
    expect(chapterTitle(chapter, 'hi')).toMatch(/[\u0900-\u097f]/);
    const lines = [...chapter.intro.map((_, i) => chapterLine(chapter, 'intro', 'hi', i)), chapterLine(chapter, 'instruction', 'hi'), chapterLine(chapter, 'complete', 'hi')];
    for (const line of lines) {
      expect(line.language).toBe('hi');
      expect(line.text).toMatch(/[\u0900-\u097f]/);
      expect(line.text).not.toMatch(/[a-zA-Z]/);
      expect(narrationPath(line) ?? '').not.toContain('/en/');
      expect(line.source).toBe(chapter.id === 'kitchen' ? 'recording-first' : 'speech');
    }
  });
  it(`${chapter.id}: English modals use the same primary browser speech path as items and preview`, () => {
    for (const step of ['intro', 'instruction', 'complete'] as const) {
      expect(chapterLine(chapter, step, 'en').source).toBe('speech');
    }
    expect(welcomeLine('en').source).toBe('speech');
  });
}
it('localises every modal control and fails closed for missing chapter content', () => {
  for (const label of Object.values(modalLabels.hi)) expect(label).toMatch(/[\u0900-\u097f]/);
  expect(() => chapterLine({ ...chapters[0], id: 'missing' }, 'intro', 'hi')).toThrow(/Missing/);
});
it('uses an independent English pace and stable voice preference', () => {
  const voices = [{ name: 'Lekha', lang: 'hi-IN' }, { name: 'Karen', lang: 'en-AU' }, { name: 'Samantha', lang: 'en-US' }] as SpeechSynthesisVoice[];
  expect(resolveEnglishVoice(voices)?.name).toBe('Samantha');
  expect(ENGLISH_VOICE.rate).toBe(0.9);
  expect(resolveEnglishVoice([voices[0]])).toBeUndefined();
});
