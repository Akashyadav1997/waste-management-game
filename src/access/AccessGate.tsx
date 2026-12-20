import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { createUserWithEmailAndPassword, getIdToken, onIdTokenChanged, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { firebaseServices } from '../registration/firebase';
import { audioController } from '../game/audio';
import { useGameStore } from '../state/gameStore';
import { accessError, accessStatus } from './model';
import './access.css';
import { MemberContext } from './MemberContext';

type Phase = 'loading' | 'signed-out' | 'verify' | 'missing' | 'pending' | 'approved' | 'rejected' | 'revoked' | 'invalid' | 'error';
const ownerKey = 'jyoti:progress-owner';

export function AccessGate({ children, landing }: { children: ReactNode; landing: (onPlay: () => void) => ReactNode }) {
  const [started, setStarted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [mode, setMode] = useState<'create' | 'login' | 'reset'>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [retry, setRetry] = useState(0);
  const [resendAt, setResendAt] = useState(0);

  useEffect(() => {
    if (!started) return;
    let active = true;
    let stopSnapshot = () => {};
    let stopAuth = () => {};
    const disconnected = () => { setOnline(false); setPhase('loading'); audioController.stopAll(); };
    const connected = () => { setOnline(true); setRetry(value => value + 1); };
    window.addEventListener('offline', disconnected);
    window.addEventListener('online', connected);
    try {
      const { auth, db } = firebaseServices();
      stopAuth = onIdTokenChanged(auth, current => {
        stopSnapshot();
        if (!active) return;
        setUser(current?.isAnonymous ? null : current);
        setError('');
        setPhase('loading');
        if (!current || current.isAnonymous) { setPhase('signed-out'); return; }
        // Legacy anonymous progress must never be attributed to a new account.
        try {
          if (localStorage.getItem(ownerKey) !== current.uid) {
            useGameStore.getState().resetProgress();
            localStorage.setItem(ownerKey, current.uid);
          }
        } catch { useGameStore.getState().resetProgress(); }
        if (!current.emailVerified) { setPhase('verify'); return; }
        stopSnapshot = onSnapshot(doc(db, 'accessRequests', current.uid), { includeMetadataChanges: true }, snapshot => {
          if (!active || auth.currentUser?.uid !== current.uid) return;
          // Cached approvals cannot unlock the game while disconnected.
          if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) { setPhase('loading'); return; }
          setPhase(accessStatus(snapshot.exists() ? snapshot.data() : undefined, current.email));
        }, failure => { if (active) { setPhase('error'); setError(accessError(failure)); } });
      }, failure => { if (active) { setPhase('error'); setError(accessError(failure)); } });
    } catch (failure) { setPhase('error'); setError(accessError(failure)); }
    return () => {
      active = false;
      stopSnapshot(); stopAuth(); audioController.stopAll();
      window.removeEventListener('offline', disconnected);
      window.removeEventListener('online', connected);
    };
  }, [retry, started]);

  useEffect(() => { if (phase !== 'approved' || !online) audioController.stopAll(); }, [phase, online]);

  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try { await action(); } catch (failure) { setError(accessError(failure)); }
    finally { setBusy(false); }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    await perform(async () => {
      const { auth } = firebaseServices();
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage('If this email has an account, a password reset link will arrive shortly. Check your spam folder too.');
      } else if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        setPassword(''); setShowPassword(false);
      } else {
        const account = await createUserWithEmailAndPassword(auth, email.trim(), password);
        setPassword(''); setShowPassword(false);
        await sendEmailVerification(account.user);
        setResendAt(Date.now() + 60_000);
        setMessage('Verification email sent. Open the link in your inbox, then return here.');
      }
    });
  }
  const logout = () => perform(async () => {
    await signOut(firebaseServices().auth);
    useGameStore.getState().openTitle();
    setPassword(''); setShowPassword(false); setMessage('');
  });

  function home() {
    audioController.stopAll();
    window.dispatchEvent(new Event('stop-hindi-direct-test'));
    useGameStore.getState().openTitle();
    setPhase('loading'); setError(''); setMessage(''); setPassword(''); setShowPassword(false); setStarted(false);
  }
  if (!started) return landing(() => {
    audioController.stopAll();
    window.dispatchEvent(new Event('stop-hindi-direct-test'));
    setOnline(navigator.onLine);
    setStarted(true);
  });

  if (online && phase === 'approved' && user) return <MemberContext.Provider value={{ uid: user.uid, email: user.email ?? '', displayName: user.displayName, busy, error, logout }}>
    <div data-member-session="approved">{children}</div>
  </MemberContext.Provider>;

  return <main className="access-page">
    <section className="access-card" aria-labelledby="access-title">
      <div className="access-card-top">
        <button className="access-back" type="button" aria-label="Back to home" disabled={busy} onClick={home}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6M8 12h12" /></svg>
          <span>Back to home</span>
        </button>
        <div className="access-mark" aria-hidden="true">🌱</div>
      </div>
      <p className="access-eyebrow">JYOTI’S CLEAN WORLD</p>
      <h1 id="access-title">{!online ? 'Connect to continue' : phase === 'signed-out' ? (mode === 'create' ? 'Your cleaner world starts here' : mode === 'login' ? 'Welcome back' : 'Reset your password') : phase === 'verify' ? 'Check your inbox' : phase === 'missing' ? 'Request your membership' : phase === 'pending' ? 'Your request is with us' : phase === 'rejected' ? 'Request not approved' : phase === 'revoked' ? 'Access is paused' : phase === 'loading' ? 'Checking your access…' : 'We couldn’t confirm access'}</h1>
      <p className="access-description">{!online ? 'An internet connection is needed to confirm your membership.' : phase === 'signed-out' ? 'Verify your email and request access. Once approved, learn to sort waste with Jyoti.' : phase === 'verify' ? `Verify ${user?.email} using the link in your email before requesting access.` : phase === 'missing' ? 'Your email is verified. Send your request to the programme administrator to unlock the game.' : phase === 'pending' ? 'The administrator will review your request. You can leave and sign in later; this page updates when you are approved.' : phase === 'rejected' || phase === 'revoked' ? 'Please contact your programme administrator to discuss your access.' : phase === 'loading' ? 'Please wait while we securely check your account.' : 'Please retry or contact the programme administrator.'}</p>
      {online && phase === 'signed-out' && <form onSubmit={submit} className="access-form">
        <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></label>
        {mode !== 'reset' && <div className="access-password-field">
          <label htmlFor="member-password">Password</label>
          <div className="access-password-control">
            <input id="member-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'create' ? 'new-password' : 'current-password'} required minLength={mode === 'create' ? 8 : undefined} value={password} onChange={event => setPassword(event.target.value)} aria-describedby={mode === 'create' ? 'password-hint' : undefined} />
            <button className="access-password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls="member-password" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{showPassword && <path d="m3 3 18 18" />}</svg>
            </button>
          </div>
          {mode === 'create' && <small id="password-hint">Use at least 8 characters.</small>}
        </div>}
        <button className="access-primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'create' ? 'Create account & verify email' : mode === 'login' ? 'Sign in' : 'Send reset link'}</button>
        <div className="access-links">{mode !== 'login' && <button type="button" disabled={busy} onClick={() => { setMode('login'); setShowPassword(false); setError(''); setMessage(''); }}>Already registered? Sign in</button>}{mode !== 'create' && <button type="button" disabled={busy} onClick={() => { setMode('create'); setShowPassword(false); setError(''); setMessage(''); }}>Create an account</button>}{mode === 'login' && <button type="button" disabled={busy} onClick={() => { setMode('reset'); setShowPassword(false); setError(''); }}>Forgot password?</button>}</div>
      </form>}
      {online && phase === 'verify' && <div className="access-actions">
        <button className="access-primary" disabled={busy} onClick={() => perform(async () => {
          const current = firebaseServices().auth.currentUser;
          if (!current) return;
          await reload(current);
          await getIdToken(current, true);
          if (!current.emailVerified) setMessage('Your email is not verified yet. Open the verification link and try again.');
        })}>I’ve verified my email</button>
        <button disabled={busy} onClick={() => perform(async () => {
          if (Date.now() < resendAt) { setMessage('Please wait one minute before requesting another verification email.'); return; }
          if (!user) return;
          await sendEmailVerification(user);
          setResendAt(Date.now() + 60_000);
          setMessage('Verification email sent. Check your inbox and spam folder.');
        })}>Resend verification email</button>
      </div>}
      {online && phase === 'missing' && <button className="access-primary" disabled={busy} onClick={() => perform(async () => {
        const { auth, db } = firebaseServices();
        const current = auth.currentUser;
        if (!current?.emailVerified) throw new Error('unverified');
        const ref = doc(db, 'accessRequests', current.uid);
        await runTransaction(db, async transaction => {
          if (!(await transaction.get(ref)).exists()) transaction.set(ref, { email: current.email, status: 'pending', createdAt: serverTimestamp() });
        });
      })}>Send access request</button>}
      {online && ['error', 'invalid', 'loading', 'pending'].includes(phase) && <button disabled={busy} onClick={() => setRetry(value => value + 1)}>Check again</button>}
      {error && <p className="access-error" role="alert">{error}</p>}
      {message && <p className="access-message" role="status">{message}</p>}
      {user && <div className="access-account"><span>{user.email}</span><button type="button" disabled={busy} onClick={logout}>Sign out</button></div>}
      <p className="access-footnote">Email verification → Administrator approval → Start learning</p>
    </section>
  </main>;
}
