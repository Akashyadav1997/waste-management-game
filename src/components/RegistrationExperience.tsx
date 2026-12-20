import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ProgrammeRegistration } from './ProgrammeRegistration';
import { useGameStore } from '../state/gameStore';
import { audioController } from '../game/audio';

type Request = { key: string; runId?: string; registrationId?: string; linked?: boolean; saved?: boolean };
const RegistrationContext = createContext<(completion?: boolean) => void>(() => {});

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request>();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const screen = useGameStore(s => s.screen);
  const hi = useGameStore(s => s.settings.language === 'hi');
  function launch(completion = false) {
    const state = useGameStore.getState();
    trigger.current = document.activeElement as HTMLElement;
    if (completion) {
      const registrationId = state.prepareRegistration();
      setRequest(previous => previous?.runId === state.run.id ? previous : {
        key: state.run.id, runId: state.run.id, registrationId, linked: Boolean(state.run.registrationId), saved: state.run.achievementSaved,
      });
    } else {
      state.startNew();
      setRequest(previous => previous && !previous.runId ? previous : { key: crypto.randomUUID() });
    }
    audioController.stopSpeech(true);
    setOpen(true);
  }
  const close = () => {
    setOpen(false);
    if (useGameStore.getState().screen === 'registration') useGameStore.getState().openTitle();
  };
  useEffect(() => {
    if (screen !== 'registration') return;
    trigger.current = document.activeElement as HTMLElement;
    setRequest(previous => previous && !previous.runId ? previous : { key: crypto.randomUUID() });
    setOpen(true);
  }, [screen]);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open) {
      node.showModal();
      node.querySelector<HTMLButtonElement>('[data-close]')?.focus();
    } else if (node.open) {
      node.close();
      if (trigger.current?.isConnected) trigger.current.focus();
      else document.getElementById('completion-title')?.focus();
    }
  }, [open]);
  // VisualViewport follows the mobile keyboard; the form itself remains scrollable.
  useEffect(() => {
    const viewport = window.visualViewport;
    const resize = () => {
      dialog.current?.style.setProperty('--dialog-height', `${viewport?.height ?? window.innerHeight}px`);
      if (open && dialog.current?.contains(document.activeElement)) {
        (document.activeElement as HTMLElement)?.scrollIntoView?.({ block: 'nearest' });
      }
    };
    resize(); viewport?.addEventListener('resize', resize);
    return () => viewport?.removeEventListener('resize', resize);
  }, [open]);
  return <RegistrationContext.Provider value={launch}>
    {children}
    <dialog ref={dialog} className="registration-dialog" aria-labelledby="registration-title"
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], [tabindex]'))
          .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0);
        const first = elements[0], last = elements.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === event.currentTarget)) {
          event.preventDefault(); first?.focus();
        }
      }}
      onCancel={event => { event.preventDefault(); close(); }}>
      <header className="registration-dialog-header">
        <h2 id="registration-title">{request?.runId ? hi ? 'पंजीकरण और उपलब्धि' : 'Registration and achievement' : 'Join the programme'}</h2>
        <button type="button" data-close onClick={close}>{hi ? 'बंद करें' : 'Close'}</button>
      </header>
      {request && <ProgrammeRegistration key={request.key} runId={request.runId} registrationId={request.registrationId} linked={request.linked} saved={request.saved} hi={hi}
        onSaved={id => { if (request.runId) useGameStore.getState().acknowledgeAchievement(request.runId, id); }}
        onPlay={(id, profile) => {
          if (useGameStore.getState().screen !== 'registration') return;
          useGameStore.getState().startRegisteredRun(id, profile); setOpen(false); setRequest(undefined);
        }} />}
    </dialog>
  </RegistrationContext.Provider>;
}
export function JoinProgrammeButton({ primary = false }: { primary?: boolean }) {
  const launch = useContext(RegistrationContext);
  return <button type="button" className={primary ? 'lets-play-button' : 'hero-join secondary-button'} onClick={() => launch()}>Join the programme</button>;
}
export function CompletionRegistration() {
  const launch = useContext(RegistrationContext);
  const run = useGameStore(s => s.run);
  const hi = useGameStore(s => s.settings.language === 'hi');
  const dismiss = useGameStore(s => s.dismissInvitation);
  return <div className="completion-registration">
    <p role={run.achievementSaved ? 'status' : undefined}>{run.achievementSaved
      ? hi ? 'उपलब्धि तुम्हारे पंजीकरण में सहेज दी गई है' : 'Achievement saved to your registration'
      : hi ? 'तुम्हारी प्रगति इस डिवाइस पर सहेजी गई है। उपलब्धि अपने पंजीकरण में सहेजें।' : 'Your completed run is saved on this device. Save the achievement to your registration.'}</p>
    <button type="button" className="primary-button" onClick={() => launch(true)}>{run.achievementSaved
      ? hi ? 'सहेजी गई उपलब्धि देखें' : 'View saved achievement'
      : run.invitationDismissed ? hi ? 'उपलब्धि सहेजने के विकल्प' : 'Achievement saving options'
      : run.registrationId ? hi ? 'जुड़े पंजीकरण में उपलब्धि सहेजें' : 'Save achievement to linked registration'
      : hi ? 'पंजीकरण करके उपलब्धि सहेजें' : 'Register and save achievement'}</button>
    {!run.invitationDismissed && !run.achievementSaved && <button type="button" className="secondary-button" onClick={dismiss}>{hi ? 'बाद में' : 'Maybe later'}</button>}
  </div>;
}
