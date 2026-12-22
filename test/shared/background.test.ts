import { describe, expect, it } from 'vitest';
import { BACKGROUND_LABELS, BACKGROUNDS, DEFAULT_BACKGROUND, toBackground } from '../../src/shared/background';

describe('background', () => {
  it('keeps known gradients and falls back to none for anything else', () => {
    expect(toBackground('slate')).toBe('slate');
    expect(toBackground('neon')).toBe('none');
    expect(toBackground(undefined)).toBe('none');
    expect(toBackground(3)).toBe('none');
    expect(DEFAULT_BACKGROUND).toBe('none');
  });

  it('labels every gradient', () => {
    expect(BACKGROUNDS.map((background) => BACKGROUND_LABELS[background])).toEqual(['None', 'Carbon', 'Graphite', 'Slate', 'Moss', 'Clay', 'Paper']);
  });
});
