import { doc, runTransaction, serverTimestamp, type Firestore } from 'firebase/firestore';
import { validateRegistration, type Registration } from './model';

// One immutable completion document per run, explicitly linked to a participant.
export async function saveRegistration(db: Firestore, uid: string, id: string, participant?: Registration, runId?: string, chapterCount = 1) {
  if (![1, 2].includes(chapterCount)) throw new Error('registration/invalid');
  if (participant && validateRegistration(participant)) throw new Error('registration/invalid');
  if (!participant && !runId) throw new Error('registration/invalid');
  const ref = doc(db, 'registrations', id);
  const achievement = runId ? doc(db, 'completions', runId) : undefined;
  await runTransaction(db, async transaction => {
    const existing = await transaction.get(ref);
    const completed = achievement ? await transaction.get(achievement) : undefined;
    if (existing.exists()) {
      const saved = existing.data();
      if (saved.submitterUid !== uid || (participant && Object.entries(participant).some(([key, value]) => saved[key] !== value))) throw new Error('registration/conflict');
    } else {
      if (!participant) throw new Error('registration/missing');
      transaction.set(ref, { ...participant, submitterUid: uid, createdAt: serverTimestamp(), status: 'unverified' });
    }
    if (completed?.exists()) {
      if (completed.data().registrationId !== id || completed.data().submitterUid !== uid) throw new Error('registration/conflict');
    } else if (achievement) {
      transaction.set(achievement, { registrationId: id, submitterUid: uid, chapterCount, createdAt: serverTimestamp() });
    }
  });
}
