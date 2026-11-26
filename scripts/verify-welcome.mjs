import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('console', m => { if (m.text().includes('speech started')) console.log(m.text()); });
  await page.addInitScript(() => { window.__spoken = []; const original = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (line) => { window.__spoken.push({ text: line.text, language: line.lang, voice: line.voice?.name }); original(line); }; });
  await page.goto('http://localhost:5174');
  await page.getByRole('button', { name: 'Game settings' }).click();
  await page.getByLabel('Browser voice fallback', { exact: false }).check();
  await page.getByRole('button', { name: 'Close settings' }).click();
  await page.getByRole('button', { name: 'हिन्दी', exact: true }).click();
  await page.getByRole('button', { name: "Let's Play", exact: true }).click();
  await page.waitForTimeout(4000);
  const hi = await page.evaluate(() => window.__spoken.at(-1));
  assert.ok(hi.language.startsWith('hi')); console.log(hi);
  assert.ok(hi.text.includes('स्वागत'));
  await page.getByRole('button', { name: 'Return to home screen' }).click();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await page.screenshot({ path: 'test-results/landing-language-mobile.png', fullPage: true });
  await page.getByRole('button', { name: "Let's Play", exact: true }).click();
  await page.waitForTimeout(4000);
  const en = await page.evaluate(() => window.__spoken.at(-1));
  assert.ok(en.language.startsWith('en')); assert.equal(en.voice, 'Samantha'); console.log(en);
  console.log('Landing language and actual welcome path verified in both languages.');
} finally { await browser.close(); }
