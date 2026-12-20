import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true });
const page = await browser.newPage();
const endpoint = 'http://127.0.0.1:8080/v1/projects/demo-jyoti/databases/(default)/documents/registrations';
const list = async () => (await (await fetch(endpoint, { headers: { Authorization: 'Bearer owner' } })).json()).documents ?? [];
const initial = await list();
try {
  await page.goto('http://127.0.0.1:5176');
  console.log('Opened homepage');
  // Native UI quick play remains available without triggering Firebase.
  const firebaseRequests=[];
  page.on('request', r => { if (/9099|8080|googleapis/.test(r.url())) firebaseRequests.push(r.url()); });
  await page.getByRole('button',{name:'Play with Jyoti',exact:true}).click();
  await page.getByRole('heading',{name:"Choose Jyoti's next stop"}).waitFor();
  assert.equal(firebaseRequests.length,0);
  await page.getByRole('button',{name:'Return to home screen',exact:true}).click();
  console.log('Quick play checked');
  const progress = await page.evaluate(()=>JSON.stringify(localStorage));
  await page.getByRole('button',{name:'Join the programme',exact:true}).click();
  async function fill(name,student=true) {
    await page.getByLabel('Participant name',{exact:true}).fill(name);
    await page.getByLabel('Age',{exact:true}).fill(student?'12':'32');
    await page.getByLabel(student?'Parent or school contact mobile number':'Mobile number',{exact:true}).fill('9000000000');
    await page.getByLabel('Number of household members',{exact:true}).fill('4');
    if(student) {
      await page.getByLabel('School name (manual entry)',{exact:true}).fill('Fictional School');
      await page.getByLabel('School type',{exact:true}).selectOption('MCD');
    } else {
      await page.getByLabel('Address',{exact:true}).fill('1 Fictional Street');
      await page.getByLabel('Area',{exact:true}).fill('Test Area');
      await page.getByLabel('PIN code',{exact:true}).fill('110001');
    }
  }
  await fill('Fictional Browser Student');
  console.log('Student form filled');
  // Fail before transmission, retain the form, then retry through real emulators.
  await page.context().setOffline(true);
  await page.getByRole('button',{name:'Submit registration',exact:true}).click();
  await page.getByRole('alert').waitFor({timeout:45000});
  assert.equal(await page.getByLabel('Participant name',{exact:true}).inputValue(),'Fictional Browser Student');
  console.log('Offline error shown; retrying');
  await page.context().setOffline(false);
  await page.getByRole('button',{name:'Retry registration',exact:true}).click();
  await page.getByRole('heading',{name:'Registration saved',exact:true}).waitFor({timeout:30000});
  for(const [name,student] of [['Fictional Browser Second Student',true],['Fictional Browser Adult',false]]) {
    await page.getByRole('button',{name:'Register another participant',exact:true}).click();
    if(!student) { await page.getByRole('button',{name:/^Profession or type of shop/}).click(); await page.getByRole('menuitemradio',{name:'Household',exact:true}).click(); }
    await fill(name,student);
    await page.getByRole('button',{name:'Submit registration',exact:true}).click({clickCount:2});
    await page.getByRole('heading',{name:'Registration saved',exact:true}).waitFor({timeout:30000});
  }
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),progress,'Registration must preserve game progress');
  const documents = (await list()).filter(d => !initial.some(old => old.name === d.name));
  assert.equal(documents.length, 3);
  assert.equal(new Set(documents.map(d => d.fields.submitterUid.stringValue)).size, 1);
  for (const d of documents) { assert.equal(d.fields.status.stringValue, 'unverified'); assert.ok(d.fields.createdAt.timestampValue); }
  // Exercise acknowledged-write retry through the same production transaction function.
  const first = documents.find(d => d.fields.name.stringValue === 'Fictional Browser Student');
  await page.evaluate(async record => {
    const { registrationServices } = await import('/src/registration/firebase.ts');
    const { saveRegistration } = await import('/src/registration/save.ts');
    const { db, uid } = await registrationServices();
    const payload = Object.fromEntries(Object.entries(record.fields).filter(([k]) => !['submitterUid','status','createdAt'].includes(k)).map(([k,v]) => [k, 'integerValue' in v ? Number(v.integerValue) : v.stringValue]));
    await saveRegistration(db, uid, record.name.split('/').at(-1), payload);
  }, first);
  assert.equal((await list()).length, initial.length + 3);
  assert.equal((await list()).find(d => d.name === first.name).fields.createdAt.timestampValue, first.fields.createdAt.timestampValue);
  console.log('PASS: normal browser quick play, offline retry, student + second student + adult, duplicate click, saved game unchanged.');
} catch (error) { console.error(error); await page.screenshot({path:'test-results/registration-failure.png'}); console.error(await page.locator('.programme-registration').innerText()); throw error; } finally { await browser.close(); }
