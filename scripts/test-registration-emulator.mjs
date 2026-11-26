import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const env = await initializeTestEnvironment({ projectId: 'demo-jyoti', firestore: { host: '127.0.0.1', port: 8080, rules: await readFile('firestore.rules','utf8') } });
const db = env.authenticatedContext('school-device').firestore();
const other = env.authenticatedContext('other-device').firestore();
const anon = env.unauthenticatedContext().firestore();
const student = { profession:'Student', subcategory:'', gender:'', name:'Fictional Student', age:12, phone:'9000000000', familyCount:4, school:'Fictional School', schoolType:'MCD', address:'', area:'', pinCode:'', submitterUid:'school-device', status:'unverified', createdAt:serverTimestamp() };
try {
  await env.clearFirestore();
  const id = randomUUID(), ref = doc(db,'registrations',id);
  await assertSucceeds(setDoc(ref, student));
  await assertSucceeds(getDoc(ref));
  await assertFails(getDoc(doc(other,'registrations',id)));
  await assertFails(getDoc(doc(anon,'registrations',id)));
  await assertFails(getDocs(collection(db,'registrations')));
  await assertFails(updateDoc(ref,{status:'verified'}));
  await assertFails(updateDoc(doc(other,'registrations',id),{status:'verified'}));
  await assertFails(deleteDoc(ref));
  const adult = {...student, profession:'Household', name:'Fictional Adult', age:30, school:'', schoolType:'', address:'1 Fictional Street', area:'Test Area', pinCode:'110001'};
  await assertSucceeds(setDoc(doc(db,'registrations',randomUUID()),adult));
  await assertSucceeds(setDoc(doc(db,'registrations',randomUUID()),{...student,name:'Fictional Second Student'}));
  for (const patch of [{status:'verified'},{submitterUid:'other-device'},{extra:'field'},{age:'12'},{age:0},{name:'x'.repeat(101)},{phone:'123'},{familyCount:0},{school:''},{createdAt:Timestamp.fromMillis(0)},{address:'private home'}]) {
    await assertFails(setDoc(doc(db,'registrations',randomUUID()),{...student,...patch}));
  }
  await assertFails(setDoc(doc(anon,'registrations',randomUUID()),student));
  await assertFails(setDoc(doc(db,'registrations','person-name'),student));
  await env.withSecurityRulesDisabled(async context => {
    assert.equal((await getDocs(collection(context.firestore(),'registrations'))).size,3);
  });
  const runId = randomUUID();
  const completion = { registrationId:id, submitterUid:'school-device', chapterCount:6, createdAt:serverTimestamp() };
  await assertSucceeds(setDoc(doc(db,'completions',runId), completion));
  await assertFails(getDoc(doc(other,'completions',runId)));
  await assertFails(getDocs(collection(db,'completions')));
  await assertFails(updateDoc(doc(db,'completions',runId),{registrationId:randomUUID()}));
  await assertFails(deleteDoc(doc(db,'completions',runId)));
  for (const patch of [{registrationId:randomUUID()},{chapterCount:5},{chapterCount:'6'},{submitterUid:'other-device'},{extra:true},{createdAt:Timestamp.fromMillis(0)}]) {
    await assertFails(setDoc(doc(db,'completions',randomUUID()),{...completion,...patch}));
  }
  await assertFails(setDoc(doc(other,'completions',randomUUID()),{...completion,submitterUid:'other-device'}));
  const atomicId=randomUUID(), atomicRun=randomUUID();
  const batch=writeBatch(db);
  batch.set(doc(db,'registrations',atomicId),student);
  batch.set(doc(db,'completions',atomicRun),{...completion,registrationId:atomicId});
  await assertSucceeds(batch.commit());
  const deniedId=randomUUID();
  const denied=writeBatch(db);
  denied.set(doc(db,'registrations',deniedId),student);
  denied.set(doc(db,'completions',randomUUID()),{...completion,registrationId:deniedId,chapterCount:2});
  await assertFails(denied.commit());
  assert.equal((await getDoc(doc(db,'registrations',deniedId))).exists(),false);
  console.log('PASS: atomic linked completion; malformed, orphan, cross-user and reassignment denied; failed batch leaves no registration.');
  console.log('PASS: student/non-student, two students sharing UID, ownership, list/update/delete denial, schema and verification rules.');
} finally { await env.cleanup(); }
