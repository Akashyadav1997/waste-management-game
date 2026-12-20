import { describe, expect, it } from 'vitest';
import { defaultSettings, parseSavedProgress } from './storage';

describe('saved progress recovery', () => {
  it('recovers gracefully from invalid JSON', () => {
    expect(parseSavedProgress('{broken')).toEqual({
      version: 1,
      completedChapters: [],
      unlockedChapters: ['kitchen'],
      settings: defaultSettings,
    });
  });

  it('recalculates unlocks from valid completed chapters', () => {
    const save = parseSavedProgress(
      JSON.stringify({
        version: 1,
        completedChapters: ['kitchen'],
        unlockedChapters: [],
        settings: { effects: false },
      }),
    );
    expect(save.unlockedChapters).toEqual(['kitchen']);
    expect(save.settings.effects).toBe(false);
    expect(save.settings.lowQuality).toBe(false);
  });
});


it('migrates old saves and validates narration preferences', () => {
  const saved = (settings: object) => JSON.stringify({ version: 1, completedChapters: [], unlockedChapters: ['kitchen'], settings });
  expect(parseSavedProgress(null).settings.language).toBe('hi');
  expect(parseSavedProgress(saved({ language: 'en' })).settings.language).toBe('en');
  expect(parseSavedProgress(saved({})).settings).toMatchObject({ language: 'hi', browserSpeechFallback: false });
  expect(parseSavedProgress(saved({ language: 'hi', browserSpeechFallback: true })).settings).toMatchObject({ language: 'hi', browserSpeechFallback: true });
  expect(parseSavedProgress(saved({ language: '../../bad', browserSpeechFallback: 'true' })).settings).toMatchObject({ language: 'hi', browserSpeechFallback: false });
});

it('preserves progress and language while restoring only voice identity strings', () => {
  const saved = parseSavedProgress(JSON.stringify({ version: 1, completedChapters: ['kitchen'], unlockedChapters: ['kitchen', 'drain'], settings: { language: 'hi', hindiVoice: { voiceURI: 'google-hi', language: 'hi-IN', name: 'not persisted as a voice object' } } }));
  expect(saved.completedChapters).toEqual(['kitchen']);
  expect(saved.settings.language).toBe('hi');
  expect(saved.settings.hindiVoice).toEqual({ voiceURI: 'google-hi', language: 'hi-IN' });
});
