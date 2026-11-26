import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5176';
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return kind === '2d' ? context.call(this, kind, ...args) : null; };
    window.__spoken = [];
    window.__clips = [];
    window.__voicesReady = true;
    const voices = [
      { name: 'Samantha', lang: 'en-US', voiceURI: 'test-en', localService: true },
      { name: 'Saved Hindi', lang: 'hi-IN', voiceURI: 'test-hi', localService: true },
    ];
    const events = new EventTarget();
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => window.__voicesReady ? voices : [],
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
      speak: line => { window.__spoken.push(line); line.onstart?.(); },
      cancel: () => { for (const line of window.__spoken) line.cancelled = true; },
      resume() {},
    } });
    window.__voiceEvents = events;
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    window.Audio = class {
      constructor(src) { this.src = src; window.__clips.push(this); }
      play() { return new Promise((_, reject) => { this.reject = reject; }); }
      pause() { this.cancelled = true; }
      load() {}
      removeAttribute() {}
    };
  });
  await page.goto(base);
  await page.getByRole('button', { name: 'Play with Jyoti', exact: true }).waitFor();
  for (const language of ['en', 'hi']) {
    for (const chapterId of ['kitchen', 'drain', 'road', 'school', 'flood', 'finale']) {
      const setup = async () => {
        return page.evaluate(async ({ language, chapterId }) => {
          const { useGameStore } = await import('/src/state/gameStore.ts');
          const { getChapter } = await import('/src/data/chapters.ts');
          const { getWasteItem } = await import('/src/data/wasteItems.ts');
          const { getSortingRound } = await import('/src/game/rounds.ts');
          const { chapterOneItemName } = await import('/src/game/narration.ts');
          const { binScheme } = await import('/src/data/bins.ts');
          const state = useGameStore.getState();
          state.updateSettings({ language, narration: true, effects: false, browserSpeechFallback: false, hindiVoice: { voiceURI: 'test-hi', language: 'hi-IN' } });
          state.replayChapter(chapterId);
          useGameStore.setState({ status: 'playing' });
          const chapter = getChapter(chapterId);
          const items = getSortingRound(chapter, []).itemIds.map(getWasteItem);
          const a = items[0];
          const b = items.find(item => item.category !== a.category);
          const name = item => chapterId === 'kitchen' ? chapterOneItemName(item.id, language) : item.displayName;
          const bins = binScheme.filter(bin => chapter.destinationIds.includes(bin.id));
          return { a: a.id, b: b.id, aName: name(a), bName: name(b), correctIndex: bins.findIndex(bin => bin.acceptedCategories.includes(a.category)), wrongIndex: bins.findIndex(bin => !bin.acceptedCategories.includes(a.category)) };
        }, { language, chapterId });
      };
      const select = name => page.locator('.item-button').filter({ has: page.locator('span', { hasText: name }) }).first().click();
      const latest = () => page.evaluate(async () => {
        const { narrationPlayer } = await import('/src/game/narration.ts');
        const last = window.__spoken.at(-1);
        return { line: narrationPlayer.getSnapshot().line, active: window.__spoken.filter(line => !line.cancelled).length, voice: last?.voice?.voiceURI, rate: last?.rate };
      });
      let pair = await setup();
      await page.locator('.item-button').first().waitFor({ timeout: 10000 }).catch(async error => { console.log(await page.locator('body').innerText(), errors); throw error; });
      await select(pair.aName);
      await page.evaluate(() => { const a = window.__spoken.at(-1); window.__stale = [a.onend, a.onerror, a.onstart]; });
      await select(pair.bName);
      await page.evaluate(() => window.__stale.forEach(fn => fn?.({})));
      assert.equal((await latest()).line.itemId, pair.b);
      assert.equal((await latest()).active, 1);
      for (const outcome of ['correct', 'retry']) {
        pair = await setup();
        await select(pair.aName);
        await page.locator('.destination-button').nth(outcome === 'correct' ? pair.correctIndex : pair.wrongIndex).click();
        assert.equal((await latest()).line.event, outcome);
        await page.evaluate(() => { const a = window.__spoken.at(-1); window.__stale = [a.onend, a.onerror, a.onstart]; });
        await select(pair.bName);
        await page.evaluate(() => window.__stale.forEach(fn => fn?.({})));
        assert.equal((await latest()).line.itemId, pair.b);
        assert.equal((await latest()).active, 1);
      }
      // A delayed voice load must speak B only, not the obsolete A.
      pair = await setup();
      await page.evaluate(() => { window.__voicesReady = false; window.__before = window.__spoken.length; });
      await select(pair.aName);
      await select(pair.bName);
      await page.evaluate(() => { window.__voicesReady = true; window.__voiceEvents.dispatchEvent(new Event('voiceschanged')); });
      assert.equal(await page.evaluate(() => window.__spoken.length - window.__before), 1);
      assert.equal((await latest()).line.itemId, pair.b);
      if (language === 'hi') {
        assert.equal((await latest()).voice, 'test-hi');
        assert.equal((await latest()).rate, .94 * .93);
      }
      await page.evaluate(async () => {
        const { audioController } = await import('/src/game/audio.ts');
        if (!window.__originalStopAmbience) {
          window.__originalStopAmbience = audioController.stopAmbience;
          audioController.stopAmbience = () => { window.__ambienceStops++; window.__originalStopAmbience(); };
        }
        window.__ambienceStops = 0;
      });
      await page.getByRole('button', { name: language === 'hi' ? 'English' : 'हिन्दी', exact: true }).click();
      assert.equal(await page.evaluate(() => window.__ambienceStops), 0, 'Language switch must not restart ambience');
      assert.equal((await latest()).active, 0);
      await page.locator('.item-button:not(:disabled)').first().click();
      await page.getByRole('button', { name: 'Return to chapter selection' }).click();
      assert.equal((await latest()).active, 0);
      console.log(`${language}/${chapterId}: A→B, correct/retry→B, delayed voices, saved Hindi voice, switch and exit passed`);
    }
  }
  // Slow prerecorded load: capture all callbacks, replace with item B, then fail the old load.
  for (const language of ['en', 'hi']) {
    const result = await page.evaluate(async language => {
      const { narrationPlayer, chapterOneLine } = await import('/src/game/narration.ts');
      const { itemNarration } = await import('/src/game/itemNarration.ts');
      const { getWasteItem } = await import('/src/data/wasteItems.ts');
      const { defaultSettings } = await import('/src/state/storage.ts');
      const settings = { ...defaultSettings, browserSpeechFallback: true };
      narrationPlayer.play(chapterOneLine('ch1.item.banana-peel.handling', language), settings, true);
      const old = window.__clips.at(-1);
      const callbacks = [old.onended, old.onerror, old.onplaying];
      narrationPlayer.play(itemNarration(getWasteItem('empty-plastic-bottle'), 'selection', language), settings);
      const count = window.__spoken.length;
      old.reject(new Error('delayed load failure'));
      callbacks.forEach(fn => fn?.());
      await Promise.resolve();
      const line = narrationPlayer.getSnapshot().line;
      narrationPlayer.configure({ ...settings, narration: false }, settings);
      callbacks.forEach(fn => fn?.());
      return { id: line.itemId, unchanged: count === window.__spoken.length, stopped: window.__spoken.every(line => line.cancelled) };
    }, language);
    assert.deepEqual(result, { id: 'empty-plastic-bottle', unchanged: true, stopped: true });
  }
  assert.deepEqual(errors, []);
  console.log('Both languages: slow clip callbacks/rejection and mute passed. Audio APIs simulated; no listening judgement.');
  await page.close();

  // Separate real-browser probe: no mocks, isolated preferences, no changes to the user's saved voice.
  const real = await browser.newPage();
  await real.goto(base);
  await real.waitForFunction(() => speechSynthesis.getVoices().length > 0);
  await real.evaluate(async () => {
    const { narrationPlayer } = await import('/src/game/narration.ts');
    const { itemNarration } = await import('/src/game/itemNarration.ts');
    const { getWasteItem } = await import('/src/data/wasteItems.ts');
    const { defaultSettings } = await import('/src/state/storage.ts');
    for (const language of ['en', 'hi']) {
      const button = document.createElement('button');
      button.id = `probe-${language}`;
      button.textContent = language;
      button.onclick = () => narrationPlayer.play(itemNarration(getWasteItem('empty-plastic-bottle'), 'selection', language), defaultSettings, true);
      document.body.prepend(button);
    }
  });
  for (const language of ['en', 'hi']) {
    await real.locator(`#probe-${language}`).click();
    await real.waitForTimeout(1200);
    console.log('Real Chrome speech probe:', await real.evaluate(async () => {
      const { narrationPlayer } = await import('/src/game/narration.ts');
      const result = narrationPlayer.getSnapshot();
      const voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith(result.line.language)).map(v => v.name);
      narrationPlayer.stop();
      return { language: result.line.language, status: result.status, voices };
    }));
  }
} finally { await browser.close(); }
