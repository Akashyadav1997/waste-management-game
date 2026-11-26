import { StrictMode, useEffect } from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { afterEffectSettles } from './afterEffectSettles';

describe('chapter narration effect scheduling', () => {
  function Modal({ line, speak }: { line: string; speak: (line: string) => void }) {
    useEffect(() => afterEffectSettles(() => speak(line)), [line, speak]);
    return null;
  }

  it('submits only one native speech request during StrictMode mount replay', async () => {
    const speak = vi.fn();
    render(<StrictMode><Modal line="Hindi intro" speak={speak} /></StrictMode>);
    await act(async () => {});
    expect(speak.mock.calls).toEqual([['Hindi intro']]);
  });

  it('discards a pending step on language change or chapter exit', async () => {
    const speak = vi.fn();
    const view = render(<Modal line="English intro" speak={speak} />);
    view.rerender(<Modal line="Hindi intro" speak={speak} />);
    await act(async () => {});
    expect(speak.mock.calls).toEqual([['Hindi intro']]);
    view.rerender(<Modal line="Next step" speak={speak} />);
    view.unmount();
    await act(async () => {});
    expect(speak.mock.calls).toEqual([['Hindi intro']]);
  });
});
