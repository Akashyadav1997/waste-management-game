import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NarrationStatus } from './NarrationStatus';
import { narrationPlayer } from '../game/narration';
import { useGameStore } from '../state/gameStore';
import { defaultSettings } from '../state/storage';

afterEach(() => { cleanup(); vi.restoreAllMocks(); useGameStore.setState({ settings: defaultSettings }); });
it('makes muted narration visible even when sound effects are on', () => {
  useGameStore.setState({ settings: { ...defaultSettings, language: 'en', narration: false, effects: true } });
  render(<NarrationStatus mutedOnly />);
  expect(screen.getByText('Narration is off.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Enable narration' }));
  expect(useGameStore.getState().settings).toMatchObject({ narration: true, effects: true });
});
it('restores zero narration volume and replays the current line directly on enable', () => {
  const line = { text: 'Test line.', language: 'en' as const, priority: 'instruction' as const };
  const snapshot = { line, status: 'silent' as const };
  vi.spyOn(narrationPlayer, 'getSnapshot').mockReturnValue(snapshot);
  const play = vi.spyOn(narrationPlayer, 'play').mockImplementation(() => {});
  useGameStore.setState({ settings: { ...defaultSettings, language: 'en', narrationVolume: 0 } });
  render(<NarrationStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Enable narration' }));
  expect(useGameStore.getState().settings.narrationVolume).toBe(0.9);
  expect(play).toHaveBeenCalledWith(line, expect.objectContaining({ narrationVolume: 0.9 }), true);
});
it('exposes the original Google Hindi error in the browser that failed', () => {
  const snapshot = { status: 'unavailable' as const, failure: { reason: 'speech-error' as const, voice: 'Google हिन्दी', error: 'network' } };
  vi.spyOn(narrationPlayer, 'getSnapshot').mockReturnValue(snapshot);
  useGameStore.setState({ settings: defaultSettings });
  render(<NarrationStatus />);
  expect(screen.getByText(/Google हिन्दी/)).toBeInTheDocument();
  expect(screen.getByText('speech-error / network')).toBeInTheDocument();
});
