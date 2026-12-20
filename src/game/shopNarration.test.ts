import { expect, it } from 'vitest';
import { shopItems } from '../data/shop/catalogue';
import { shopItemLine, shopItemName, shopHandlingText, shopSceneLine } from './shopNarration';
import { getChapter } from '../data/chapters';

it('provides Hindi and English names, guidance and feedback for every workbook item', () => {
  for (const item of shopItems) {
    expect(shopItemName(item, 'hi'), item.id).toMatch(/[\u0900-\u097f]/);
    expect(shopItemName(item, 'en')).toBe(item.name);
    for (const event of ['selection', 'correct', 'retry'] as const) {
      for (const language of ['en', 'hi'] as const) {
        const line = shopItemLine(item, event, language);
        expect(line).toMatchObject({ source: 'speech', itemId: item.id, event, language });
        expect(line.text.length).toBeGreaterThan(15);
        if (language === 'hi') expect(line.text).not.toMatch(/[a-zA-Z]/);
      }
    }
  }
});
it('keeps special collection guidance in the spoken feedback', () => {
  const blade = shopItems.find(item => item.name === 'Used razor blade')!;
  const dryer = shopItems.find(item => item.name === 'Broken hair dryer')!;
  expect(shopItemLine(blade, 'correct', 'en').text).toContain('puncture-resistant');
  expect(shopHandlingText(dryer, 'hi')).toContain('ई-कचरा');
  expect(shopItemLine(dryer, 'retry', 'en').text).toContain('e-waste');
});
it.each(['salon', 'confectionery'])('has distinct bilingual intro and completion for %s', id => {
  for (const lang of ['en', 'hi'] as const) {
    const intro = shopSceneLine(getChapter(id)!, lang);
    const done = shopSceneLine(getChapter(id)!, lang, true);
    expect(intro.text).not.toBe(done.text);
    expect(intro).toMatchObject({ source: 'speech', language: lang, priority: 'instruction' });
  }
});
