import type { LearningProfile } from '../data/shop/catalogue';
import { audioController } from '../game/audio';
import { getSortingRound } from '../game/rounds';
import { create } from 'zustand';
import { availableChapters, firstChapterId, getChapter } from '../data/chapters';
import { addCompletedChapter, addCompletedItem, calculateUnlocked } from '../game/progression';
import { chapterCompleted, getFeedback } from '../game/rules';
import type { Feedback, GameSettings, GameStatus, SavedProgress, RunIdentity } from '../game/types';
import { clearProgress, createDefaultSave, defaultSettings, loadProgress, saveProgress } from './storage';

type Screen = 'title' | 'registration' | 'programmeIntro' | 'game' | 'complete';

type GameState = {
  profile?: LearningProfile;
  dismissProgrammeVideo: () => void;
  videoPending: boolean;
  dismissVideo: () => void;
  run: RunIdentity;
  prepareRegistration: () => string;
  acknowledgeAchievement: (runId: string, registrationId: string) => void;
  dismissInvitation: () => void;
  startRegisteredRun: (registrationId: string, profile: LearningProfile) => void;
  screen: Screen;
  status: GameStatus;
  chapterId: string;
  selectedItemId?: string;
  completedItemIds: string[];
  sortedDestinations: Record<string, string>;
  completedChapters: string[];
  unlockedChapters: string[];
  feedback?: Feedback;
  settings: GameSettings;
  saveAvailable: boolean;
  busy: boolean;
  hydrate: () => void;
  startNew: () => void;
  continueGame: () => void;
  openTitle: () => void;
  startChapter: (chapterId: string) => void;
  replayChapter: (chapterId: string) => void;
  selectItem: (itemId?: string) => void;
  submitDestination: (itemId: string, destinationId: string) => Feedback;
  closeFeedback: () => void;
  completeChapter: () => void;
  goNext: () => void;
  updateSettings: (settings: Partial<GameSettings>) => void;
  resetProgress: () => void;
};

function persist(state: Pick<GameState, 'completedChapters' | 'unlockedChapters' | 'chapterId' | 'settings' | 'run' | 'profile'>): void {
  const progress: SavedProgress = {
    version: 1,
    profile: state.profile,
    run: state.run,
    completedChapters: state.completedChapters,
    unlockedChapters: state.unlockedChapters,
    lastChapterId: state.chapterId,
    settings: state.settings,
  };
  saveProgress(progress);
}

export const useGameStore = create<GameState>((set, get) => ({
  profile: undefined,
  videoPending: false,
  dismissVideo: () => set({ videoPending: false, status: get().chapterId === 'kitchen' ? 'intro' : 'playing' }),
  dismissProgrammeVideo: () => {
    if (!get().run.registrationId || !get().profile) return;
    set({ run: { ...get().run, programmeIntroSeen: true } });
    get().startChapter(firstChapterId);
    // The registration video is also Chapter 1's entry video: do not show it twice.
    get().dismissVideo();
  },
  run: { id: crypto.randomUUID() },
  screen: 'title',
  status: 'intro',
  chapterId: firstChapterId,
  completedItemIds: [],
  sortedDestinations: {},
  completedChapters: [],
  unlockedChapters: [firstChapterId],
  settings: defaultSettings,
  saveAvailable: false,
  busy: false,
  hydrate: () => {
    const progress = loadProgress();
    set({
      run: progress.run ?? { id: crypto.randomUUID() },
      profile: progress.profile,
      completedChapters: progress.completedChapters,
      unlockedChapters: progress.unlockedChapters,
      chapterId: progress.lastChapterId ?? firstChapterId,
      // Each app visit starts in Hindi; the toggle can select English for this visit.
      settings: { ...progress.settings, language: 'hi' },
      saveAvailable: Boolean(progress.run?.registrationId && progress.profile),
    });
    if (progress.lastChapterId || progress.completedChapters.length) persist(get());
  },
  prepareRegistration: () => {
    const state = get();
    const id = state.run.registrationId ?? state.run.pendingRegistrationId ?? crypto.randomUUID();
    const run = { ...state.run, pendingRegistrationId: id };
    persist({ ...state, run });
    set({ run });
    return id;
  },
  acknowledgeAchievement: (runId, registrationId) => {
    const state = get();
    if (state.run.id !== runId) return; // A late response must not attach to the next child.
    const run = { ...state.run, registrationId, achievementSaved: true };
    persist({ ...state, run });
    set({ run });
  },
  dismissInvitation: () => {
    const run = { ...get().run, invitationDismissed: true };
    persist({ ...get(), run });
    set({ run });
  },
  startRegisteredRun: (registrationId, { profession, subcategory }) => {
    audioController.stopAll();
    clearProgress();
    const fresh = createDefaultSave();
    set({
      run: { id: crypto.randomUUID(), registrationId, programmeIntroSeen: false },
      profile: { profession, subcategory },
      screen: 'programmeIntro',
      videoPending: false,
      status: 'intro',
      chapterId: firstChapterId,
      selectedItemId: undefined,
      completedItemIds: [],
      sortedDestinations: {},
      completedChapters: fresh.completedChapters,
      unlockedChapters: fresh.unlockedChapters,
      feedback: undefined,
      saveAvailable: true,
      busy: false,
    });
    persist(get());
  },
  // Opening the form does not discard an existing participant's saved run.
  startNew: () => {
    audioController.stopAll();
    set({ screen: 'registration', videoPending: false, selectedItemId: undefined, feedback: undefined });
  },
  continueGame: () => {
    const progress = loadProgress();
    if (!progress.run?.registrationId || !progress.profile) { get().startNew(); return; }
    const chapterId = progress.lastChapterId && progress.unlockedChapters.includes(progress.lastChapterId) ? progress.lastChapterId : firstChapterId;
    set({
      screen: !progress.run.programmeIntroSeen ? 'programmeIntro' : 'complete',
      status: 'intro',
      chapterId,
      run: progress.run ?? { id: crypto.randomUUID() },
      profile: progress.profile,
      completedChapters: progress.completedChapters,
      unlockedChapters: progress.unlockedChapters,
      settings: progress.settings,
      saveAvailable: true,
    });
    if (progress.run.programmeIntroSeen) {
      const next = availableChapters(progress.profile).find(chapter => !progress.completedChapters.includes(chapter.id));
      if (next) get().startChapter(next.id);
    }
  },
  openTitle: () => set({ screen: 'title', status: 'intro', selectedItemId: undefined, feedback: undefined }),
  startChapter: (chapterId) => {
    if (!get().run.registrationId || !get().profile) { get().startNew(); return; }
    if (!get().run.programmeIntroSeen) { set({ screen: 'programmeIntro' }); return; }
    if (!get().unlockedChapters.includes(chapterId) || !availableChapters(get().profile).some(chapter => chapter.id === chapterId)) return;
    audioController.stopSpeech(true);
    set({
      screen: 'game',
      videoPending: true,
      status: 'intro',
      chapterId,
      selectedItemId: undefined,
      completedItemIds: [],
      sortedDestinations: {},
      feedback: undefined,
      busy: false,
    });
    persist({ ...get(), chapterId });
  },
  replayChapter: (chapterId) => get().startChapter(chapterId),
  selectItem: (itemId) => {
    const state = get();
    if (!state.run.registrationId || !state.run.programmeIntroSeen || state.screen !== 'game' || state.videoPending || state.busy || state.status !== 'playing' || state.completedItemIds.includes(itemId ?? '')) return;
    const chapter = getChapter(state.chapterId);
    if (itemId && (!chapter || !getSortingRound(chapter, state.completedItemIds).itemIds.includes(itemId))) return;
    set({ selectedItemId: itemId, status: itemId ? 'playing' : get().status });
  },
  submitDestination: (itemId, destinationId) => {
    const state = get();
    const chapter = getChapter(state.chapterId);
    if (!state.run.registrationId || !state.run.programmeIntroSeen || state.screen !== 'game' || state.videoPending || state.busy || state.status !== 'playing' || !chapter || state.completedItemIds.includes(itemId)) {
      return { itemId, destinationId, correct: false, title: 'Not ready', message: 'Start the chapter and choose an available item first.' };
    }

    if (!getSortingRound(chapter, state.completedItemIds).itemIds.includes(itemId) || !chapter.destinationIds.includes(destinationId)) {
      return {
        itemId,
        destinationId,
        correct: false,
        title: 'Try again',
        message: 'That item or bin is not available in this chapter.',
      };
    }

    const feedback = getFeedback(itemId, destinationId);
    const completedItemIds = feedback.correct ? addCompletedItem(state.completedItemIds, itemId) : state.completedItemIds;
    const sortedDestinations = feedback.correct ? { ...state.sortedDestinations, [itemId]: destinationId } : state.sortedDestinations;
    const nextStatus = feedback.correct && chapterCompleted(chapter, completedItemIds) ? 'chapterComplete' : 'playing';
    const completedChapters =
      nextStatus === 'chapterComplete' ? addCompletedChapter(state.completedChapters, chapter.id) : state.completedChapters;
    const unlockedChapters = calculateUnlocked(completedChapters, state.profile);

    // Commit local completion before rendering the celebration or its invitation.
    persist({ ...state, completedChapters, unlockedChapters });
    set({
      feedback,
      completedItemIds,
      sortedDestinations,
      selectedItemId: undefined,
      status: nextStatus,
      completedChapters,
      unlockedChapters,
      saveAvailable: true,
      busy: false,
    });

    return feedback;
  },
  closeFeedback: () => {
    if (get().status === 'chapterComplete') return;
    set({ feedback: undefined, status: 'playing', busy: false });
  },
  completeChapter: () => set({ status: 'chapterComplete', feedback: undefined }),
  goNext: () => {
    const state = get();
    if (!state.run.registrationId || !state.profile) { get().startNew(); return; }
    if (!state.run.programmeIntroSeen) { set({ screen: 'programmeIntro' }); return; }
    const chapters = availableChapters(state.profile);
    const current = chapters.find((chapter) => chapter.id === state.chapterId);
    const next = current ? chapters.find((chapter) => chapter.order === current.order + 1) : undefined;
    if (!next) {
      set({ screen: 'complete', status: 'chapterComplete' });
      return;
    }
    if (state.unlockedChapters.includes(next.id)) {
      get().startChapter(next.id);
    } else {
      get().startChapter(firstChapterId);
    }
  },
  updateSettings: (settings) => {
    const next = { ...get().settings, ...settings };
    audioController.configure(next, get().settings);
    set({ settings: next });
    persist({ ...get(), settings: next });
  },
  resetProgress: () => {
    audioController.stopAll();
    clearProgress();
    const fresh = createDefaultSave();
    set({
      run: { id: crypto.randomUUID() },
      profile: undefined,
      videoPending: false,
      screen: 'title',
      status: 'intro',
      chapterId: firstChapterId,
      selectedItemId: undefined,
      completedItemIds: [],
      sortedDestinations: {},
      completedChapters: fresh.completedChapters,
      unlockedChapters: fresh.unlockedChapters,
      feedback: undefined,
      settings: fresh.settings,
      saveAvailable: false,
      busy: false,
    });
  },
}));
