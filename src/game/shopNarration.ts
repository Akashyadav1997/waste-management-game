import names from '../data/shop/hindiNames.json';
import { shopBins, shopHandling, type ShopItem } from '../data/shop/catalogue';
import type { NarrationLanguage, NarrationLine } from './narration';
import type { Chapter } from './types';

const hindiNames: Record<string, string> = names;
export const hindiShopBins: Record<string, string> = {
  'wet-bin': 'गीला कचरा', 'dry-bin': 'सूखा कचरा', 'sanitary-bin': 'स्वच्छता कचरा',
  'hazardous-bin': 'विशेष देखभाल', 'ewaste-bin': 'ई-कचरा संग्रह',
};
export function shopItemName(item: ShopItem, language: NarrationLanguage): string {
  return language === 'hi' ? hindiNames[item.id] : item.name;
}
export function shopBinName(id: string, language: NarrationLanguage): string {
  return language === 'hi' ? hindiShopBins[id] : shopBins.find(bin => bin.id === id)!.label;
}
export function shopHandlingText(item: ShopItem, language: NarrationLanguage): string {
  if (language === 'en') return shopHandling(item);
  if (item.sourceBin.includes('sharps')) return 'किसी बड़े की मदद लें। ब्लेड और सुई को ऐसे मज़बूत डिब्बे में रखें जिसमें छेद न हो सके।';
  if (item.sourceBin.includes('*')) return 'इस खेल में बाल और नाखून गीले कचरे में हैं। जहाँ अलग संग्रह होता है, वहाँ इन्हें अलग रखें।';
  if (item.destinationId === 'ewaste-bin') return 'बिजली के इस सामान को अलग रखें और ई-कचरा संग्रह करने वाले को दें।';
  if (item.destinationId === 'hazardous-bin') return 'इसे विशेष संग्रह के लिए अलग रखें। किसी बड़े की मदद लें। रसायन नाली में न डालें।';
  if (item.destinationId === 'sanitary-bin') return 'इस्तेमाल की हुई स्वच्छता की चीज़ों को सुरक्षित लपेटें और अलग संग्रह में रखें।';
  if (item.destinationId === 'dry-bin') return 'इसे सूखा रखें और खाने से अलग करें। खाली पैकेट में ख़तरनाक रसायन नहीं होने चाहिए।';
  return 'बचे हुए प्राकृतिक पदार्थों को पैकेट और रैपर से अलग रखें।';
}
export function shopItemLine(item: ShopItem, event: 'selection' | 'correct' | 'retry', language: NarrationLanguage): NarrationLine {
  const name = shopItemName(item, language);
  const bin = shopBinName(item.destinationId, language);
  const text = event === 'selection'
    ? language === 'hi' ? `${name}। ध्यान से देखो और सही संग्रह स्थान चुनो।` : `${name}. Take a closer look, then choose its collection point.`
    : event === 'correct'
      ? language === 'hi' ? `शाबाश! ${bin} सही है। ${shopHandlingText(item, language)}` : `Well done! ${bin} is right. ${shopHandlingText(item, language)}`
      : language === 'hi' ? `फिर कोशिश करो। ${name} को ${bin} के साथ रखो।` : `Try again. ${name} belongs with ${bin.toLowerCase()}.`;
  return { text, language, source: 'speech', priority: event === 'selection' ? 'item' : 'feedback', itemId: item.id, event };
}
export function shopSceneLine(chapter: Chapter, language: NarrationLanguage, complete = false): NarrationLine {
  const text = complete
    ? language === 'hi' ? 'शाबाश! तुमने दुकान का सारा कचरा सही तरह से अलग कर दिया।' : 'Wonderful! You sorted everything in the shop. Let’s celebrate your clean-world skills!'
    : chapter.id === 'salon'
      ? language === 'hi' ? 'ज्योति के साथ सैलून में आपका स्वागत है! बाल, खाली बोतलें और इस्तेमाल की हुई चीज़ें अलग करेंगे। पहले एक चीज़ चुनो, फिर सही डिब्बा।' : 'Welcome to the salon with Jyoti! Let’s separate hair, empty bottles and used supplies. Choose an item, then its collection point.'
      : language === 'hi' ? 'मिठाई की दुकान में आपका स्वागत है! बची हुई मिठाई और पैकेट अलग करेंगे। एक चीज़ चुनो, फिर सही डिब्बा।' : 'Welcome to the sweet shop! Let’s separate leftover treats from their packaging. Pick an item, then choose its collection point.';
  return { text, language, source: 'speech', priority: 'instruction' };
}
