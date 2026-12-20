import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ProgrammeRegistration } from './ProgrammeRegistration';
const mocks = vi.hoisted(() => ({ save: vi.fn(), services: vi.fn() }));
vi.mock('../registration/firebase', () => ({ registrationServices: mocks.services }));
vi.mock('../registration/save', () => ({ saveRegistration: mocks.save }));
beforeEach(() => { mocks.save.mockReset(); mocks.services.mockReset().mockResolvedValue({ db: {}, uid: 'fictional-school-device' }); });
function fill(name = 'Fictional Student') {
  for (const [label, value] of [['Participant name',name],['Age','12'],['Parent or school contact mobile number','9000000000'],['Number of household members','4'],['School name (manual entry)','Fictional School']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.change(screen.getByLabelText('School type'), { target: { value: 'MCD' } });
}
it('locks duplicate submissions, retains failed data and ID, then creates a new participant ID', async () => {
  let reject!: (reason: Error) => void;
  mocks.save.mockImplementationOnce(() => new Promise((_, r) => { reject = r; })).mockResolvedValue(undefined);
  render(<ProgrammeRegistration />);
  fill();
  const button = screen.getByRole('button', { name: 'Submit registration' });
  fireEvent.click(button); fireEvent.click(button);
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
  expect(screen.queryByText('Registration saved')).toBeNull();
  await act(async () => reject(new Error('offline')));
  expect(screen.getByLabelText('Participant name')).toHaveValue('Fictional Student');
  fireEvent.click(screen.getByRole('button', { name: 'Retry registration' }));
  await screen.findByText('Registration saved');
  expect(mocks.save.mock.calls[0][2]).toBe(mocks.save.mock.calls[1][2]);
  fireEvent.click(screen.getByRole('button', { name: 'Register another participant' })); fill('Fictional Second Student');
  fireEvent.click(screen.getByRole('button', { name: 'Submit registration' }));
  await screen.findByText('Registration saved');
  expect(mocks.save.mock.calls[2][2]).not.toBe(mocks.save.mock.calls[0][2]);
});
it('retries an explicitly linked run without collecting participant fields', async () => {
  mocks.save.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const onSaved = vi.fn();
  render(<ProgrammeRegistration registrationId="explicit-participant" runId="stable-run" linked onSaved={onSaved} />);
  expect(screen.queryByLabelText('Participant name')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Save to this registration' }));
  await screen.findByRole('alert');
  expect(onSaved).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry registration' }));
  await screen.findByText('Achievement saved to your registration');
  expect(mocks.save.mock.calls.map(call => call.slice(2))).toEqual([
    ['explicit-participant', undefined, 'stable-run', 1], ['explicit-participant', undefined, 'stable-run', 1],
  ]);
  expect(onSaved).toHaveBeenCalledWith('explicit-participant');
});
it('explains missing Firebase Auth setup without losing the form or attempting a database write', async () => {
  mocks.services.mockRejectedValueOnce({ code: 'auth/configuration-not-found' });
  mocks.save.mockResolvedValue(undefined);
  render(<ProgrammeRegistration />);
  fill();
  fireEvent.click(screen.getByRole('button', { name: 'Submit registration' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('auth/configuration-not-found');
  expect(screen.getByRole('alert')).toHaveTextContent('enable Email/Password sign-in');
  expect(mocks.save).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Participant name')).toHaveValue('Fictional Student');
  mocks.services.mockResolvedValue({ db: {}, uid: 'fictional-school-device' });
  fireEvent.click(screen.getByRole('button', { name: 'Retry registration' }));
  await screen.findByText('Registration saved');
});

it('advances automatically only after the registration save succeeds, using the form’s shop choice', async () => {
  const onPlay = vi.fn();
  mocks.save.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  render(<ProgrammeRegistration onPlay={onPlay} />);
  fireEvent.click(screen.getByRole('button', { name: /^Profession or type of shop/ }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Shopkeeper' }));
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Confectionery shop' }));
  expect(screen.queryByLabelText('Type of shop')).toBeNull();
  for (const [label, value] of [['Participant name', 'Fictional Shopkeeper'], ['Age', '30'], ['Mobile number', '9000000000'], ['Number of household members', '3'], ['Address', '1 Fictional Street'], ['Area', 'Test Area'], ['PIN code', '110001']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit registration' }));
  await screen.findByRole('alert');
  expect(onPlay).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry registration' }));
  await waitFor(() => expect(onPlay).toHaveBeenCalledOnce());
  expect(onPlay).toHaveBeenCalledWith(mocks.save.mock.calls[0][2], { profession: 'Shopkeeper', subcategory: 'Confectionery shop' });
});

it('clears the shop subtype and school details when the combined choice changes to a household', async () => {
  mocks.save.mockResolvedValue(undefined);
  const onPlay = vi.fn();
  render(<ProgrammeRegistration onPlay={onPlay} />);
  fill();
  const choice = screen.getByRole('button', { name: /^Profession or type of shop/ });
  fireEvent.click(choice);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Shopkeeper' }));
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Salon' }));
  expect(screen.queryByLabelText('School name (manual entry)')).toBeNull();
  expect(screen.queryByLabelText('Type of shop')).toBeNull();
  fireEvent.click(choice);
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Household' }));
  for (const [label, value] of [['Address', '1 Fictional Street'], ['Area', 'Test Area'], ['PIN code', '110001']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit registration' }));
  await waitFor(() => expect(onPlay).toHaveBeenCalledOnce());
  expect(onPlay).toHaveBeenCalledWith(expect.any(String), { profession: 'Household', subcategory: '' });
  expect(mocks.save.mock.calls[0][3]).toMatchObject({ school: '', schoolType: '', profession: 'Household', subcategory: '' });
});
