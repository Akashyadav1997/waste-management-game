import type { Chapter } from './types';
import { chapterOneLine, type NarrationLanguage, type NarrationLine } from './narration';

type Dialogue = { title: string; intro: [string, string]; instruction: string; complete: string };
export const hindiChapters: Record<string, Dialogue> = {
  salon: { title: 'सैलून और ब्यूटी पार्लर', intro: ['अपने सैलून की चीज़ों को अलग करना सीखें।', 'एक चीज़ चुनें, फिर उसका सही संग्रह स्थान चुनें।'], instruction: 'बाल, पैकेट, स्वच्छता की चीज़ें और उपकरण अलग करें।', complete: 'शाबाश! दुकान का कचरा अलग हो गया है।' },
  confectionery: { title: 'मिठाई की दुकान', intro: ['मिठाई की दुकान में आपका स्वागत है।', 'बची मिठाइयाँ और पैकेट अलग करें।'], instruction: 'एक चीज़ चुनें, फिर उसका सही डिब्बा चुनें।', complete: 'शाबाश! दुकान का कचरा अलग हो गया है।' },
  kitchen: { title: 'नाश्ते के कचरे की छँटाई', intro: ['', ''], instruction: '', complete: '' },
  drain: {
    title: 'नाली में कचरा न डालें',
    intro: ['ज्योति देखती है कि वॉशबेसिन के आसपास खाली पैकेट पड़े हैं।', 'साफ़ पैकेट नीले डिब्बे में डालते हैं। इस्तेमाल की हुई सफ़ाई की चीज़ें सुरक्षित तरीके से लपेटकर पीले डिब्बे में डालते हैं।'],
    instruction: 'बाथरूम का कचरा नीले और पीले डिब्बों में अलग करो। नाली में कोई भी चीज़ मत डालो।',
    complete: 'शाबाश! साफ़ पैकेट नीले डिब्बे में हैं। लपेटा हुआ सफ़ाई का कचरा पीले डिब्बे में है। नाली भी साफ़ है।',
  },
  road: {
    title: 'कचरा लेने का समय',
    intro: ['कचरा लेने वाले कर्मचारी के आने से पहले ज्योति अपने परिवार के साथ कचरा अलग करती है।', 'खाने का कचरा हरे डिब्बे में डालते हैं। साफ़ कागज़ और प्लास्टिक नीले डिब्बे में डालते हैं। सड़क पर कुछ नहीं छोड़ते।'],
    instruction: 'कर्मचारी के आने से पहले घर का गीला और सूखा कचरा अलग करो।',
    complete: 'शाबाश! अलग किया हुआ कचरा देने के लिए तैयार है। सड़क के किनारे कुछ नहीं छोड़ा गया।',
  },
  school: {
    title: 'स्कूल का आँगन',
    intro: ['स्कूल के आँगन में डिब्बे हैं। फिर भी कागज़ और रैपर ज़मीन पर पड़े हैं।', 'शिक्षक की मदद से ज्योति सीखती है कि हर चीज़ किस डिब्बे में डालनी है।'],
    instruction: 'आँगन की चीज़ों को पहचानो। उन्हें सही डिब्बे में डालो।',
    complete: 'शाबाश! आँगन साफ़ हो गया है। अब सब सही डिब्बे इस्तेमाल कर सकते हैं।',
  },
  flood: {
    title: 'सड़क की बंद नाली',
    intro: ['तेज़ बारिश के बाद ज्योति सड़क पर पानी भरा देखती है। पैकेटों ने नाली रोक दी है।', 'ज्योति पानी से दूर रहती है। वह सोचती है कि सुरक्षित तरीके से मदद कैसे मिले।'],
    instruction: 'पानी से दूर रहो। नाली रोकने वाली चीज़ों को पहचानकर खेल में सही डिब्बे में डालो।',
    complete: 'ज्योति ने एक बड़े को नाली के बारे में बताया। वह पानी से दूर रही। नगर निगम के कर्मचारियों ने नाली साफ़ की।',
  },
  finale: {
    title: 'मोहल्ले की चुनौती',
    intro: ['ज्योति अपने परिवार और पड़ोसियों को कचरा अलग करना सिखाती है।', 'अब चारों डिब्बे इस्तेमाल करो। दवाइयाँ, रसायन और बल्ब लाल डिब्बे में जाते हैं। किसी बड़े की मदद लो।'],
    instruction: 'हर चीज़ को पहचानो और चारों में से सही डिब्बा चुनो। ख़तरनाक चीज़ों के लिए किसी बड़े की मदद लो।',
    complete: 'शाबाश! कचरा अलग-अलग दिया जा रहा है। मोहल्ला साफ़ है और सब ज्योति के साथ खुशियाँ मना रहे हैं।',
  },
};

// Short spoken sentences rather than reading technical objectives aloud.
const englishIntros: Record<string, [string, string]> = {
  kitchen: ['Hello! I’m Jyoti. Let’s help Mum sort our breakfast waste.', 'Food scraps go in the green bin. Clean, dry packaging goes in the blue bin. Let’s try it.'],
  drain: ['Jyoti sees empty packets around the washbasin.', 'Clean packaging goes in the blue bin. Safely wrapped hygiene waste goes in the yellow bin.'],
  road: ['Jyoti helps her family get ready for waste collection.', 'Put food scraps in green. Put clean paper and plastic in blue. Keep waste off the road.'],
  school: ['Jyoti finds paper and wrappers in the school courtyard.', 'Let’s help her sort them. Look at each item, then choose its bin.'],
  flood: ['After heavy rain, Jyoti sees a blocked street drain.', 'Stay away from floodwater. Ask an adult to get help.'],
  finale: ['Jyoti is ready to teach her family and neighbours.', 'Use all four bins. Ask an adult for help with medicines, chemicals and lamps.'],
};

export function chapterTitle(chapter: Chapter, language: NarrationLanguage) {
  if (language === 'en') return chapter.title;
  const data = hindiChapters[chapter.id];
  if (!data) throw new Error(`Missing Hindi chapter: ${chapter.id}`);
  return data.title;
}

export function chapterLine(chapter: Chapter, step: 'intro' | 'instruction' | 'complete', language: NarrationLanguage, index = 0): NarrationLine {
  if (language === 'hi' && chapter.id === 'kitchen') {
    const id = step === 'intro' ? index === 0 ? 'ch1.intro.welcome' : 'ch1.intro.bins' : step === 'instruction' ? 'ch1.instruction.sort' : 'ch1.complete';
    // Preserve existing Hindi takes; if missing, use the same saved Hindi browser voice.
    return { ...chapterOneLine(id, language), source: 'recording-first' };
  }
  const data = hindiChapters[chapter.id];
  const text = language === 'hi'
    ? step === 'intro' ? data?.intro[index] : data?.[step]
    : step === 'intro' ? (englishIntros[chapter.id] ?? chapter.intro)[index] : step === 'complete' ? chapter.completion : chapter.objective;
  if (!text?.trim()) throw new Error(`Missing ${language} ${chapter.id}/${step}/${index}`);
  return { text, language, priority: 'instruction', source: 'speech' };
}

export const modalLabels = {
  en: { chapter: 'Chapter', replay: 'Replay narration', next: 'Next', start: 'Let’s help!', complete: 'Chapter complete!', restart: 'Replay chapter', continue: 'Continue', progress: 'Sorted', unavailable: 'Audio unavailable. You can keep reading here.' },
  hi: { chapter: 'अध्याय', replay: 'फिर से सुनें', next: 'आगे', start: 'चलो मदद करें!', complete: 'अध्याय पूरा हुआ!', restart: 'अध्याय फिर खेलें', continue: 'आगे बढ़ें', progress: 'छाँटी गई चीज़ें', unavailable: 'आवाज़ उपलब्ध नहीं है। आप यहाँ पढ़ सकते हैं।' },
};
