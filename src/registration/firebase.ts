import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

let services: ReturnType<typeof initialize> | undefined;
function initialize() {
  const env = import.meta.env;
  const emulator = env.VITE_FIREBASE_USE_EMULATORS === 'true';
  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID || !env.VITE_FIREBASE_APP_ID) throw new Error('registration/config');
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: emulator ? 'demo-jyoti' : env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  }, 'programme-registration');
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return { auth, db };
}
export function firebaseServices() {
  services ??= initialize();
  return services;
}
export async function registrationServices() {
  const { auth, db } = firebaseServices();
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('registration/unauthorized');
  return { db, uid: user.uid };
}
