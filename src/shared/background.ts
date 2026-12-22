/** Gradients that can sit behind the mirrored device. `none` keeps the editor background. */
export const BACKGROUNDS = ['none', 'midnight', 'graphite', 'aurora', 'ocean', 'sunset'] as const;

export type Background = (typeof BACKGROUNDS)[number];

export const BACKGROUND_LABELS: Readonly<Record<Background, string>> = {
  none: 'None',
  midnight: 'Midnight',
  graphite: 'Graphite',
  aurora: 'Aurora',
  ocean: 'Ocean',
  sunset: 'Sunset',
};

export const DEFAULT_BACKGROUND: Background = 'none';

/** Unknown or missing values fall back to `none`. */
export const toBackground = (value: unknown): Background =>
  (BACKGROUNDS as readonly unknown[]).includes(value) ? (value as Background) : DEFAULT_BACKGROUND;
