import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('resumes effects during unlock and reports a rejected resume', async () => {
  vi.resetModules();
  const resume = vi.fn(() => Promise.reject(new Error('blocked')));
  vi.stubGlobal('AudioContext', class { state = 'suspended'; resume = resume; });
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { audioController } = await import('./audio');
  audioController.unlock();
  expect(resume).toHaveBeenCalledOnce();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('effects resume failed'), expect.any(Error));
});

it('verifies that a resumed context actually reaches running', async () => {
  vi.resetModules();
  vi.stubGlobal('AudioContext', class {
    state = 'suspended';
    resume() { this.state = 'running'; return Promise.resolve(); }
  });
  const info = vi.spyOn(console, 'info').mockImplementation(() => {});
  const { audioController } = await import('./audio');
  audioController.unlock();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(info).toHaveBeenCalledWith('[game audio] effects context running', { state: 'running' });
});

it('stops scheduled shop music on mute and on scene exit', async () => {
  vi.resetModules();
  vi.useFakeTimers();
  const parameter = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() });
  const notes: { stop: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }[] = [];
  vi.stubGlobal('AudioContext', class {
    state = 'running'; currentTime = 0; destination = {};
    createGain() { return { gain: parameter(), connect: vi.fn(), disconnect: vi.fn() }; }
    createOscillator() {
      const note = { frequency: parameter(), type: 'sine', connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null };
      notes.push(note); return note;
    }
  });
  const { audioController } = await import('./audio');
  const { defaultSettings } = await import('../state/storage');
  try {
    audioController.setAmbience({ ...defaultSettings, ambience: true }, 'salon');
    const firstCount = notes.length;
    vi.advanceTimersByTime(1600);
    expect(notes.length).toBeGreaterThan(firstCount);
    audioController.setAmbience({ ...defaultSettings, ambience: false }, 'salon');
    const mutedCount = notes.length;
    vi.advanceTimersByTime(10000);
    expect(notes.length).toBe(mutedCount);
    expect(notes.every(note => note.stop.mock.calls.length && note.disconnect.mock.calls.length)).toBe(true);
    audioController.setAmbience({ ...defaultSettings, ambience: true }, 'confectionery');
    expect(notes.length).toBeGreaterThan(mutedCount);
    audioController.stopAll();
    const stoppedCount = notes.length;
    vi.advanceTimersByTime(10000);
    expect(notes.length).toBe(stoppedCount);
  } finally { audioController.stopAll(); vi.useRealTimers(); }
});
