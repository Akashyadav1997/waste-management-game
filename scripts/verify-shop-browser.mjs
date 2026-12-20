import { prepareMember, reviewAccess } from './access-browser-fixture.mjs';
import { chromium } from 'playwright-core';
import { readFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import ts from 'typescript';
const base = 'http://127.0.0.1:5174';
// Dedicated demo server: test registrations must never reach a live project.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], {
  env: { ...process.env, VITE_FIREBASE_USE_EMULATORS: 'true', VITE_FIREBASE_API_KEY: 'demo-key', VITE_FIREBASE_PROJECT_ID: 'demo-jyoti', VITE_FIREBASE_APP_ID: 'demo-app', VITE_FIREBASE_AUTH_DOMAIN: 'demo-jyoti.firebaseapp.com' },
  stdio: 'ignore',
});
let browser;
try {
  for (let i = 0; i < 40; i++) {
    if (server.exitCode !== null) throw new Error('Dedicated demo server could not start; port 5174 must be free.');
    try { if ((await fetch(base)).ok) break; } catch { /* Server is starting. */ }
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  const shopItems = JSON.parse(await readFile('src/data/shop/items.json', 'utf8'));
  const narration = JSON.parse(await readFile('src/data/narration/chapter1.json', 'utf8')).dialogue;
  const code = ts.transpileModule(await readFile('src/data/wasteItems.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
  const { wasteItems } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  await mkdir('test-results', { recursive: true });
  browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
  await context.route('**/*', route => {
    const host = new URL(route.request().url()).hostname;
    return ['127.0.0.1', 'localhost'].includes(host) ? route.continue() : route.abort();
  });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const visible = async locator => assert(await locator.isVisible());
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('waste-management-game:v1')));
  const checkWidth = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow');
  const captureScene = async path => {
    await page.evaluate(async () => {
      window.scrollTo(0, 0);
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    assert.equal(await page.locator('.shop-game-header').count(), 1);
    await page.screenshot({ path, fullPage: true, animations: 'disabled' });
  };
  async function register(profession, subtype = '') {
    await page.goto(base);
    await page.getByRole('button', { name: 'Play Game', exact: true }).click();
    await page.locator('[data-member-session=approved]').waitFor();
    // Prepare another participant after validating the public entry separately.
    await page.evaluate(async () => (await import('/src/state/gameStore.ts')).useGameStore.getState().openTitle());
    if (await page.locator('.registration-dialog').isVisible()) await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Join the programme', exact: true }).click();
    assert.equal(await page.locator('.chapter-card').count(), 0);
    await page.getByRole('button', { name: 'Submit registration', exact: true }).click();
    assert.equal(await page.locator('.chapter-video-modal').count(), 0, 'An empty form must not advance');
    await page.getByRole('button', { name: /^Profession or type of shop/ }).click();
    if (profession === 'Shopkeeper') {
      await page.getByRole('menuitem', { name: 'Shopkeeper', exact: true }).click();
      await page.getByRole('menuitemradio', { name: subtype, exact: true }).click();
    } else await page.getByRole('menuitemradio', { name: profession, exact: true }).click();
    assert.equal(await page.getByLabel('Type of shop', { exact: true }).count(), 0);
    const fields = [['Participant name', 'Fictional Test Participant'], ['Age', '30'], ['Number of household members', '3']];
    if (profession === 'Student') fields.push(['Parent or school contact mobile number', '9000000000'], ['School name (manual entry)', 'Fictional School']);
    else fields.push(['Mobile number', '9000000000'], ['Address', '1 Fictional Street'], ['Area', 'Test Area'], ['PIN code', '110001']);
    for (const [label, value] of fields) await page.getByLabel(label, { exact: true }).fill(value);
    if (profession === 'Student') await page.getByLabel('School type', { exact: true }).selectOption('MCD');
    if (subtype === 'Beauty parlour') {
      await page.screenshot({ path: 'test-results/mandatory-registration-desktop.png', fullPage: false });
      await page.setViewportSize({ width: 390, height: 844 });
      await checkWidth();
      await page.screenshot({ path: 'test-results/mandatory-registration-mobile.png', fullPage: false });
      await page.setViewportSize({ width: 1440, height: 1050 });
    }
    await page.getByRole('button', { name: 'Submit registration', exact: true }).click();
    await page.getByRole('heading', { name: 'Video is unavailable as of now.' }).waitFor();
    assert.equal(await page.locator('.chapter-card').count(), 0, 'Chapters must follow the introduction');
    const progress = await stored();
    assert.deepEqual(progress.profile, { profession, subcategory: subtype });
    assert(progress.run.registrationId);
    assert.equal(progress.run.programmeIntroSeen, false);
    const document = await (await fetch(`http://127.0.0.1:8080/v1/projects/demo-jyoti/databases/(default)/documents/registrations/${progress.run.registrationId}`, { headers: { Authorization: 'Bearer owner' } })).json();
    assert.equal(document.fields.profession.stringValue, profession);
    assert.equal(document.fields.subcategory.stringValue, subtype);
    assert(!JSON.stringify(progress).includes('Fictional Test Participant'));
    await page.reload();
    await page.getByRole('button', { name: 'Play Game', exact: true }).click();
    await page.getByRole('button', { name: 'Skip video and start', exact: true }).click();
    assert.equal(await page.locator('.chapter-card, .learning-profile').count(), 0);
    await page.locator('.intro-card').waitFor();
    assert.equal(await page.locator('.chapter-video-modal').count(), 0, 'Do not repeat the video after registration');
    await page.getByRole('button', {name:'Open settings',exact:true}).click();
    await page.locator('.member-profile').getByText('Fictional Test Participant', {exact:true}).waitFor();
    await page.getByRole('button', {name:'Close settings',exact:true}).click();
    return progress.run.registrationId;
  }
  async function kitchen() {
    await page.getByRole('button', { name: 'English', exact: true }).first().click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByRole('button', { name: 'Let’s help!', exact: true }).click();
    await page.getByRole('button', { name: 'Sort menu', exact: true }).click();
    for (const item of wasteItems.filter(item => item.chapters.includes('kitchen'))) {
      const name = narration.find(line => line.id === `ch1.item.${item.id}.name`).en.replace(/[.।]$/, '');
      await page.locator('.item-button').filter({ has: page.getByText(name, { exact: true }) }).click();
      await page.locator('.destination-button').filter({ has: page.getByText(item.category === 'wet' ? 'Wet waste' : 'Dry waste', { exact: true }) }).click();
    }
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Skip video and start', exact: true }).click();
  }
  const binNames = { 'wet-bin': 'Wet waste', 'dry-bin': 'Dry waste', 'sanitary-bin': 'Sanitary waste', 'hazardous-bin': 'Special-care waste', 'ewaste-bin': 'E-waste collection' };
  async function finishShop(track) {
    while (!(await page.getByRole('heading', { name: 'Chapter complete!', exact: true }).isVisible())) {
      const button = page.locator('.shop-item:not([disabled])').first();
      const label = await button.getAttribute('aria-label');
      const item = shopItems.find(item => item.shop === track && `Select ${item.name}` === label);
      assert(item, label);
      await button.click();
      const binName = page.viewportSize().width <= 700 ? `Choose ${binNames[item.destinationId]} for selected item` : `Sort into ${binNames[item.destinationId]}`;
      await page.getByRole('button', { name: binName, exact: true }).click();
    }
  }
  // Verify the real membership flow before entering the existing game.
  await page.goto(base);
  await page.getByRole('heading', { name: 'Learn to sort waste at school. Show your family how.' }).waitFor();
  assert.equal(await page.getByLabel('Email address', {exact:true}).count(),0);
  await page.getByRole('button',{name:'Play Game',exact:true}).click();
  await page.getByRole('button',{name:'Back to home',exact:true}).click();
  await page.getByRole('button',{name:'Play Game',exact:true}).waitFor();
  console.log('PASS: original public homepage, Play Game entry and back navigation.');
  const member = await prepareMember(page, { checkLifecycle: true });
  // Cancelling the mandatory form returns home, never to playable chapters.
  await page.goto(base);
  await page.getByRole('button', { name: 'Play Game', exact: true }).click();
  await page.locator('.registration-dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.chapter-card').count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Continue', exact: true }).count(), 0);
  await register('Student');
  assert.equal(await page.locator('.chapter-card').count(), 0);
  await register('Shopkeeper', 'General store');
  assert.equal(await page.locator('.chapter-card').count(), 0);
  const salonRegistration = await register('Shopkeeper', 'Beauty parlour');
  assert.equal(await page.locator('.chapter-card').count(), 0);
  console.log('PASS: mandatory registration, skip video directly to kitchen, saved form choices and reload; no selection screen.');
  await kitchen();
  await visible(page.getByRole('heading', { name: 'Salon & Beauty Parlour', exact: true }));
  await page.locator('.shop-three-canvas canvas').waitFor();
  const speechSnapshot = () => page.evaluate(async () => (await import('/src/game/narration.ts')).narrationPlayer.getSnapshot());
  assert((await speechSnapshot()).line.text.includes('Welcome to the salon'));
  await captureScene('test-results/salon-scene-desktop.png');
  await page.getByRole('button', { name: /Music off/ }).click();
  assert.equal((await stored()).settings.ambience, true);
  await page.getByRole('button', { name: 'Select Human hair clippings', exact: true }).click();
  assert.equal((await speechSnapshot()).line.event, 'selection');
  await page.getByRole('button', { name: 'Sort into Dry waste', exact: true }).click();
  assert.equal((await speechSnapshot()).line.event, 'retry');
  await page.getByRole('button', { name: 'हिन्दी', exact: true }).first().click();
  await page.getByRole('button', { name: 'चुनें कटे हुए बाल', exact: true }).click();
  assert.equal((await speechSnapshot()).line.language, 'hi');
  await page.getByRole('button', { name: 'फिर से सुनें', exact: true }).click();
  assert((await speechSnapshot()).line.text.includes('कटे हुए बाल'));
  await page.getByRole('button', { name: 'Mute audio', exact: true }).click();
  assert.equal((await stored()).settings.ambience, false);
  await page.getByRole('button', { name: 'फिर से सुनें', exact: true }).click();
  assert.equal((await speechSnapshot()).status, 'silent');
  await page.getByRole('button', { name: 'Unmute audio', exact: true }).click();
  await page.getByRole('button', { name: 'English', exact: true }).first().click();
  await page.getByRole('button', { name: 'Deselect', exact: true }).click();
  console.log('PASS: bilingual narration events, Replay, music toggle and global mute.');
  await page.setViewportSize({ width: 390, height: 844 });
  await checkWidth();
  await captureScene('test-results/salon-scene-mobile.png');
  await page.getByRole('button', { name: 'Select Human hair clippings', exact: true }).click();
  await page.getByRole('button', { name: 'Choose Wet waste for selected item', exact: true }).focus();
  await page.keyboard.press('Enter');
  assert((await page.locator('.shop-progress').innerText()).includes('1 / 90'));
  await finishShop('salon');
  await page.getByRole('button', { name: 'See my achievement' }).click();
  await visible(page.getByText('2/2', { exact: true }));
  await page.getByRole('button', { name: 'Save achievement to linked registration', exact: true }).click();
  await page.getByRole('button', { name: 'Save to this registration', exact: true }).click();
  await page.getByRole('heading', { name: 'Achievement saved to your registration' }).waitFor();
  assert.equal((await stored()).run.registrationId, salonRegistration);
  assert.equal((await stored()).run.achievementSaved, true);
  await page.setViewportSize({ width: 1440, height: 1050 });
  const confectioneryRegistration = await register('Shopkeeper', 'Confectionery shop');
  assert.notEqual(confectioneryRegistration, salonRegistration);
  assert.deepEqual((await stored()).completedChapters, []);
  assert.equal(await page.getByRole('heading', { name: 'Salon & Beauty Parlour', exact: true }).count(), 0);
  await kitchen();
  await captureScene('test-results/confectionery-scene-desktop.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await checkWidth();
  await captureScene('test-results/confectionery-scene-mobile.png');
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.getByRole('button', { name: 'Select Chocolate leftovers', exact: true }).dragTo(page.getByRole('button', { name: 'Sort into Wet waste', exact: true }));
  await page.waitForFunction(() => document.querySelector('.shop-progress')?.textContent.includes('1 / 32'));
  await finishShop('confectionery');
  await page.getByRole('button', { name: 'Replay chapter', exact: true }).click();
  await visible(page.getByRole('heading', { name: 'Video is unavailable as of now.' }));
  await reviewAccess(member.uid, 'revoked');
  await page.getByRole('heading', {name:'Access is paused',exact:true}).waitFor();
  assert.equal(await page.locator('.shop-three-canvas').count(),0);
  assert.deepEqual(errors, []);
  console.log('PASS: both complete shop paths, keyboard/tap/drag sorting, mobile layout, linked achievement saving, participant isolation and replay; no page errors.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
