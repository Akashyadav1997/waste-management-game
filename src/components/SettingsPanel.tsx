import { useEffect, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { firebaseServices } from '../registration/firebase';
import { useMember } from '../access/MemberContext';
import { LanguageToggle } from './LanguageToggle';
import { useGameStore } from '../state/gameStore';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const member = useMember();
  const uid = member?.uid;
  const registrationId = useGameStore(state => state.run.registrationId);
  const [profile, setProfile] = useState<{ id: string; name: string } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!uid || !registrationId) return;
    let active = true;
    getDoc(doc(firebaseServices().db, 'registrations', registrationId)).then(snapshot => {
      const data = snapshot.data();
      if (active && data?.submitterUid === uid && typeof data.name === 'string') setProfile({ id: registrationId, name: data.name });
    }).catch(() => { /* Account identity remains available if the profile cannot be loaded. */ });
    return () => { active = false; };
  }, [uid, registrationId]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  const name = (profile?.id === registrationId ? profile?.name : null) || member?.displayName || 'Member';
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);

  return (
    <div className="modal-backdrop account-backdrop" role="presentation" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>

      <section ref={panel} className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" onKeyDown={event => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
        if (event.key === 'Tab') {
          const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), summary, [tabindex="0"]') ?? []).filter(node => node.getClientRects().length);
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      }}>
        <header>
          <div><p className="settings-eyebrow">YOUR SPACE</p><h2 id="settings-title">Account & settings</h2></div>
          <button type="button" className="modal-close-button" onClick={onClose} aria-label="Close settings">
            ✕
          </button>
        </header>
        {member && <div className="member-profile">
          <span className="account-avatar profile-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
          <div className="member-profile-copy"><strong>{name}</strong><span>{member.email}</span><span className="member-badge">✓ Approved member</span></div>
          <details className="member-id"><summary>User ID</summary><code>{member.uid}</code></details>
        </div>}
        <div className="setting-row"><span><strong>Language</strong><small>Choose your game language.</small></span><LanguageToggle /></div>
        <label className="setting-row">
          <span>
            <strong>Sound effects</strong>
            <small>Sounds for sorting and completing rounds.</small>
          </span>
          <input type="checkbox" checked={settings.effects} onChange={(event) => updateSettings({ effects: event.target.checked })} />
        </label>
        <label className="setting-row">
          <span>
            <strong>Narration</strong>
            <small>Listen to Jyoti’s guidance.</small>
          </span>
          <input type="checkbox" checked={settings.narration} onChange={(event) => updateSettings({ narration: event.target.checked })} />
        </label>
        <label className="setting-row">
          <span>
            <strong>Background music</strong>
            <small>Gentle music and sounds while you play.</small>
          </span>
          <input type="checkbox" checked={settings.ambience} onChange={(event) => updateSettings({ ambience: event.target.checked })} />
        </label>
        <label className="setting-row">
          <span>
            <strong>Reduced motion</strong>
            <small>Limits camera shifts and item animation.</small>
          </span>
          <input type="checkbox" checked={settings.reducedMotion} onChange={(event) => updateSettings({ reducedMotion: event.target.checked })} />
        </label>
        <details className="settings-advanced"><summary>More options</summary>
        <label className="setting-row">
          <span>
            <strong>Lower graphics</strong>
            <small>Reduces shadows and render resolution.</small>
          </span>
          <input type="checkbox" checked={settings.lowQuality} onChange={(event) => updateSettings({ lowQuality: event.target.checked })} />
        </label>

        <label className="setting-row slider-row">
          <span>
            <strong>Effects volume</strong>
            <small>{Math.round(settings.effectsVolume * 100)} percent</small>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.effectsVolume}
            onChange={(event) => updateSettings({ effectsVolume: Number(event.target.value) })}
          />
        </label>
        <label className="setting-row">
          <span>
            <strong>Browser voice fallback</strong>
            <small>Use a device voice when a recording is unavailable. Shop guidance uses the selected device voice directly.</small>
          </span>
          <input type="checkbox" checked={settings.browserSpeechFallback} onChange={(event) => updateSettings({ browserSpeechFallback: event.target.checked })} />
        </label>
        <label className="setting-row slider-row">
          <span>
            <strong>Narration volume</strong>
            <small>{Math.round(settings.narrationVolume * 100)} percent</small>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.narrationVolume}
            onChange={(event) => updateSettings({ narrationVolume: Number(event.target.value) })}
          />
        </label>
        <label className="setting-row slider-row">
          <span>
            <strong>Ambience volume</strong>
            <small>{Math.round(settings.ambienceVolume * 100)} percent</small>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.ambienceVolume}
            onChange={(event) => updateSettings({ ambienceVolume: Number(event.target.value) })}
          />
        </label>
        <div className="settings-danger-zone">
          <h3>Progress Management</h3>
          <p>Resetting progress clears all unlocked chapters and returns to the beginning.</p>
          <button
            type="button"
            className="danger-button"
            aria-label="Reset progress"
            onClick={() => {
              if (window.confirm('Are you sure you want to reset all saved progress? This will lock all chapters.')) {
                useGameStore.getState().resetProgress();
                onClose();
              }
            }}
          >
            Reset all saved progress
          </button>
        </div>
        </details>
        {member && <footer className="settings-footer"><span>Signed in securely</span><button className="account-signout" type="button" disabled={member.busy} onClick={member.logout}>{member.busy ? 'Signing out…' : 'Sign out'}</button></footer>}
        {member?.error && <p role="alert" className="access-error">{member.error}</p>}
      </section>
    </div>
  );
}
