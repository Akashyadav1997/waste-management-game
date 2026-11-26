import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import ts from 'typescript';
const base=process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5174';
const label=process.env.REPORT_LABEL ?? 'dev';
const catalogue=JSON.parse(await readFile(new URL('../src/data/narration/chapter1.json',import.meta.url),'utf8'));
const code=ts.transpileModule(await readFile(new URL('../src/data/wasteItems.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {wasteItems}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const items=wasteItems.filter(i=>i.chapters.includes('kitchen'));
const reports=[];
await mkdir('test-results',{recursive:true});
// No autoplay override, audio mocks, WebGL mocks, store writes or forced voice changes.
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:process.env.HEADED!=='1'});
try{
 for(const language of ['en','hi']){
  const page=await browser.newPage();const logs=[];const audioResponses=[];
  page.on('console',m=>{if(m.text().includes('game audio'))logs.push({type:m.type(),text:m.text()});});
  page.on('response',async r=>{if(r.url().includes('/audio/'))audioResponses.push({url:r.url(),status:r.status(),type:r.headers()['content-type']});});
  await page.addInitScript(()=>{
   window.__speechEvents=[];window.__nextTake=0;
   const originalSpeak=speechSynthesis.speak.bind(speechSynthesis),originalCancel=speechSynthesis.cancel.bind(speechSynthesis);
   speechSynthesis.speak=u=>{
    const take=++window.__nextTake;
    const info={take,text:u.text,lang:u.lang,voice:u.voice?.name,uri:u.voice?.voiceURI,rate:u.rate,pitch:u.pitch};
    window.__speechEvents.push({...info,type:'submit',active:navigator.userActivation.isActive});
    for(const type of ['start','boundary','end','error'])u.addEventListener(type,e=>window.__speechEvents.push({...info,type,charIndex:e.charIndex,elapsed:e.elapsedTime,error:e.error}));
    originalSpeak(u);
   };
   speechSynthesis.cancel=()=>{window.__speechEvents.push({type:'cancel'});originalCancel();};
  });
  await page.goto(base);
  await page.getByRole('button',{name:language==='hi'?'हिन्दी':'English',exact:true}).click();
  const stages=[];
  const checkpoint=async(name,action,expected)=>{
   const before=await page.evaluate(()=>window.__nextTake);
   await action();
   await page.waitForFunction(({before,expected,language})=>{
    const events=window.__speechEvents;
    const take=events.filter(e=>e.type==='submit'&&e.take>before&&(!expected||e.text.includes(expected))&&e.lang.startsWith(language)).at(-1)?.take;
    return take&&events.some(e=>e.take===take&&e.type==='start')&&events.some(e=>e.take===take&&e.type==='boundary'&&e.charIndex>0);
   },{before,expected,language},{timeout:15000});
   if (name === 'real Replay click') {
    await page.waitForFunction(({before,expected})=>{
     const events=window.__speechEvents;
     const take=events.filter(e=>e.type==='submit'&&e.take>before&&(!expected||e.text.includes(expected))).at(-1)?.take;
     return events.some(e=>e.take===take&&e.type==='end');
    },{before,expected},{timeout:15000});
   }
   const result=await page.evaluate(({before,expected})=>{
    const events=window.__speechEvents;
    const take=events.filter(e=>e.type==='submit'&&e.take>before&&(!expected||e.text.includes(expected))).at(-1)?.take;
    return {events:events.filter(e=>e.take===take),warnings:[...document.querySelectorAll('.narration-status')].map(e=>e.textContent)};
   },{before,expected});
   assert.deepEqual(result.warnings,[]);
   assert.ok(!result.events.some(e=>e.type==='error'));
   stages.push({name,...result});
   console.log(`${label}/${language}: ${name}: start + advancing word boundary, no warning`);
  };
  await checkpoint('homepage preview',()=>page.locator('.landing-language button.secondary-button').click());
  await page.getByRole('button',{name:'Play with Jyoti',exact:true}).click();
  await checkpoint('chapter1 automatic intro',()=>page.getByRole('button',{name:'Play Chapter 1: Breakfast Sorting',exact:true}).click(),language==='hi'?'नमस्ते':'Hello!');
  // A development StrictMode mount must not submit/cancel/submit the intro.
  assert.equal(await page.evaluate(() => window.__speechEvents.filter(e => e.type === 'submit' && e.text === window.__speechEvents.filter(e => e.type === 'submit').at(-1).text).length), 1, 'Chapter entry submitted duplicate intro speech');
  await checkpoint('real Replay click',()=>page.locator('.intro-card .button-row > .secondary-button').click(),language==='hi'?'नमस्ते':'Hello!');
  await checkpoint('Next then immediate Replay',async()=>{await page.locator('.intro-card .primary-button').click();await page.locator('.intro-card .button-row > .secondary-button').click();},language==='hi'?'खाने का':'Food scraps');
  await checkpoint('rapid Replay clicks',async()=>{for(let i=0;i<4;i++)await page.locator('.intro-card .button-row > .secondary-button').click();},language==='hi'?'खाने का':'Food scraps');
  await page.locator('.intro-card .primary-button').click();
  if(!await page.locator('.item-button').count())await page.getByRole('button',{name:language==='hi'?'छाँटने का मेन्यू':'Sort menu',exact:true}).click();
  await checkpoint('item selection',()=>page.locator('.item-button').first().click(),language==='hi'?'केले के':'banana peel');
  if(language==='hi'){
   for(const item of items){
    const name=catalogue.dialogue.find(l=>l.id===`ch1.item.${item.id}.name`).hi.replace(/[।.]$/,'');
    await page.locator('.item-button').filter({has:page.locator('span',{hasText:name})}).first().click();
    await page.locator('.destination-button').nth(item.category==='wet'?0:1).click();
   }
   await page.getByRole('heading',{name:'अध्याय पूरा हुआ!',exact:true}).waitFor();
   await checkpoint('chapter1 completion → chapter2 intro, before any item',()=>page.locator('.chapter-complete .primary-button').click(),'ज्योति देखती');
   await checkpoint('chapter2 Replay',()=>page.locator('.intro-card .button-row > .secondary-button').click(),'ज्योति देखती');
   await checkpoint('chapter2 Next',()=>page.locator('.intro-card .primary-button').click(),'साफ़ पैकेट');
   await page.getByRole('button',{name:'English',exact:true}).click();
   await checkpoint('language switch back to Hindi',()=>page.getByRole('button',{name:'हिन्दी',exact:true}).click(),'साफ़ पैकेट');
   await page.getByRole('button',{name:'Mute audio',exact:true}).click();
   const before=await page.evaluate(()=>window.__nextTake);
   await page.locator('.intro-card .button-row > .secondary-button').click();
   await page.waitForTimeout(200);
   assert.equal(await page.evaluate(()=>window.__nextTake),before);
   await page.getByRole('button',{name:'Unmute audio',exact:true}).click();
   await checkpoint('Replay after unmute',()=>page.locator('.intro-card .button-row > .secondary-button').click(),'साफ़ पैकेट');
  }
  // No absent-recording requests and no stale take may start after the newest take.
  const events=await page.evaluate(()=>window.__speechEvents);
  let newest=0;
  for(const e of events){if(e.type==='submit')newest=e.take;if(e.type==='start')assert.equal(e.take,newest,'Stale speech started after its replacement');}
  assert.deepEqual(audioResponses,[],'No recordings are installed in this checkout');
  reports.push({base,language,stages,logs,audioResponses,events});
  await writeFile(`test-results/real-narration-${label}.json`,JSON.stringify(reports,null,2));
  await page.screenshot({path:`test-results/real-narration-${label}-${language}.png`,fullPage:true});
  await page.close();
 }
}finally{await browser.close();}
