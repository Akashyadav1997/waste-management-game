import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5178';
const browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try {
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const context=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='2d'?context.call(this,kind,...args):null;};
  window.__speech=[];window.__clips=[];
  const events=new EventTarget();
  Object.defineProperty(window,'speechSynthesis',{value:{
   getVoices:()=>[{name:'Samantha',lang:'en-US',voiceURI:'en',localService:true},{name:'Lekha',lang:'hi-IN',voiceURI:'hi',localService:true}],
   addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),
   speak:u=>{window.__speech.push(u);u.onstart?.();},cancel:()=>window.__speech.forEach(u=>u.cancelled=true),resume(){}
  }});
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  window.Audio=class{
   constructor(src){this.src=src;window.__clips.push(this);}
   play(){this.timer=setTimeout(()=>this.onerror?.(),20);return Promise.resolve();}
   pause(){clearTimeout(this.timer);this.cancelled=true;}
   load(){} removeAttribute(){}
  };
 });
 await page.goto(base);
 await page.getByRole('button',{name:'हिन्दी',exact:true}).click();
 await page.getByRole('button',{name:'Play with Jyoti',exact:true}).click();
 await page.getByRole('button',{name:'Play Chapter 1: Breakfast Sorting',exact:true}).click();
 const data=await page.evaluate(async()=>{
  const {chapters}=await import('/src/data/chapters.ts');
  const {wasteItems}=await import('/src/data/wasteItems.ts');
  const {chapterOneItemName}=await import('/src/game/narration.ts');
  const {chapterTitle}=await import('/src/game/chapterDialogue.ts');
  const {binScheme}=await import('/src/data/bins.ts');
  return chapters.map(c=>({id:c.id,title:c.title,hi:chapterTitle(c,'hi'),items:c.itemIds.map(id=>{
   const item=wasteItems.find(i=>i.id===id);
   const bins=binScheme.filter(b=>c.destinationIds.includes(b.id));
   return {name:c.id==='kitchen'?chapterOneItemName(id,'hi'):item.displayName,bin:bins.findIndex(b=>b.acceptedCategories.includes(item.category))};
  })}));
 });
 const assertLanguage=async language=>{
  await page.waitForFunction(lang=>window.__speech.at(-1)?.lang.startsWith(lang)&&!window.__speech.at(-1)?.cancelled,language);
  assert.equal(await page.evaluate(()=>window.__speech.filter(u=>!u.cancelled).length),1);
 };
 await mkdir('test-results',{recursive:true});
 for(let index=0;index<data.length;index++){
  const chapter=data[index];
  await page.getByRole('heading',{name:chapter.hi,exact:true}).waitFor();
  await assertLanguage('hi');
  if(index===1){
   assert.ok((await page.locator('.intro-card').innerText()).includes('ज्योति देखती है कि वॉशबेसिन के आसपास खाली पैकेट पड़े हैं।'));
   await page.screenshot({path:'test-results/chapter2-hindi-first-modal.png',fullPage:true});
   await page.reload();
   await page.getByRole('button',{name:'Continue',exact:true}).click();
   await page.getByRole('button',{name:'Play Chapter 2: No Waste in Drains',exact:true}).click();
   await page.getByRole('heading',{name:chapter.hi,exact:true}).waitFor();
   await assertLanguage('hi');
  }
  for(let step=0;step<2;step++){
   await page.evaluate(()=>{const u=window.__speech.at(-1);window.__old=[u.onend,u.onerror,u.onstart];window.__clipOld=window.__clips.map(a=>[a.onended,a.onerror,a.onplaying]);});
   await page.getByRole('button',{name:'English',exact:true}).click();
   await assertLanguage('en');
   await page.getByRole('button',{name:'हिन्दी',exact:true}).click();
   await assertLanguage('hi');
   await page.evaluate(()=>{window.__old.forEach(f=>f?.({}));window.__clipOld.flat().forEach(f=>f?.({}));});
   await assertLanguage('hi');
   await page.locator('.intro-card .secondary-button').click();
   await assertLanguage('hi');
   assert.equal(await page.locator('.intro-card').getAttribute('lang'),'hi');
   await page.locator('.intro-card .primary-button').click();
  }
  await assertLanguage('hi');
  // Complete the chapter entirely through the visible sorting menu, without store mutations.
  for(const item of chapter.items){
   await page.locator('.item-button').filter({has:page.locator('span',{hasText:item.name})}).first().click();
   await page.locator('.destination-button').nth(item.bin).click();
  }
  await page.getByRole('heading',{name:'अध्याय पूरा हुआ!',exact:true}).waitFor();
  await assertLanguage('hi');
  assert.equal(await page.locator('.chapter-complete').getAttribute('lang'),'hi');
  await page.locator('.chapter-complete .primary-button').click();
  console.log(`Normal UI flow: ${chapter.id} Hindi intro 1/2, switch, Replay, instructions, all drops, completion passed`);
 }
 await page.getByRole('heading',{name:'ज्योति का मोहल्ला और साफ़ हो गया!',exact:true}).waitFor();
 await assertLanguage('hi');
 // Muting and replaying a modal must stay silent.
 await page.getByRole('button',{name:'अध्याय फिर खेलें',exact:true}).click();
 await page.getByRole('button',{name:'Replay Chapter 2: No Waste in Drains',exact:true}).click();
 await assertLanguage('hi');
 await page.getByRole('button',{name:'Mute audio',exact:true}).click();
 const count=await page.evaluate(()=>window.__speech.length);
 await page.locator('.intro-card .secondary-button').click();
 await page.locator('.intro-card .primary-button').click();
 assert.equal(await page.evaluate(()=>window.__speech.length),count);
 assert.equal(await page.evaluate(()=>window.__speech.filter(u=>!u.cancelled).length),0);
 assert.ok(await page.evaluate(()=>window.__clips.every(a=>!a.src.includes('/en/'))));
 assert.deepEqual(errors,[]);
 console.log('Reloaded Chapter 2 before item selection; mute; final completion; no English clip requests: passed');

 const real=await browser.newPage();
 await real.goto(`${base}/?voiceSamples=en#english-narrator-samples`);
 await real.waitForFunction(()=>speechSynthesis.getVoices().length>0);
 await real.evaluate(()=>{
  window.__real=[];
  const speak=speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak=u=>{window.__real.push({text:u.text,voice:u.voice?.name,language:u.lang,rate:u.rate});speak(u);};
 });
 for(const name of ['Chapter introduction','Item instruction','Retry']){
  await real.getByRole('button',{name,exact:true}).click();
  await real.waitForTimeout(1000);
  console.log('Real English sample:',await real.evaluate(async()=>{const {narrationPlayer}=await import('/src/game/narration.ts');return {...window.__real.at(-1),status:narrationPlayer.getSnapshot().status};}));
 }
 await real.getByRole('button',{name:'Stop sample',exact:true}).click();
 console.log('Real speech-start checks are not listening verification.');
}finally{await browser.close();}
