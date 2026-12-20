import { ProfessionMenu } from './ProfessionMenu';
import { type LearningProfile } from '../data/shop/catalogue';
import { useGameStore } from '../state/gameStore';
import { availableChapters } from '../data/chapters';
import { registrationErrorMessage } from '../registration/errors';
import { registrationServices } from '../registration/firebase';
import { saveRegistration } from '../registration/save';
import { useRef, useState, type FormEvent } from 'react';
import { emptyRegistration, validateRegistration, type Registration } from '../registration/model';

type Props = {
  registrationId?: string;
  runId?: string;
  linked?: boolean;
  saved?: boolean;
  hi?: boolean;
  onSaved?: (id: string) => void;
  onPlay?: (id: string, profile: LearningProfile) => void;
};
export function ProgrammeRegistration({ registrationId, runId, linked = false, saved = false, hi = false, onSaved, onPlay }: Props) {
  const [form, setForm] = useState(emptyRegistration);
  const [state, setState] = useState<'idle' | 'pending' | 'success' | 'error'>(saved ? 'success' : 'idle');
  const [error, setError] = useState('');
  const busy = useRef(false);
  const attempt = useRef<{ id: string; participant: Registration } | undefined>(undefined);
  const student = form.profession === 'Student';
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const invalid = linked ? undefined : validateRegistration(form);
    if (invalid) { setError(invalid); setState('error'); return; }
    busy.current = true;
    attempt.current ??= { id: registrationId ?? crypto.randomUUID(), participant: { ...form } };
    setState('pending'); setError('');
    try {
      const { db, uid } = await registrationServices();
      await saveRegistration(db, uid, attempt.current.id, linked ? undefined : attempt.current.participant, runId, availableChapters(useGameStore.getState().profile).length);
      onSaved?.(attempt.current.id);
      setState('success');
      if (!runId) onPlay?.(attempt.current.id, { profession: attempt.current.participant.profession, subcategory: attempt.current.participant.subcategory });
    } catch (error) {
      setError(registrationErrorMessage(error, hi));
      setState('error');
    } finally { busy.current = false; }
  }
  const field = (key: keyof Registration, label: string, maxLength: number, type = 'text') => (
    <label key={key}>{label}<input required type={type} maxLength={maxLength}
      min={key === 'age' ? 3 : 1} max={key === 'age' ? 120 : 100}
      value={form[key] || ''} onChange={e => setForm({ ...form, [key]: type === 'number' ? Number(e.target.value) : e.target.value })} /></label>
  );
  return <section className="programme-registration">
    <p>Complete this registration before playing. Your profession and shop type determine your chapters. School staff or a parent can help students register. Contact details are stored for programme registration; phone verification comes later.</p>
    <div id="programme-form">
      {state === 'success' ? <div role="status"><h3>{runId ? hi ? 'उपलब्धि तुम्हारे पंजीकरण में सहेज दी गई है' : 'Achievement saved to your registration' : 'Registration saved'}</h3><p>Your registration is unverified. No email or SMS verification has been sent.</p>
        {!runId && onPlay && <button type="button" className="primary-button" onClick={() => onPlay(attempt.current!.id, attempt.current!.participant)}>Continue to introduction</button>}
        {!runId && <button type="button" className="secondary-button" onClick={() => { attempt.current = undefined; setForm(emptyRegistration()); setState('idle'); }}>Register another participant</button>}
      </div> : <form onSubmit={submit}>
        {linked ? <p>{hi ? 'इस रन से जुड़े पंजीकरण में उपलब्धि सहेजें। साझा डिवाइस पर अगला खिलाड़ी नया गेम शुरू करे।' : 'Save to the participant explicitly linked to this run. The next player on this device should start a new game.'}</p> : <fieldset disabled={state === 'pending' || Boolean(attempt.current)}><legend>Participant details</legend>
          {field('name', 'Participant name', 100)}
          <ProfessionMenu profession={form.profession} subcategory={form.subcategory} disabled={state === 'pending' || Boolean(attempt.current)} onChange={profile => setForm({ ...form, ...profile, school: '', schoolType: '', address: '', area: '', pinCode: '' })} />
          {!['Student', 'Household', 'House-helper', 'Office', 'Shopkeeper'].includes(form.profession) && <div className="registration-wide-field">{field('subcategory', 'Profession or business details', 100)}</div>}
          {field('age', 'Age', 3, 'number')}
          <label>Gender (optional)<select aria-label="Gender (optional)" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}><option value="">Not specified</option>{['Female', 'Male', 'Other', 'Prefer not to say'].map(g => <option key={g}>{g}</option>)}</select></label>
          {field('familyCount', 'Number of household members', 3, 'number')}
          {field('phone', student ? 'Parent or school contact mobile number' : 'Mobile number', 10, 'tel')}
          {student ? <><p>School and student lists have not been supplied yet. Enter these details manually for now; names are not shown publicly.</p>{field('school', 'School name (manual entry)', 150)}<label>School type<select aria-label="School type" required value={form.schoolType} onChange={e => setForm({ ...form, schoolType: e.target.value })}><option value="">Choose school type</option>{['MCD', 'Central', 'Private', 'Other'].map(t => <option key={t}>{t}</option>)}</select></label></> : <>{field('address', 'Address', 250)}{field('area', 'Area', 100)}{field('pinCode', 'PIN code', 6)}</>}
        </fieldset>}
        {state === 'error' && <p role="alert">{error}</p>}
        {state === 'pending' && <p role="status">Saving registration. Waiting for confirmation…</p>}
        <button className="primary-button registration-submit" disabled={state === 'pending'} type="submit">{state === 'pending' ? hi ? 'सहेज रहे हैं…' : 'Saving…' : attempt.current ? hi ? 'फिर कोशिश करें' : 'Retry registration' : linked ? hi ? 'इस पंजीकरण में सहेजें' : 'Save to this registration' : 'Submit registration'}</button>
      </form>}
    </div>
  </section>;
}
