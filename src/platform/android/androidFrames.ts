import { GENERIC_FRAME } from '../../shared/deviceFrame';
import type { DeviceFrame } from '../../shared/protocol';

interface Body {
  readonly model: RegExp;
  readonly frame: DeviceFrame;
}

/**
 * Screen corner radius and bezel as a fraction of the screen width, approximated from each
 * phone's real proportions. Models come from adb (`SM_S928B` → `SM S928B`).
 */
const BODIES: readonly Body[] = [
  // Galaxy S22, S23 and S24 Ultra: flat sides and nearly square corners.
  { model: /^SM[- ]S9[012]8/, frame: { screenCornerRadius: 0.03, bezel: 0.017, chin: 0 } },
  // Galaxy S25 Ultra: still flat, rounder corners than the S24 Ultra.
  { model: /^SM[- ]S938/, frame: { screenCornerRadius: 0.065, bezel: 0.016, chin: 0 } },
  // Galaxy S23, S24, S25 and their Plus models.
  { model: /^SM[- ]S9[123][16]/, frame: { screenCornerRadius: 0.085, bezel: 0.022, chin: 0 } },
  // Galaxy Z Flip (main screen).
  { model: /^SM[- ]F7\d\d/, frame: { screenCornerRadius: 0.06, bezel: 0.03, chin: 0 } },
  // Galaxy A series: thicker bezels.
  { model: /^SM[- ]A\d{3}/, frame: { screenCornerRadius: 0.07, bezel: 0.035, chin: 0 } },
  // Pixel 8 and 9 families.
  { model: /^Pixel [89]/, frame: { screenCornerRadius: 0.095, bezel: 0.026, chin: 0 } },
  // Pixel 6 and 7 families.
  { model: /^Pixel [67]/, frame: { screenCornerRadius: 0.085, bezel: 0.03, chin: 0 } },
];

/** The frame for an Android model (the generic one when unknown), always with Android side keys. */
export const androidFrameForModel = (model: string | undefined): DeviceFrame => ({
  ...(BODIES.find((body) => model !== undefined && body.model.test(model))?.frame ?? GENERIC_FRAME),
  keys: 'android',
});
