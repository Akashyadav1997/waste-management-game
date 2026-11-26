import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
 const page = await browser.newPage();
 await page.addInitScript(() => {
   window.__takes = [];
   const voices = [{ voiceURI: 'local-lekha', name: 'Lekha', lang: 'hi-IN', localService: true }, { voiceURI: 'google-hi', name: 'Google हिन्दी', lang: 'hi-IN', localService: false }];
   Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, addEventListener() {}, removeEventListener() {}, cancel() {}, paused: false, speak(u) { window.__takes.push({ text: u.text, uri: u.voice.voiceURI, lang: u.lang }); u.onstart?.({}); u.onend?.({}); } } });
   window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
 });
 await page.goto('http://localhost:5174');
 await page.getByRole('button', { name: 'Game settings' }).click();
 await page.getByLabel('Browser voice fallback', { exact: false }).check();
 await page.getByRole('button', { name: 'Close settings' }).click();
 await page.getByRole('button', { name: 'हिन्दी', exact: true }).click();
 await page.getByText('Hindi voice and listening test', { exact: true }).click();
 await page.locator('.hindi-voice-test select').selectOption('google-hi');
 await page.getByRole('button', { name: 'Speak direct Hindi sentence' }).click();
 assert.equal(await page.evaluate(() => window.__takes.at(-1).uri), 'google-hi');
 await page.reload();
 await page.getByText('Hindi voice and listening test', { exact: true }).click();
 assert.equal(await page.locator('.hindi-voice-test select').inputValue(), 'google-hi');
 await page.getByRole('button', { name: 'आवाज़ सुनें', exact: true }).click();
 assert.equal(await page.evaluate(() => window.__takes.at(-1).uri), 'google-hi');
 await page.getByRole('button', { name: "Let's Play", exact: true }).click();
 const takes = await page.evaluate(() => window.__takes);
 assert.equal(takes.length, 2); // one preview and one welcome, no duplicate navigation call
 assert.equal(takes[1].uri, 'google-hi');
 assert.ok(takes[1].text.includes('स्वागत'));
 await page.getByRole('button', { name: 'Play Chapter 1: Breakfast Sorting', exact: true }).click();
 await page.waitForFunction(() => window.__takes.length >= 3);
 assert.equal(await page.evaluate(() => window.__takes.at(-1).uri), 'google-hi');
 console.log('Mocked browser voices: direct test, reload, Preview, Let’s Play and Chapter 1 fallback all used saved Google Hindi URI; one welcome on navigation.');
} finally { await browser.close(); }
