import { beforeEach, expect, it } from 'vitest';
import { availableChapters, getChapter } from '../chapters';
import { getShopTrack, shopItems, type LearningProfile } from './catalogue';
import { useGameStore } from '../../state/gameStore';
import { parseSavedProgress, defaultSettings, loadProgress } from '../../state/storage';
import { getWasteItem } from '../wasteItems';
import { getFeedback } from '../../game/rules';

const salon = { profession: 'Shopkeeper', subcategory: 'Salon' };
const confectionery = { profession: 'Shopkeeper', subcategory: 'Confectionery shop' };
beforeEach(() => useGameStore.getState().resetProgress());

it.each([salon, { ...salon, subcategory: 'Beauty parlour' }, { ...salon, subcategory: 'Salon and beauty parlour' }, confectionery])('shows exactly two chapters for $subcategory', profile => {
  expect(availableChapters(profile).map(chapter => chapter.order)).toEqual([1, 2]);
  expect(availableChapters(profile)[1].id).toBe(getShopTrack(profile));
});
it.each([undefined, { profession: 'Student', subcategory: 'Salon' }, { profession: 'Shopkeeper', subcategory: 'General store' }, { profession: 'Shopkeeper', subcategory: '' }])('keeps other players on Chapter 1', profile => {
  expect(availableChapters(profile).map(chapter => chapter.id)).toEqual(['kitchen']);
});
it('imports the complete sample salon and confectionery sheets with valid collection points', () => {
  expect(shopItems.filter(item => item.shop === 'salon')).toHaveLength(90);
  expect(shopItems.filter(item => item.shop === 'confectionery')).toHaveLength(32);
  expect(new Set(shopItems.map(item => item.id)).size).toBe(122);
  for (const item of shopItems) {
    const chapter = getChapter(item.shop)!;
    expect(chapter.itemIds).toContain(item.id);
    expect(chapter.destinationIds).toContain(item.destinationId);
    expect(chapter.destinationIds.filter(id => getFeedback(item.id, id).correct)).toEqual([item.destinationId]);
  }
  expect(shopItems.find(item => item.name === 'Used razor blade')?.sourceBin).toContain('sharps');
  expect(shopItems.find(item => item.name === 'Broken hair dryer')?.destinationId).toBe('ewaste-bin');
});
it.each([salon, confectionery])('completes both chapters, gates the video, and restores the right path for $subcategory', profile => {
  const store = () => useGameStore.getState();
  store().startRegisteredRun(crypto.randomUUID(), profile); store().dismissProgrammeVideo();
  const track = getShopTrack(profile)!;
  store().startChapter(track);
  expect(store().screen).toBe('game');
  expect(store().chapterId).toBe('kitchen');
  for (const chapter of availableChapters(profile)) {
    store().startChapter(chapter.id);
    expect(store().videoPending).toBe(true);
    const firstId = chapter.itemIds[0];
    expect(store().submitDestination(firstId, 'wet-bin').correct).toBe(false);
    expect(store().completedItemIds).toEqual([]);
    store().dismissVideo();
    useGameStore.setState({ status: 'playing' });
    for (const id of chapter.itemIds) {
      const destination = shopItems.find(item => item.id === id)?.destinationId ?? `${getWasteItem(id)!.category}-bin`;
      expect(store().submitDestination(id, destination).correct, id).toBe(true);
    }
    expect(store().status).toBe('chapterComplete');
    store().goNext();
  }
  expect(store().screen).toBe('complete');
  store().hydrate(); store().continueGame();
  expect(store().screen).toBe('complete');
  expect(store().profile).toEqual(profile);
  store().replayChapter(track);
  expect(store().videoPending).toBe(true);
  expect(store().completedItemIds).toEqual([]);
});
it('rejects disabled chapters and another shop, including on replay', () => {
  useGameStore.getState().startRegisteredRun(crypto.randomUUID(), { profession: 'Student', subcategory: '' });
  useGameStore.getState().dismissProgrammeVideo();
  for (const id of ['drain', 'road', 'school', 'flood', 'finale', 'salon', 'confectionery', 'invalid']) {
    useGameStore.getState().startChapter(id); useGameStore.getState().replayChapter(id);
    expect(useGameStore.getState().screen).toBe('game');
    expect(useGameStore.getState().chapterId).toBe('kitchen');
  }
});
it('migrates old saves and removes cross-shop completion and disabled chapters', () => {
  const parsed = parseSavedProgress(JSON.stringify({ version: 1, profile: salon, completedChapters: ['kitchen', 'drain', 'finale', 'confectionery', 'kitchen'], unlockedChapters: ['finale'], lastChapterId: 'drain', settings: defaultSettings }));
  expect(parsed.completedChapters).toEqual(['kitchen']);
  expect(parsed.unlockedChapters).toEqual(['kitchen', 'salon']);
  expect(parsed.lastChapterId).toBe('kitchen');
});
it('keeps only learning choices in the save and clears shop progress when switching', () => {
  useGameStore.getState().startRegisteredRun(crypto.randomUUID(), { ...salon, name: 'Private name', phone: '9876543210' } as LearningProfile);
  expect(loadProgress().profile).toEqual(salon);
  useGameStore.setState({ completedChapters: ['kitchen', 'salon'] });
  useGameStore.getState().startRegisteredRun(crypto.randomUUID(), confectionery);
  expect(useGameStore.getState().completedChapters).toEqual([]);
  expect(useGameStore.getState().unlockedChapters).toEqual(['kitchen']);
});
