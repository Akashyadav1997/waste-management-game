import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ShopGameScreen } from './ShopGameScreen';
import { useGameStore } from '../state/gameStore';
import { audioController } from '../game/audio';
import { defaultSettings } from '../state/storage';

vi.mock('../game/audio', () => ({ audioController: { say: vi.fn(), selection: vi.fn(), success: vi.fn(), retry: vi.fn(), complete: vi.fn(), unlock: vi.fn(), stopAll: vi.fn(), stopSpeech: vi.fn(), setAmbience: vi.fn(), stopAmbience: vi.fn(), configure: vi.fn() } }));
vi.mock('./ConfettiBurst', () => ({ ConfettiBurst: () => null }));
beforeEach(() => {
  vi.clearAllMocks();
  useGameStore.getState().resetProgress();
  useGameStore.getState().startRegisteredRun(crypto.randomUUID(), { profession: 'Shopkeeper', subcategory: 'Salon' });
  useGameStore.getState().dismissProgrammeVideo();
  useGameStore.setState({ chapterId: 'salon', screen: 'game', videoPending: false, status: 'playing', settings: { ...defaultSettings, language: 'en' } });
});
afterEach(cleanup);
it('narrates entry, selection and sorting feedback and cleans up on exit', async () => {
  const { unmount } = render(<ShopGameScreen />);
  await waitFor(() => expect(audioController.say).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining('Welcome to the salon'), language: 'en' }), expect.anything(), true));
  fireEvent.click(screen.getByRole('button', { name: 'Select Human hair clippings' }));
  expect(audioController.selection).toHaveBeenCalledOnce();
  expect(audioController.say).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'selection' }), expect.anything(), true);
  fireEvent.click(screen.getByRole('button', { name: 'Sort into Dry waste' }));
  expect(audioController.retry).toHaveBeenCalledOnce();
  expect(audioController.say).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'retry' }), expect.anything(), true);
  fireEvent.click(screen.getByRole('button', { name: 'Select Human hair clippings' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sort into Wet waste' }));
  expect(audioController.success).toHaveBeenCalledOnce();
  expect(audioController.say).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'correct' }), expect.anything(), true);
  unmount();
  expect(audioController.stopSpeech).toHaveBeenCalledWith(true);
  expect(audioController.stopAmbience).toHaveBeenCalled();
});
it('switches guidance and item names with the language and respects music settings', async () => {
  render(<ShopGameScreen />);
  fireEvent.click(screen.getByRole('button', { name: /Music off/ }));
  expect(useGameStore.getState().settings.ambience).toBe(true);
  expect(audioController.setAmbience).toHaveBeenLastCalledWith(expect.objectContaining({ ambience: true }), 'salon');
  await act(async () => useGameStore.getState().updateSettings({ language: 'hi' }));
  fireEvent.click(screen.getByRole('button', { name: 'चुनें कटे हुए बाल' }));
  expect(audioController.say).toHaveBeenLastCalledWith(expect.objectContaining({ language: 'hi', text: expect.stringContaining('कटे हुए बाल') }), expect.anything(), true);
  await act(async () => useGameStore.getState().updateSettings({ narration: false, effects: false, ambience: false }));
  fireEvent.click(screen.getByRole('button', { name: 'फिर से सुनें' }));
  expect(audioController.say).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ narration: false }), true);
  expect(audioController.setAmbience).toHaveBeenLastCalledWith(expect.objectContaining({ ambience: false }), 'salon');
});
