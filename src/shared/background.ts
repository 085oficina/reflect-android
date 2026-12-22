/** Solid surfaces that can sit behind the mirrored device. `none` keeps the editor background. */
export const BACKGROUNDS = ['none', 'carbon', 'graphite', 'slate', 'moss', 'clay', 'paper'] as const;

export type Background = (typeof BACKGROUNDS)[number];

export const BACKGROUND_LABELS: Readonly<Record<Background, string>> = {
  none: 'None',
  carbon: 'Carbon',
  graphite: 'Graphite',
  slate: 'Slate',
  moss: 'Moss',
  clay: 'Clay',
  paper: 'Paper',
};

export const DEFAULT_BACKGROUND: Background = 'none';

/** Unknown or missing values fall back to `none`. */
export const toBackground = (value: unknown): Background =>
  (BACKGROUNDS as readonly unknown[]).includes(value) ? (value as Background) : DEFAULT_BACKGROUND;
