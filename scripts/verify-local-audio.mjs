import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage();
  page.on('console', (message) => { if (message.text().includes('[game audio]')) console.log(message.text()); });
  await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5174');
  // Isolated context: no access to the user's existing browser storage or progress.
  await page.evaluate(async () => {
    const { audioController } = await import('/src/game/audio.ts');
    const { narrationPlayer } = await import('/src/game/narration.ts');
    const { defaultSettings } = await import('/src/state/storage.ts');
    const button = document.createElement('button');
    button.textContent = 'Test local effects';
    button.id = 'test-local-effects';
    button.onclick = () => { audioController.unlock(); audioController.selection(defaultSettings); };
    document.body.prepend(button);
    for (const language of ['en', 'hi']) {
      const speak = document.createElement('button');
      speak.id = `test-local-${language}`;
      speak.textContent = `Test ${language}`;
      speak.onclick = () => narrationPlayer.play({ text: language === 'en' ? 'Hello. Let us sort the waste together.' : 'नमस्ते। चलो, कचरा अलग करें।', ...(language === 'hi' ? { id: 'ch1.intro.welcome' } : {}), language, priority: 'instruction' }, { ...defaultSettings, browserSpeechFallback: true }, true);
      document.body.prepend(speak);
    }
  });
  await page.locator('#test-local-effects').click();
  await page.waitForTimeout(500);
  for (const language of ['en', 'hi']) {
    await page.locator(`#test-local-${language}`).click();
    await page.waitForTimeout(4500);
    console.log(language, await page.evaluate(async () => {
      const { narrationPlayer } = await import('/src/game/narration.ts');
      return { status: narrationPlayer.getSnapshot().status, voices: speechSynthesis.getVoices().filter(v => v.lang.startsWith('hi')).map(v => ({ name: v.name, lang: v.lang })) };
    }));
  }
} finally { await browser.close(); }
