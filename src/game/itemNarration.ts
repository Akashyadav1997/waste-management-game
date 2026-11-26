import { binScheme } from '../data/bins';
import type { WasteItem } from './types';
import type { NarrationLanguage, NarrationLine } from './narration';

export type ItemNarrationEvent = 'selection' | 'correct' | 'retry';

/** All chapters share the game's category rules, not a separate spoken sorting matrix. */
export function itemNarration(item: WasteItem, event: ItemNarrationEvent, language: NarrationLanguage): NarrationLine {
  const bin = binScheme.find(candidate => candidate.acceptedCategories.includes(item.category));
  if (!bin) throw new Error(`Missing narration destination for ${item.id}`);
  const englishName = item.displayName.replace(/\s*\([^)]*\)/g, '').replace(/\s*\/\s*/g, ' or ').toLowerCase();
  const instruction = language === 'hi'
    ? `${item.spokenHindi.object} को ${bin.spokenColorHi} डिब्बे में डालते हैं।`
    : `Put the ${englishName} in the ${bin.colorName.toLowerCase()} bin.`;
  return {
    // Primary browser speech deliberately bypasses old generic/missing recordings.
    // It resolves the same saved Hindi voice as the existing fallback and welcome.
    source: 'speech',
    itemId: item.id,
    event,
    language,
    priority: event === 'selection' ? 'item' : 'feedback',
    text: event === 'correct'
      ? language === 'hi' ? 'शाबाश! सही डिब्बा।' : 'Well done! That’s the right bin.'
      : event === 'retry'
        ? language === 'hi' ? `फिर कोशिश करो। ${instruction}` : `Try again. ${instruction}`
        : instruction,
  };
}
