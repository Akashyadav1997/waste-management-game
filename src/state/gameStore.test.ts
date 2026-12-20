import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from './gameStore';
import { availableChapters } from '../data/chapters';
import { getWasteItem } from '../data/wasteItems';
import { getSortingRound } from '../game/rounds';
import { clearProgress } from './storage';
const profile = { profession: 'Student', subcategory: '' };
function register() {
  useGameStore.getState().startRegisteredRun(crypto.randomUUID(), profile);
  useGameStore.getState().dismissProgrammeVideo();
}


describe('game store state transitions', () => {
  beforeEach(() => {
    clearProgress();
    useGameStore.getState().resetProgress();
    register();
    useGameStore.getState().startChapter('kitchen');
    useGameStore.getState().dismissVideo();
    useGameStore.setState({ status: 'playing' });
  });

  it('scores a correct item once and keeps the next item playable', () => {
    const first = useGameStore.getState().submitDestination('banana-peel', 'wet-bin');
    expect(first.correct).toBe(true);
    expect(useGameStore.getState().status).toBe('playing');
    expect(useGameStore.getState().completedItemIds).toEqual(['banana-peel']);
    expect(useGameStore.getState().sortedDestinations['banana-peel']).toBe('wet-bin');

    useGameStore.getState().submitDestination('banana-peel', 'wet-bin');
    expect(useGameStore.getState().completedItemIds).toEqual(['banana-peel']);

    useGameStore.getState().submitDestination('clean-paper', 'dry-bin');
    expect(useGameStore.getState().completedItemIds).toEqual(['banana-peel', 'clean-paper']);
  });

  it('allows another item after feedback is closed', () => {
    useGameStore.getState().submitDestination('banana-peel', 'wet-bin');
    useGameStore.getState().closeFeedback();
    useGameStore.getState().submitDestination('clean-paper', 'dry-bin');
    expect(useGameStore.getState().completedItemIds).toEqual(['banana-peel', 'clean-paper']);
  });

  it('rejects bins and items that are not available in the active chapter', () => {
    const wrongBin = useGameStore.getState().submitDestination('banana-peel', 'hazardous-bin');
    expect(wrongBin.correct).toBe(false);
    expect(wrongBin.message).toMatch(/not available/i);

    const wrongItem = useGameStore.getState().submitDestination('used-battery', 'hazardous-bin');
    expect(wrongItem.correct).toBe(false);
    expect(useGameStore.getState().completedItemIds).toEqual([]);
  });
});


it('rejects hidden-round items and completes only after every chapter item is sorted', () => {
  useGameStore.getState().resetProgress();
  register();
  for (const chapter of availableChapters()) {
    useGameStore.getState().startChapter(chapter.id);
    useGameStore.getState().dismissVideo();
    useGameStore.setState({ status: 'playing' });
    const hiddenId = chapter.itemIds[chapter.itemsPerRound ?? 3];
    useGameStore.getState().selectItem(hiddenId);
    expect(useGameStore.getState().selectedItemId).toBeUndefined();
    expect(useGameStore.getState().submitDestination(hiddenId, `${getWasteItem(hiddenId)!.category}-bin`).correct).toBe(false);
    expect(useGameStore.getState().completedItemIds).toEqual([]);
    for (const id of chapter.itemIds) {
      const state = useGameStore.getState();
      expect(state.status).toBe('playing');
      expect(getSortingRound(chapter, state.completedItemIds).itemIds).toContain(id);
      expect(state.submitDestination(id, `${getWasteItem(id)!.category}-bin`).correct).toBe(true);
    }
    expect(useGameStore.getState().status).toBe('chapterComplete');
    expect(useGameStore.getState().completedChapters).toContain(chapter.id);
  }
  useGameStore.getState().replayChapter('kitchen');
  expect(useGameStore.getState().completedItemIds).toEqual([]);
});


it('persists language and preserves preferences when starting a new game', () => {
  useGameStore.getState().updateSettings({ language: 'hi', browserSpeechFallback: true });
  useGameStore.getState().hydrate();
  expect(useGameStore.getState().settings.language).toBe('hi');
  register();
  expect(useGameStore.getState().settings).toMatchObject({ language: 'hi', browserSpeechFallback: true });
  useGameStore.getState().resetProgress();
});

it('retains a completed registered run on skip/reload and isolates the next participant', async () => {
  const { loadProgress } = await import('./storage');
  useGameStore.getState().resetProgress();
  register();
  const firstRun = useGameStore.getState().run.id;
  for (const chapter of availableChapters()) {
    useGameStore.getState().startChapter(chapter.id);
    useGameStore.getState().dismissVideo();
    useGameStore.setState({ status: 'playing' });
    for (const id of chapter.itemIds) useGameStore.getState().submitDestination(id, `${getWasteItem(id)!.category}-bin`);
  }
  expect(loadProgress().completedChapters).toHaveLength(1);
  expect(loadProgress().run?.id).toBe(firstRun);
  useGameStore.getState().goNext();
  useGameStore.getState().dismissInvitation();
  useGameStore.getState().hydrate();
  useGameStore.getState().continueGame();
  expect(useGameStore.getState().screen).toBe('complete');
  expect(useGameStore.getState().run.invitationDismissed).toBe(true);
  const id = useGameStore.getState().prepareRegistration();
  expect(useGameStore.getState().prepareRegistration()).toBe(id);
  useGameStore.getState().hydrate();
  expect(useGameStore.getState().prepareRegistration()).toBe(id);
  useGameStore.getState().acknowledgeAchievement(firstRun, id);
  expect(loadProgress().run).toMatchObject({ registrationId: id, achievementSaved: true });
  register();
  expect(useGameStore.getState().run.id).not.toBe(firstRun);
  expect(useGameStore.getState().run.registrationId).not.toBe(id);
  useGameStore.getState().acknowledgeAchievement(firstRun, id);
  expect(useGameStore.getState().run.registrationId).not.toBe(id);
});

it('links a participant after successful registration', () => {
  const id = crypto.randomUUID();
  useGameStore.getState().startRegisteredRun(id, profile);
  expect(useGameStore.getState().run.registrationId).toBe(id);
  useGameStore.getState().hydrate();
  expect(useGameStore.getState().run.registrationId).toBe(id);
  register();
  expect(useGameStore.getState().run.registrationId).not.toBe(id);
});

it('preselects Hindi on load over saved English without losing progress or blocking English', async () => {
  const { saveProgress, defaultSettings } = await import('./storage');
  const run = { id: crypto.randomUUID() };
  saveProgress({ version: 1, run, completedChapters: ['kitchen'], unlockedChapters: ['kitchen', 'drain'], lastChapterId: 'drain', settings: { ...defaultSettings, language: 'en', narrationVolume: 0.6 } });
  useGameStore.getState().hydrate();
  expect(useGameStore.getState().settings).toMatchObject({ language: 'hi', narrationVolume: 0.6 });
  expect(useGameStore.getState().completedChapters).toEqual(['kitchen']);
  expect(useGameStore.getState().run.id).toBe(run.id);
  useGameStore.getState().updateSettings({ language: 'en' });
  useGameStore.getState().continueGame();
  expect(useGameStore.getState().settings.language).toBe('en');
  useGameStore.getState().hydrate();
  expect(useGameStore.getState().settings.language).toBe('hi');
});
