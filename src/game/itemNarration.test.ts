import { describe, expect, it } from 'vitest';
import { wasteItems } from '../data/wasteItems';
import { archivedChapters as chapters } from '../data/chapters';
import { binScheme } from '../data/bins';
import { itemNarration } from './itemNarration';

describe('all playable item dialogue', () => {
  for (const chapter of chapters) {
    it(`covers every item in ${chapter.id}, with the chapter's allowed bin`, () => {
      for (const id of chapter.itemIds) {
        const item = wasteItems.find(candidate => candidate.id === id)!;
        expect(item.spokenHindi.name).toMatch(/[\u0900-\u097f]/);
        expect(item.spokenHindi.object).toMatch(/[\u0900-\u097f]/);
        const bin = binScheme.find(candidate => candidate.acceptedCategories.includes(item.category))!;
        expect(chapter.destinationIds).toContain(bin.id);
        for (const language of ['en', 'hi'] as const) {
          const selection = itemNarration(item, 'selection', language);
          const retry = itemNarration(item, 'retry', language);
          const correct = itemNarration(item, 'correct', language);
          expect(selection.text).toContain(language === 'hi' ? item.spokenHindi.object : item.displayName.replace(/\s*\([^)]*\)/g, '').replace(/\s*\/\s*/g, ' or ').toLowerCase());
          expect(selection.text).toContain(language === 'hi' ? bin.spokenColorHi : bin.colorName.toLowerCase());
          expect(retry.text).toContain(selection.text);
          expect(correct.text).not.toBe(selection.text);
          expect(selection.source).toBe('speech');
          expect(selection.id).toBeUndefined(); // never plays a generic stale recording
        }
      }
    });
  }
  it('uses natural oblique singular and plural Hindi before को', () => {
    expect(itemNarration(wasteItems.find(i => i.id === 'banana-peel')!, 'selection', 'hi').text).toBe('केले के छिलके को हरे डिब्बे में डालते हैं।');
    expect(itemNarration(wasteItems.find(i => i.id === 'vegetable-peels')!, 'selection', 'hi').text).toBe('सब्ज़ियों के छिलकों को हरे डिब्बे में डालते हैं।');
    expect(itemNarration(wasteItems.find(i => i.id === 'empty-plastic-bottle')!, 'selection', 'hi').text).toBe('प्लास्टिक की खाली बोतल को नीले डिब्बे में डालते हैं।');
  });
});
