# Chapter 1 narration — draft for review

Voice direction: warm, gentle and conversational; clear sentences, unhurried pauses, no exaggerated child voice. English and Hindi should feel natural in their own language. Listen for “Jyoti / ज्योति” and the waste-sorting terms. No text or audio is approved yet.

## Five sample lines per language

| Stable ID | English | हिन्दी |
| --- | --- | --- |
| `ch1.intro.welcome` | Hi, I'm Jyoti! Let's help Mum sort the waste from breakfast. | नमस्ते! मैं ज्योति हूँ। चलो, नाश्ते के बाद कचरा अलग करने में माँ की मदद करें। |
| `ch1.intro.bins` | Food scraps go in the green bin. Clean, dry packaging goes in the blue bin. Let’s try it together. | खाने का बचा हुआ हिस्सा हरे डिब्बे में डालते हैं। साफ़ और सूखी पैकिंग नीले डिब्बे में जाती है। चलो, साथ में करके देखें। |
| `ch1.instruction.sort` | First, choose an item. Then, tap the bin it belongs in. Take your time. | पहले कोई चीज़ चुनो। फिर उसके सही डिब्बे पर टैप करो। आराम से, कोई जल्दी नहीं है। |
| `ch1.item.empty-plastic-bottle.handling` | Empty plastic bottle. Empty the bottle, rinse it, and let it dry. Keep it out of drains. | प्लास्टिक की खाली बोतल। बोतल खाली करो, पानी से साफ़ करो और सूखने दो। इसे नाली में मत डालना। |
| `ch1.complete` | Lovely work! We’ve sorted the breakfast waste. Now, let’s wash our hands. | बहुत अच्छे! हमने नाश्ते का कचरा अलग कर लिया। अब हाथ धो लें। |

## Full chapter draft

Generated from `src/data/narration/chapter1.json`; edit that source first. The generator reads the JSON, not this review document. There are 66 lines per language, covering the two intros, the sorting instruction, retries, completion and all 15 items.

| Stable ID | English | हिन्दी |
| --- | --- | --- |
| `ch1.intro.welcome` | Hi, I'm Jyoti! Let's help Mum sort the waste from breakfast. | नमस्ते! मैं ज्योति हूँ। चलो, नाश्ते के बाद कचरा अलग करने में माँ की मदद करें। |
| `ch1.intro.bins` | Food scraps go in the green bin. Clean, dry packaging goes in the blue bin. Let’s try it together. | खाने का बचा हुआ हिस्सा हरे डिब्बे में डालते हैं। साफ़ और सूखी पैकिंग नीले डिब्बे में जाती है। चलो, साथ में करके देखें। |
| `ch1.instruction.sort` | First, choose an item. Then, tap the bin it belongs in. Take your time. | पहले कोई चीज़ चुनो। फिर उसके सही डिब्बे पर टैप करो। आराम से, कोई जल्दी नहीं है। |
| `ch1.retry.wet` | Let’s try again. This belongs with wet waste, in the green bin. | चलो, फिर से कोशिश करें। यह गीला कचरा है। इसे हरे डिब्बे में डालो। |
| `ch1.retry.dry` | Let’s try again. This belongs with dry waste, in the blue bin. | चलो, फिर से कोशिश करें। यह सूखा कचरा है। इसे नीले डिब्बे में डालो। |
| `ch1.complete` | Lovely work! We’ve sorted the breakfast waste. Now, let’s wash our hands. | बहुत अच्छे! हमने नाश्ते का कचरा अलग कर लिया। अब हाथ धो लें। |
| `ch1.item.banana-peel.name` | Banana peel. | केले का छिलका। |
| `ch1.item.banana-peel.hint` | A fruit peel breaks down naturally. Think of the green bin. | फल का छिलका सड़कर मिट्टी में मिल जाता है। हरे डिब्बे के बारे में सोचो। |
| `ch1.item.banana-peel.handling` | Banana peel. Put the peel with wet waste. Wash your hands afterwards. | केले का छिलका। छिलका गीले कचरे के साथ डालो। उसके बाद हाथ धो लेना। |
| `ch1.item.vegetable-peels.name` | Vegetable peels. | सब्ज़ियों के छिलके। |
| `ch1.item.vegetable-peels.hint` | These peels are food scraps. Which bin takes wet waste? | ये छिलके खाना बनाते समय बचे हैं। गीला कचरा किस डिब्बे में जाता है? |
| `ch1.item.vegetable-peels.handling` | Vegetable peels. Keep these peels separate from clean paper and packaging. | सब्ज़ियों के छिलके। इन छिलकों को साफ़ कागज़ और पैकिंग से अलग रखो। |
| `ch1.item.eggshells.name` | Eggshells. | अंडों के छिलके। |
| `ch1.item.eggshells.hint` | These are left over from preparing food. Try the green bin. | ये खाना बनाते समय बचे हैं। हरे डिब्बे में डालकर देखो। |
| `ch1.item.eggshells.handling` | Eggshells. Put the shells with wet waste. Then wash your hands. | अंडों के छिलके। छिलके गीले कचरे के साथ डालो। फिर हाथ धो लेना। |
| `ch1.item.clean-paper.name` | Clean paper. | साफ़ कागज़। |
| `ch1.item.clean-paper.hint` | This paper is clean and dry. Think of the blue bin. | यह कागज़ साफ़ और सूखा है। नीले डिब्बे के बारे में सोचो। |
| `ch1.item.clean-paper.handling` | Clean paper. Keep the paper dry. You can fold it before putting it in the blue bin. | साफ़ कागज़। कागज़ को सूखा रखो। नीले डिब्बे में डालने से पहले इसे मोड़ सकते हो। |
| `ch1.item.clean-cardboard.name` | Clean cardboard box. | गत्ते का साफ़ डिब्बा। |
| `ch1.item.clean-cardboard.hint` | This is clean, dry packaging. Which bin takes dry waste? | यह साफ़ और सूखी पैकिंग है। सूखा कचरा किस डिब्बे में जाता है? |
| `ch1.item.clean-cardboard.handling` | Clean cardboard box. Keep the box dry. Flatten it if you can, then use the blue bin. | गत्ते का साफ़ डिब्बा। डिब्बे को सूखा रखो। हो सके तो इसे चपटा करके नीले डिब्बे में डालो। |
| `ch1.item.empty-plastic-bottle.name` | Empty plastic bottle. | प्लास्टिक की खाली बोतल। |
| `ch1.item.empty-plastic-bottle.hint` | The bottle is packaging. Once it’s clean and dry, it goes in the blue bin. | यह बोतल पैकिंग है। साफ़ और सूखने के बाद इसे नीले डिब्बे में डालते हैं। |
| `ch1.item.empty-plastic-bottle.handling` | Empty plastic bottle. Empty the bottle, rinse it, and let it dry. Keep it out of drains. | प्लास्टिक की खाली बोतल। बोतल खाली करो, पानी से साफ़ करो और सूखने दो। इसे नाली में मत डालना। |
| `ch1.item.vegetable-offcuts.name` | Vegetable offcuts. | सब्ज़ियों के बचे हुए टुकड़े। |
| `ch1.item.vegetable-offcuts.hint` | These pieces are left over from chopping vegetables. They’re wet waste. | ये सब्ज़ियाँ काटने के बाद बचे हुए टुकड़े हैं। यह गीला कचरा है। |
| `ch1.item.vegetable-offcuts.handling` | Vegetable offcuts. Keep the vegetable scraps separate from packaging. Use the green bin. | सब्ज़ियों के बचे हुए टुकड़े। सब्ज़ियों के टुकड़ों को पैकिंग से अलग रखो। इन्हें हरे डिब्बे में डालो। |
| `ch1.item.coffee-grounds.name` | Used coffee grounds. | कॉफ़ी बनाने के बाद बचा चूरा। |
| `ch1.item.coffee-grounds.hint` | This is left over from making coffee. It belongs with wet waste. | यह कॉफ़ी बनाने के बाद बचा है। इसे गीले कचरे के साथ डालते हैं। |
| `ch1.item.coffee-grounds.handling` | Used coffee grounds. Let the coffee grounds cool, then use the green bin. Don’t put them in the sink. | कॉफ़ी बनाने के बाद बचा चूरा। कॉफ़ी का चूरा ठंडा होने दो। फिर हरे डिब्बे में डालो। इसे सिंक में मत डालना। |
| `ch1.item.paper-coffee-filter.name` | Paper coffee filter. | कॉफ़ी छानने वाला कागज़ का फ़िल्टर। |
| `ch1.item.paper-coffee-filter.hint` | This paper filter has no coating and holds used coffee grounds. Here, it’s wet waste. | इस कागज़ के फ़िल्टर पर कोई परत नहीं है और इसमें कॉफ़ी का चूरा है। यहाँ इसे गीले कचरे में डालते हैं। |
| `ch1.item.paper-coffee-filter.handling` | Paper coffee filter. Put this uncoated filter and its coffee grounds together in the green bin. | कॉफ़ी छानने वाला कागज़ का फ़िल्टर। बिना परत वाला यह फ़िल्टर और इसमें बचा कॉफ़ी का चूरा, दोनों हरे डिब्बे में डालो। |
| `ch1.item.plastic-free-tea-bag.name` | Plastic-free tea bag. | बिना प्लास्टिक वाला टी बैग। |
| `ch1.item.plastic-free-tea-bag.hint` | This tea bag has no plastic. It can go with wet waste. | इस टी बैग में प्लास्टिक नहीं है। इसे गीले कचरे के साथ डाल सकते हैं। |
| `ch1.item.plastic-free-tea-bag.handling` | Plastic-free tea bag. Let it cool. Ask an adult to remove any staple. Plastic mesh tea bags don’t go in this bin. | बिना प्लास्टिक वाला टी बैग। इसे ठंडा होने दो। स्टेपल पिन हो तो किसी बड़े से निकलवा लो। प्लास्टिक की जाली वाले टी बैग इस डिब्बे में नहीं जाते। |
| `ch1.item.stale-bread.name` | Stale bread. | बासी ब्रेड। |
| `ch1.item.stale-bread.hint` | Bread is still food, even when it feels dry. Try the green bin. | ब्रेड सूखी लगे, तब भी वह खाना ही है। हरे डिब्बे में डालकर देखो। |
| `ch1.item.stale-bread.handling` | Stale bread. Take the bread out of its plastic bag first. Put only the bread in the green bin. | बासी ब्रेड। पहले ब्रेड को प्लास्टिक की थैली से निकालो। हरे डिब्बे में सिर्फ़ ब्रेड डालो। |
| `ch1.item.cereals.name` | Leftover breakfast cereal. | नाश्ते का बचा हुआ सीरियल। |
| `ch1.item.cereals.hint` | These are cereal pieces, not the box. They’re wet waste. | ये खाने वाले सीरियल के टुकड़े हैं, उनका डिब्बा नहीं। यह गीला कचरा है। |
| `ch1.item.cereals.handling` | Leftover breakfast cereal. Separate the leftover cereal from its packaging. Put the food in the green bin. | नाश्ते का बचा हुआ सीरियल। बचे हुए सीरियल को उसकी पैकिंग से अलग करो। खाने वाला हिस्सा हरे डिब्बे में डालो। |
| `ch1.item.dairy.name` | Dairy leftovers. | दूध से बनी चीज़ों का बचा हिस्सा। |
| `ch1.item.dairy.hint` | This is leftover cheese, not its packaging. Think of the green bin. | यह चीज़ का बचा हुआ टुकड़ा है, उसकी पैकिंग नहीं। हरे डिब्बे के बारे में सोचो। |
| `ch1.item.dairy.handling` | Dairy leftovers. Take the leftover food out of its container. Put the food with wet waste. | दूध से बनी चीज़ों का बचा हिस्सा। बचा हुआ खाना उसके डिब्बे से निकालो। खाने वाला हिस्सा गीले कचरे के साथ डालो। |
| `ch1.item.plastic-container.name` | Empty plastic container. | प्लास्टिक का खाली डिब्बा। |
| `ch1.item.plastic-container.hint` | The food was wet waste. Its empty plastic container is dry waste. | खाना गीला कचरा था। उसका खाली प्लास्टिक का डिब्बा सूखा कचरा है। |
| `ch1.item.plastic-container.handling` | Empty plastic container. Empty the container, rinse it, and let it dry. Then use the blue bin. | प्लास्टिक का खाली डिब्बा। डिब्बा खाली करो, पानी से साफ़ करो और सूखने दो। फिर नीले डिब्बे में डालो। |
| `ch1.item.metal-can.name` | Empty metal food can. | खाने का खाली धातु का डिब्बा। |
| `ch1.item.metal-can.hint` | This empty can is metal, not food. Try the blue bin. | यह खाली डिब्बा धातु का है, खाना नहीं। नीले डिब्बे में डालकर देखो। |
| `ch1.item.metal-can.handling` | Empty metal food can. Ask an adult to cover any sharp edge. Rinse and dry the can before using the blue bin. | खाने का खाली धातु का डिब्बा। धार वाला किनारा हो तो किसी बड़े से ढकवा लो। डिब्बे को पानी से साफ़ करके सुखाओ, फिर नीले डिब्बे में डालो। |
| `ch1.item.banana-peel.success` | Well done! This goes in the green bin. Put the peel with wet waste. Wash your hands afterwards. | शाबाश! इसे हरे डिब्बे में डालते हैं। छिलका गीले कचरे के साथ डालो। उसके बाद हाथ धो लेना। |
| `ch1.item.vegetable-peels.success` | Well done! This goes in the green bin. Keep these peels separate from clean paper and packaging. | शाबाश! इसे हरे डिब्बे में डालते हैं। इन छिलकों को साफ़ कागज़ और पैकिंग से अलग रखो। |
| `ch1.item.eggshells.success` | Well done! This goes in the green bin. Put the shells with wet waste. Then wash your hands. | शाबाश! इसे हरे डिब्बे में डालते हैं। छिलके गीले कचरे के साथ डालो। फिर हाथ धो लेना। |
| `ch1.item.clean-paper.success` | That’s right! This goes in the blue bin. Keep the paper dry. You can fold it before putting it in the blue bin. | बिलकुल सही! इसे नीले डिब्बे में डालते हैं। कागज़ को सूखा रखो। नीले डिब्बे में डालने से पहले इसे मोड़ सकते हो। |
| `ch1.item.clean-cardboard.success` | That’s right! This goes in the blue bin. Keep the box dry. Flatten it if you can, then use the blue bin. | बिलकुल सही! इसे नीले डिब्बे में डालते हैं। डिब्बे को सूखा रखो। हो सके तो इसे चपटा करके नीले डिब्बे में डालो। |
| `ch1.item.empty-plastic-bottle.success` | That’s right! This goes in the blue bin. Empty the bottle, rinse it, and let it dry. Keep it out of drains. | बिलकुल सही! इसे नीले डिब्बे में डालते हैं। बोतल खाली करो, पानी से साफ़ करो और सूखने दो। इसे नाली में मत डालना। |
| `ch1.item.vegetable-offcuts.success` | Well done! This goes in the green bin. Keep the vegetable scraps separate from packaging. Use the green bin. | शाबाश! इसे हरे डिब्बे में डालते हैं। सब्ज़ियों के टुकड़ों को पैकिंग से अलग रखो। इन्हें हरे डिब्बे में डालो। |
| `ch1.item.coffee-grounds.success` | Well done! This goes in the green bin. Let the coffee grounds cool, then use the green bin. Don’t put them in the sink. | शाबाश! इसे हरे डिब्बे में डालते हैं। कॉफ़ी का चूरा ठंडा होने दो। फिर हरे डिब्बे में डालो। इसे सिंक में मत डालना। |
| `ch1.item.paper-coffee-filter.success` | Well done! This goes in the green bin. Put this uncoated filter and its coffee grounds together in the green bin. | शाबाश! इसे हरे डिब्बे में डालते हैं। बिना परत वाला यह फ़िल्टर और इसमें बचा कॉफ़ी का चूरा, दोनों हरे डिब्बे में डालो। |
| `ch1.item.plastic-free-tea-bag.success` | Well done! This goes in the green bin. Let it cool. Ask an adult to remove any staple. Plastic mesh tea bags don’t go in this bin. | शाबाश! इसे हरे डिब्बे में डालते हैं। इसे ठंडा होने दो। स्टेपल पिन हो तो किसी बड़े से निकलवा लो। प्लास्टिक की जाली वाले टी बैग इस डिब्बे में नहीं जाते। |
| `ch1.item.stale-bread.success` | Well done! This goes in the green bin. Take the bread out of its plastic bag first. Put only the bread in the green bin. | शाबाश! इसे हरे डिब्बे में डालते हैं। पहले ब्रेड को प्लास्टिक की थैली से निकालो। हरे डिब्बे में सिर्फ़ ब्रेड डालो। |
| `ch1.item.cereals.success` | Well done! This goes in the green bin. Separate the leftover cereal from its packaging. Put the food in the green bin. | शाबाश! इसे हरे डिब्बे में डालते हैं। बचे हुए सीरियल को उसकी पैकिंग से अलग करो। खाने वाला हिस्सा हरे डिब्बे में डालो। |
| `ch1.item.dairy.success` | Well done! This goes in the green bin. Take the leftover food out of its container. Put the food with wet waste. | शाबाश! इसे हरे डिब्बे में डालते हैं। बचा हुआ खाना उसके डिब्बे से निकालो। खाने वाला हिस्सा गीले कचरे के साथ डालो। |
| `ch1.item.plastic-container.success` | That’s right! This goes in the blue bin. Empty the container, rinse it, and let it dry. Then use the blue bin. | बिलकुल सही! इसे नीले डिब्बे में डालते हैं। डिब्बा खाली करो, पानी से साफ़ करो और सूखने दो। फिर नीले डिब्बे में डालो। |
| `ch1.item.metal-can.success` | That’s right! This goes in the blue bin. Ask an adult to cover any sharp edge. Rinse and dry the can before using the blue bin. | बिलकुल सही! इसे नीले डिब्बे में डालते हैं। धार वाला किनारा हो तो किसी बड़े से ढकवा लो। डिब्बे को पानी से साफ़ करके सुखाओ, फिर नीले डिब्बे में डालो। |
