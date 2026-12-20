import { availableChapters } from '../data/chapters';
import { professions } from '../registration/model';
import { parseVoicePreference } from '../game/voicePreference';
import type { GameSettings, SavedProgress, RunIdentity } from '../game/types';
import { calculateUnlocked } from '../game/progression';

export const STORAGE_KEY = 'waste-management-game:v1';

export const defaultSettings: GameSettings = {
  language: 'hi',
  browserSpeechFallback: false,
  effects: true,
  narration: true,
  ambience: false,
  reducedMotion: false,
  lowQuality: false,
  effectsVolume: 0.72,
  narrationVolume: 0.9,
  ambienceVolume: 0.18,
};

export function createDefaultSave(): SavedProgress {
  return {
    version: 1,
    completedChapters: [],
    unlockedChapters: ['kitchen'],
    settings: defaultSettings,
  };
}

function parseRun(value: unknown): RunIdentity | undefined {
  if (!value || typeof value !== 'object') return;
  const run = value as RunIdentity;
  const id = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9-]{36}$/.test(v);
  if (!id(run.id)) return;
  return { id: run.id, programmeIntroSeen: run.programmeIntroSeen === true, registrationId: id(run.registrationId) ? run.registrationId : undefined,
    pendingRegistrationId: id(run.pendingRegistrationId) ? run.pendingRegistrationId : undefined,
    achievementSaved: run.achievementSaved === true, invitationDismissed: run.invitationDismissed === true };
}

export function parseSavedProgress(raw: string | null): SavedProgress {
  if (!raw) return createDefaultSave();
  try {
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.completedChapters) ||
      !Array.isArray(parsed.unlockedChapters) ||
      typeof parsed.settings !== 'object' ||
      parsed.settings === null
    ) {
      return createDefaultSave();
    }

    const profile = parsed.profile && professions.includes(parsed.profile.profession as typeof professions[number]) && typeof parsed.profile.subcategory === 'string'
      ? { profession: parsed.profile.profession, subcategory: parsed.profile.subcategory } : undefined;
    const allowed = availableChapters(profile).map(chapter => chapter.id);
    const completedChapters = [...new Set(parsed.completedChapters.filter((value): value is string => typeof value === 'string' && allowed.includes(value)))];
    return {
      version: 1,
      run: parseRun(parsed.run),
      profile,
      completedChapters,
      unlockedChapters: calculateUnlocked(completedChapters, profile),
      lastChapterId: typeof parsed.lastChapterId === 'string' && allowed.includes(parsed.lastChapterId) ? parsed.lastChapterId : parsed.lastChapterId ? 'kitchen' : undefined,
      settings: {
        ...defaultSettings,
        ...parsed.settings,
        hindiVoice: parseVoicePreference(parsed.settings.hindiVoice),
        language: parsed.settings.language === 'en' || parsed.settings.language === 'hi' ? parsed.settings.language : defaultSettings.language,
        browserSpeechFallback: parsed.settings.browserSpeechFallback === true,
        effects:
          typeof (parsed.settings as Partial<GameSettings>).effects === 'boolean'
            ? (parsed.settings as Partial<GameSettings>).effects!
            : ((parsed.settings as Partial<GameSettings> & { sound?: boolean }).sound ?? defaultSettings.effects),
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function loadProgress(storage: Pick<Storage, 'getItem'> = localStorage): SavedProgress {
  return parseSavedProgress(storage.getItem(STORAGE_KEY));
}

export function saveProgress(progress: SavedProgress, storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function clearProgress(storage: Pick<Storage, 'removeItem'> = localStorage): void {
  storage.removeItem(STORAGE_KEY);
}
