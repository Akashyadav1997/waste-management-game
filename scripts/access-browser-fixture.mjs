// Only local demo emulators; never send test accounts or approvals to production.
import assert from 'node:assert/strict';
const authBase = 'http://127.0.0.1:9099';
const documents = 'http://127.0.0.1:8080/v1/projects/demo-jyoti/databases/(default)/documents';
export async function reviewAccess(uid, status) {
  const response = await fetch(`${documents}/accessRequests/${uid}?updateMask.fieldPaths=status&updateMask.fieldPaths=reviewedAt`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({fields:{status:{stringValue:status},reviewedAt:{timestampValue:new Date().toISOString()}}}),
  });
  assert(response.ok, await response.text());
}
export async function prepareMember(page, { checkLifecycle = false } = {}) {
  assert(['127.0.0.1','localhost'].includes(new URL(page.url()).hostname));
  await page.getByRole('button',{name:'Play Game',exact:true}).click();
  const entry = async () => {
    await page.locator('.registration-dialog[open]').waitFor();
    await page.keyboard.press('Escape');
  };
  const email = `member-${Date.now()}@example.test`, password = 'Fictional-password-123!';
  await page.getByLabel('Email address', { exact:true }).fill(email);
  await page.getByLabel('Password', {exact:true}).fill(password);
  if (checkLifecycle) {
    const field = page.getByLabel('Password', {exact:true});
    assert.equal(await field.getAttribute('type'), 'password');
    await page.getByRole('button',{name:'Show password',exact:true}).click();
    assert.equal(await field.getAttribute('type'), 'text');
    assert.equal(await field.inputValue(), password);
    await page.getByRole('button',{name:'Hide password',exact:true}).click();
    assert.equal(await field.getAttribute('type'), 'password');
    await page.screenshot({path:'test-results/member-signup-desktop.png',fullPage:true});
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path:'test-results/member-signup-mobile.png',fullPage:true});
    await page.setViewportSize({width:1440,height:1050});
  }
  await page.getByRole('button',{name:'Create account & verify email',exact:true}).click();
  await page.getByText('Verification email sent. Open the link in your inbox, then return here.',{exact:true}).waitFor();
  const account = await page.evaluate(async()=> (await import('/src/registration/firebase.ts')).firebaseServices().auth.currentUser.uid);
  if (checkLifecycle) {
    assert.equal(await page.getByRole('button',{name:'Send access request',exact:true}).count(),0);
    const denied = await fetch(`${documents}/accessRequests/${account}`,{headers:{Authorization:'Bearer owner'}});
    assert.equal(denied.status,404);
    await page.getByRole('button',{name:'I’ve verified my email',exact:true}).click();
    await page.getByText('Your email is not verified yet. Open the verification link and try again.',{exact:true}).waitFor();
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:'test-results/member-verify-mobile.png',fullPage:true});
  }
  const codes = await (await fetch(`${authBase}/emulator/v1/projects/demo-jyoti/oobCodes`)).json();
  const verification = codes.oobCodes.find(code=>code.email===email && code.requestType==='VERIFY_EMAIL');
  assert(verification);
  const verified = await fetch(`${authBase}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key`,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({oobCode:verification.oobCode}),
  });
  assert(verified.ok,await verified.text());
  await page.getByRole('button',{name:'I’ve verified my email',exact:true}).click();
  await page.getByRole('button',{name:'Send access request',exact:true}).click();
  await page.getByRole('heading',{name:'Your request is with us',exact:true}).waitFor();
  if (checkLifecycle) {
    await page.reload();
    await page.getByRole('button',{name:'Play Game',exact:true}).click();
    await page.getByRole('heading',{name:'Your request is with us',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Join the programme',exact:true}).count(),0);
    await page.screenshot({path:'test-results/member-pending-mobile.png',fullPage:true});
    await reviewAccess(account,'rejected');
    await page.getByRole('heading',{name:'Request not approved',exact:true}).waitFor();
    await reviewAccess(account,'approved');
    await entry();
    await reviewAccess(account,'revoked');
    await page.getByRole('heading',{name:'Access is paused',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Join the programme',exact:true}).count(),0);
  }
  await reviewAccess(account,'approved');
  await entry();
  if (checkLifecycle) {
    await page.context().setOffline(true);
    await page.getByRole('heading',{name:'Connect to continue',exact:true}).waitFor();
    await page.context().setOffline(false);
    await entry();
    await page.getByRole('button', { name: /^(Open settings|Game settings)$/ }).click();
    const panel = page.getByRole('dialog', {name:'Account & settings'});
    await panel.waitFor();
    assert((await panel.innerText()).includes(email), 'Account panel shows the authenticated email');
    await panel.getByText('User ID', {exact:true}).click();
    await page.screenshot({path:'test-results/account-settings-mobile.png'});
    await panel.getByRole('heading').click();
    assert(await panel.isVisible(), 'Clicking inside keeps settings open');
    await page.locator('.account-backdrop').click({position:{x:2,y:2}});
    assert.equal(await panel.count(),0,'Outside click closes settings');
    await page.getByRole('button', { name: /^(Open settings|Game settings)$/ }).click();
    await page.keyboard.press('Escape');
    assert.equal(await panel.count(),0,'Escape closes settings');
    await page.getByRole('button', { name: /^(Open settings|Game settings)$/ }).click();
    await page.getByRole('button',{name:'Sign out',exact:true}).click();
    await page.getByRole('button',{name:'Already registered? Sign in',exact:true}).click();
    await page.getByLabel('Email address',{exact:true}).fill(email);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await entry();
    await page.setViewportSize({width:1440,height:1050});
    console.log('PASS: account creation, email verification, explicit request, pending reload, rejection, approval, revocation, offline lock and sign-in.');
  }
  return {uid:account,email,password};
}
