import { describe, expect, it } from 'vitest';
import { androidFrameForModel } from '../../../src/platform/android/androidFrames';
import { GENERIC_FRAME } from '../../../src/shared/deviceFrame';

const radius = (model: string | undefined) => androidFrameForModel(model).screenCornerRadius;

describe('androidFrameForModel', () => {
  it('gives the Galaxy S Ultras their nearly square corners', () => {
    expect(radius('SM S928B')).toBe(0.03);
    expect(radius('SM S918B')).toBe(0.03);
    expect(radius('SM-S908E')).toBe(0.03);
    expect(radius('SM S938B')).toBe(0.065);
  });

  it('recognizes the other Galaxy, Z Flip and Pixel families', () => {
    expect(radius('SM S921B')).toBe(0.085);
    expect(radius('SM S936B')).toBe(0.085);
    expect(radius('SM F741B')).toBe(0.06);
    expect(radius('SM A556E')).toBe(0.07);
    expect(radius('Pixel 9 Pro XL')).toBe(0.095);
    expect(radius('Pixel 7a')).toBe(0.085);
  });

  it('falls back to the generic frame for unknown or missing models, always with Android keys', () => {
    const generic = { ...GENERIC_FRAME, keys: 'android' };
    expect(androidFrameForModel('Moto g84')).toEqual(generic);
    expect(androidFrameForModel('Pixel 5')).toEqual(generic);
    expect(androidFrameForModel(undefined)).toEqual(generic);
    expect(androidFrameForModel('SM S928B').keys).toBe('android');
  });
});
