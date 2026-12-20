// Local-only visual checks using demo Auth/Firestore emulators.
import { prepareMember } from './access-browser-fixture.mjs';
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:5175';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5175', '--strictPort'], { stdio: 'ignore', env: { ...process.env, VITE_FIREBASE_USE_EMULATORS:'true', VITE_FIREBASE_API_KEY:'demo-key', VITE_FIREBASE_PROJECT_ID:'demo-jyoti', VITE_FIREBASE_APP_ID:'demo-app', VITE_FIREBASE_AUTH_DOMAIN:'demo-jyoti.firebaseapp.com' } });
let browser;
try {
 for(let i=0;i<40;i++) {
  if(server.exitCode !== null) throw new Error('Visual-check port 5175 is occupied');
  try {if((await fetch(base)).ok) break;} catch { /* Wait for local server. */ }
  await new Promise(resolve=>setTimeout(resolve,150));
 }
 browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const page = await browser.newPage({viewport:{width:1440,height:1050}});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base);
 await prepareMember(page);
 await page.getByRole('button',{name:'Join the programme',exact:true}).waitFor();
 await mkdir('test-results',{recursive:true});
 await page.getByRole('button',{name:'Join the programme',exact:true}).click();
 await page.getByRole('button',{name:/^Profession or type of shop/}).click();
 await page.getByRole('menuitem',{name:'Shopkeeper',exact:true}).click();
 await page.screenshot({path:'test-results/profession-cascade-desktop.png',fullPage:false});
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'test-results/profession-cascade-mobile.png',fullPage:false});
 await page.getByRole('button',{name:'‹ Professions',exact:true}).click();
 await page.getByRole('menuitem',{name:'Shopkeeper',exact:true}).click();
 await page.keyboard.press('Escape');
 assert.equal(await page.getByRole('menu',{name:'Types of shop'}).count(),0);
 await page.keyboard.press('Escape');
 assert.equal(await page.getByRole('menu').count(),0);
 assert(await page.locator('.registration-dialog').isVisible(),'Escape should dismiss the selector before the registration form');
 await page.getByRole('button',{name:/^Profession or type of shop/}).click();
 await page.getByRole('menuitem',{name:'Shopkeeper',exact:true}).click();
 await page.getByRole('menuitemradio',{name:'Salon',exact:true}).click();
 assert((await page.getByRole('button',{name:/^Profession or type of shop/}).innerText()).includes('Salon'));
 await page.locator('.registration-dialog [data-close]').click();
 await page.setViewportSize({width:1440,height:1050});
 await page.evaluate(async()=>{
   const {useGameStore}=await import('/src/state/gameStore.ts');
   useGameStore.getState().startRegisteredRun(crypto.randomUUID(),{profession:'Shopkeeper',subcategory:'Salon'});
   useGameStore.getState().dismissProgrammeVideo();
   useGameStore.getState().updateSettings({language:'en',narration:false,effects:false});
 });
 await page.locator('.intro-card').waitFor();
 await page.locator('.game-view canvas').waitFor();
 await page.waitForTimeout(1500);
 await page.screenshot({path:'test-results/kitchen-refined-bins.png'});
 await page.getByRole('button',{name:'Open settings',exact:true}).click();
 await page.screenshot({path:'test-results/account-settings-desktop.png'});
 await page.getByRole('button',{name:'Close settings',exact:true}).click();
 for(const track of ['salon','confectionery']) {
  await page.evaluate(async track=>{
   const {useGameStore}=await import('/src/state/gameStore.ts');
   const state=useGameStore.getState();
   state.startRegisteredRun(crypto.randomUUID(),{profession:'Shopkeeper',subcategory:track==='salon'?'Salon':'Confectionery shop'});
   state.dismissProgrammeVideo();
   useGameStore.setState({completedChapters:['kitchen'],unlockedChapters:['kitchen',track]});
   state.startChapter(track);state.dismissVideo();state.updateSettings({language:'en',narration:false,effects:false});
  },track);
  await page.locator('.shop-three-canvas canvas').waitFor();
  for(const language of ['en','hi']) {
   await page.getByRole('button',{name:language==='en'?'English':'हिन्दी',exact:true}).first().click();
  for(const [name,width,height] of [['desktop',1440,1050],['mobile',390,844],['small-mobile',320,740]]) {
   await page.setViewportSize({width,height});
   await page.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
   await page.screenshot({path:`test-results/${track}-3d-${name}${language==='hi'?'-hi':''}.png`,fullPage:true,animations:'disabled'});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
   assert.equal(await page.locator('.shop-item').count(),6);
   const bounds = await page.evaluate(() => {
    const stage = document.querySelector('.shop-stage').getBoundingClientRect();
    return [...document.querySelectorAll('.scene-item-label,.scene-bin-label')].every(label => {
     const r = label.getBoundingClientRect();
     return r.left >= stage.left && r.right <= stage.right && r.top >= stage.top && r.bottom <= stage.bottom;
    });
   });
   assert(bounds, 'All item and bin labels must fit inside the scene');
   const blocked = await page.evaluate(() => [...document.querySelectorAll('.scene-bin-label,.scene-item-label')].flatMap(label => {
    const r=label.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return r.top>=innerHeight || hit?.closest('button')===label.closest('button') ? [] : [{label:label.textContent, hit:hit?.closest('button')?.textContent}];
   }));
   assert.deepEqual(blocked, [], `${track} ${name} ${language}: labels must receive their own pointer events`);
  }
  }
 }
 await page.addInitScript(() => {
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args) { return type.startsWith('webgl') ? null : original.call(this,type,...args); };
 });
 await page.reload();
 await page.getByRole('button',{name:'Play Game',exact:true}).waitFor();
 await page.getByRole('button',{name:'English',exact:true}).first().click();
 await page.getByRole('button',{name:'Play Game',exact:true}).click();
 await page.getByRole('button',{name:'Skip video and start',exact:true}).click();
 await page.locator('.shop-flat-scene').waitFor();
 await page.screenshot({path:'test-results/shop-fallback-small-mobile.png',fullPage:true});
 assert(await page.evaluate(() => {
  const stage=document.querySelector('.shop-stage').getBoundingClientRect();
  return [...document.querySelectorAll('.scene-item-label,.scene-bin-label')].every(label => { const r=label.getBoundingClientRect(); return r.top>=stage.top && r.bottom<=stage.bottom; });
 }), 'The fallback must keep all labels inside the scene');
 assert.deepEqual(errors,[]);
 console.log('PASS: both 3D scenes render with six loose objects on desktop and mobile, without page errors or overflow.');
} finally {await browser?.close();server.kill('SIGTERM');}
