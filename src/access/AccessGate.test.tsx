import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccessGate } from './AccessGate';

vi.mock('../registration/firebase', () => ({ firebaseServices: () => ({auth: {}, db: {}}) }));
vi.mock('firebase/auth', async importOriginal => ({
  ...await importOriginal<typeof import('firebase/auth')>(),
  onIdTokenChanged: (_auth: unknown, callback: (user: null) => void) => { callback(null); return () => {}; },
}));
vi.mock('../game/audio', () => ({audioController: {stopAll: vi.fn()}}));

function mount() {
  render(<AccessGate landing={onPlay => <button onClick={onPlay}>Play Game</button>}><p>Protected game</p></AccessGate>);
  fireEvent.click(screen.getByRole('button', {name:'Play Game'}));
}
describe('membership controls', () => {
  it('toggles password visibility without submitting or losing its value', () => {
    mount();
    const password = screen.getByLabelText('Password');
    fireEvent.change(password, {target:{value:'Fictional-password'}});
    expect(password).toHaveAttribute('type','password');
    fireEvent.click(screen.getByRole('button',{name:'Show password'}));
    expect(password).toHaveAttribute('type','text');
    expect(password).toHaveValue('Fictional-password');
    expect(screen.getByRole('button',{name:'Hide password'})).toHaveAttribute('aria-pressed','true');
    fireEvent.click(screen.getByRole('button',{name:'Hide password'}));
    expect(password).toHaveAttribute('type','password');
    expect(screen.queryByText('Protected game')).not.toBeInTheDocument();
  });
  it('returns home and clears the password and visibility when reopened', () => {
    mount();
    fireEvent.change(screen.getByLabelText('Password'), {target:{value:'Fictional-password'}});
    fireEvent.click(screen.getByRole('button',{name:'Show password'}));
    fireEvent.click(screen.getByRole('button',{name:'Back to home'}));
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Play Game'}));
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type','password');
  });
});
