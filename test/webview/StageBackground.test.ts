// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { StageBackground } from '../../src/webview/StageBackground';

describe('StageBackground', () => {
  it('adds a Background button before the timer and starts without a gradient', () => {
    document.body.innerHTML = '<nav class="toolbar"><span class="toolbar__timer"></span></nav><main class="stage"></main>';
    const toolbar = document.querySelector<HTMLElement>('.toolbar')!;
    const stage = document.querySelector<HTMLElement>('.stage')!;
    const onPick = vi.fn();
    const background = new StageBackground(toolbar, stage, onPick);
    expect(toolbar.firstElementChild?.firstElementChild).toBe(background.button);
    expect(toolbar.lastElementChild?.className).toBe('toolbar__timer');
    expect(background.button.getAttribute('aria-label')).toBe('Background');
    expect(background.button.classList.contains('codicon-symbol-color')).toBe(true);
    expect(stage.dataset['background']).toBe('none');
    background.button.click();
    expect(onPick).toHaveBeenCalledOnce();
    background.set('aurora');
    expect(stage.dataset['background']).toBe('aurora');
  });
});
