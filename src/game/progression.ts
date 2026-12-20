import type { LearningProfile } from '../data/shop/catalogue';
import { availableChapters, nextChapterId } from '../data/chapters';

export function calculateUnlocked(completedChapters: string[], profile?: LearningProfile): string[] {
  const completed = new Set(completedChapters);
  const unlocked = new Set<string>(['kitchen']);
  for (const chapter of availableChapters(profile)) {
    if (!chapter.unlockAfter || completed.has(chapter.unlockAfter)) {
      unlocked.add(chapter.id);
    }
  }
  return [...unlocked];
}

export function getNextPlayableChapter(currentChapterId: string, completedChapters: string[], profile?: LearningProfile): string | undefined {
  const next = nextChapterId(currentChapterId, profile);
  if (!next) return undefined;
  return calculateUnlocked(completedChapters, profile).includes(next) ? next : undefined;
}

export function addCompletedItem(completed: string[], itemId: string): string[] {
  return completed.includes(itemId) ? completed : [...completed, itemId];
}

export function addCompletedChapter(completed: string[], chapterId: string): string[] {
  return completed.includes(chapterId) ? completed : [...completed, chapterId];
}
