import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const base=process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5176';
const endpoint='http://127.0.0.1:8080/v1/projects/demo-jyoti/databases/(default)/documents';
const records=async kind => (await (await fetch(`${endpoint}/${kind}`,{headers:{Authorization:'Bearer owner'}})).json()).documents ?? [];
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
// Use the game's accessible sorting controls, which are the supported no-WebGL path.
await page.addInitScript(()=>{
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='2d'?get.call(this,kind,...args):null;};
});
const progress=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('waste-management-game:v1')));
async function fill(name) {
 for(const [label,value] of [['Participant name',name],['Age','12'],['Parent or school contact mobile number','9000000000'],['Number of household members','4'],['School name (manual entry)','Fictional School']]) await page.getByLabel(label,{exact:true}).fill(value);
 await page.getByLabel('School type',{exact:true}).selectOption('MCD');
}
async function finish() {
 const data=await page.evaluate(async()=>{
  const {chapters}=await import('/src/data/chapters.ts');
  const {wasteItems}=await import('/src/data/wasteItems.ts');
  const {chapterOneItemName}=await import('/src/game/narration.ts');
  const {binScheme}=await import('/src/data/bins.ts');
  return chapters.map(c=>({...c,items:c.itemIds.map(id=>{const item=wasteItems.find(i=>i.id===id);return {name:c.id==='kitchen'?chapterOneItemName(id,'en'):item.displayName,bin:binScheme.filter(b=>c.destinationIds.includes(b.id)).findIndex(b=>b.acceptedCategories.includes(item.category))};})}));
 });
 await page.getByRole('button',{name:'Play Chapter 1: Breakfast Sorting',exact:true}).click();
 for(const chapter of data){
  await page.locator('.intro-card .primary-button').click();
  await page.locator('.intro-card .primary-button').click();
  for(const item of chapter.items){
   await page.locator('.item-button').filter({has:page.locator('span',{hasText:item.name})}).first().click();
   await page.locator('.destination-button').nth(item.bin).click();
  }
  if(chapter.order===6) assert.equal((await progress()).completedChapters.length,6,'completion persisted before invitation');
  await page.locator('.chapter-complete .primary-button').click();
 }
 await page.getByRole('heading',{name:'Jyoti’s neighbourhood is cleaner!',exact:true}).waitFor();
 assert.equal(await page.locator('dialog[open]').count(),0);
}
try {
 await mkdir('test-results',{recursive:true});
 await page.goto(base);
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  await page.screenshot({path:`test-results/hero-registration-${width}.png`});
  const join=page.getByRole('button',{name:'Join the programme',exact:true});
  await join.click();
  assert.equal(await page.locator('dialog[open]').count(),1);
  assert.equal(await page.getByRole('button',{name:'Close',exact:true}).evaluate(e=>e===document.activeElement),true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>!!document.activeElement.closest('dialog')),true);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>!!document.activeElement.closest('dialog')),true);
  await page.getByLabel('Participant name',{exact:true}).fill('Fictional draft');
  if(width===1440){await page.mouse.click(2,2);assert.equal(await page.locator('dialog[open]').count(),1);}
  await page.locator('dialog').evaluate(e=>e.scrollTo(0,0));
  await page.screenshot({path:`test-results/registration-dialog-${width}.png`});
  if(width===390){
   await page.setViewportSize({width:390,height:450});
   await page.getByLabel('School name (manual entry)',{exact:true}).fill('Fictional School');
   await page.getByRole('button',{name:'Submit registration',exact:true}).scrollIntoViewIfNeeded();
   assert.equal(await page.getByRole('button',{name:'Submit registration',exact:true}).isVisible(),true);
   assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth));
  }
  await page.keyboard.press('Escape');
  assert.equal(await join.evaluate(e=>e===document.activeElement),true);
  await join.click();
  assert.equal(await page.getByLabel('Participant name',{exact:true}).inputValue(),'Fictional draft');
  await page.getByRole('button',{name:'Close',exact:true}).click();
 }
 await page.setViewportSize({width:1440,height:1000});
 await page.getByRole('button',{name:'Play with Jyoti',exact:true}).click();
 await page.getByRole('button',{name:'Mute audio',exact:true}).click();
 await finish();
 await page.getByRole('button',{name:'हिन्दी',exact:true}).click();
 await page.getByRole('button',{name:'पंजीकरण करके उपलब्धि सहेजें',exact:true}).waitFor();
 await page.getByRole('button',{name:'बाद में',exact:true}).waitFor();
 await page.getByRole('button',{name:'English',exact:true}).click();
 const guestRun=(await progress()).run.id;
 await page.getByRole('button',{name:'Maybe later',exact:true}).click();
 assert.equal((await progress()).completedChapters.length,6);
 await page.reload();
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 assert.equal(await page.locator('dialog[open]').count(),0);
 assert.equal((await progress()).run.id,guestRun);
 assert.equal(await page.getByRole('button',{name:'Maybe later',exact:true}).count(),0);
 await page.getByRole('button',{name:'Achievement saving options',exact:true}).click();
 await fill('Fictional Guest Child');
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Achievement saving options',exact:true}).click();
 assert.equal(await page.getByLabel('Participant name',{exact:true}).inputValue(),'Fictional Guest Child');
 await page.context().setOffline(true);
 await page.getByRole('button',{name:'Submit registration',exact:true}).click();
 await page.getByRole('alert').waitFor({timeout:60000});
 assert.equal((await progress()).completedChapters.length,6);
 const pendingId=(await progress()).run.pendingRegistrationId;
 assert.equal((await records('completions')).some(d=>d.name.endsWith(guestRun)),false);
 await page.context().setOffline(false);
 await page.getByRole('button',{name:'Retry registration',exact:true}).click();
 await page.getByRole('heading',{name:'Achievement saved to your registration',exact:true}).waitFor({timeout:30000});
 assert.equal((await progress()).run.registrationId,pendingId);
 const completion=(await records('completions')).find(d=>d.name.endsWith(guestRun));
 assert.equal(completion.fields.registrationId.stringValue,pendingId);
 await page.getByRole('button',{name:'Close',exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'View saved achievement',exact:true}).evaluate(e=>e===document.activeElement),true);
 console.log('PASS: guest finishes, skips/reloads, closes/reopens draft, fails offline and retries atomically.');
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Reset progress',exact:true}).click();
 await page.getByRole('button',{name:'Join the programme',exact:true}).click();
 await fill('Fictional Linked Child');
 await page.getByRole('button',{name:'Submit registration',exact:true}).click();
 await page.getByRole('heading',{name:'Registration saved',exact:true}).waitFor({timeout:30000});
 await page.getByRole('button',{name:'Start a new game as this participant',exact:true}).click();
 const linked=(await progress()).run;
 assert.notEqual(linked.id,guestRun); assert.notEqual(linked.registrationId,pendingId);
 await page.getByRole('button',{name:'Mute audio',exact:true}).click();
 await finish();
 await page.getByRole('button',{name:'Save achievement to linked registration',exact:true}).click();
 assert.equal(await page.getByLabel('Participant name',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Save to this registration',exact:true}).click();
 await page.getByRole('heading',{name:'Achievement saved to your registration',exact:true}).waitFor({timeout:30000});
 const second=(await records('completions')).find(d=>d.name.endsWith(linked.id));
 assert.equal(second.fields.registrationId.stringValue,linked.registrationId);
 assert.equal(second.fields.submitterUid.stringValue,completion.fields.submitterUid.stringValue);
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Reset progress',exact:true}).click();
 await page.getByRole('button',{name:'Play with Jyoti',exact:true}).click();
 assert.equal((await progress()).run.registrationId,undefined);
 console.log('PASS: explicitly linked player finishes without form; two children share one UID but distinct runs/registrations; next guest has no inferred identity.');
} catch(error){ console.error(error); await page.screenshot({path:'test-results/completion-registration-failure.png'}); throw error; }
finally {await browser.close();}
