// Design tokens: the one place colors, type and radii are read from (TECH-DESIGN section 8). The colors are
// the CHOSEN set's (T-087): one of the six in palettes.ts (palette A, B or C, in dark or in light), A dark
// (Charcoal and Amber) unless applyPalette says otherwise. boot.ts applies the saved palette and Mode once, at
// startup, before any other app module is evaluated, because the kit reads colors at import time (constants,
// StyleSheets); a new choice applies on the next start. tokens.test.ts holds a frozen copy of A dark and
// contrast.test.ts checks every text and background pair of all six. Type, line heights and radii still come
// from the mockup artboards via the 0.2.0 kit, legacy/src/ui/ui.css, and tokens.test.ts checks they still match
// it. tailwind.config.js builds the NativeWind theme from this file and paletteVars.ts, and the React
// Navigation theme (src/theme/navTheme.ts) reads it too. Pure, no imports but the palette data: Tailwind's and
// Expo's configs load this file in Node at build time (there the colors are A dark's: the window background
// and the splash).
import {
  DEFAULT_PALETTE,
  paletteSet,
  type PaletteColors,
  type PaletteId,
  type PaletteStatusColors,
  type Scheme,
} from './palettes.ts';

/** What the app drew before light mode, and what anything that names no scheme gets. */
const DEFAULT_SCHEME: Scheme = 'dark';

let current: PaletteId = DEFAULT_PALETTE;
let scheme: Scheme = DEFAULT_SCHEME;

/**
 * Colors of the chosen set, named as in the 0.2.0 kit's ui.css (`--text-1` is `text1`). One object for the
 * life of the app: applyPalette changes its values in place, so every importer reads the chosen set whatever
 * the bundler does with a reassigned export.
 */
export const colors: PaletteColors = { ...paletteSet(DEFAULT_PALETTE, DEFAULT_SCHEME).colors };

export type ColorName = keyof PaletteColors;

/**
 * Container colors the 0.2.0 kit's ui.css wrote as literals on the components that use them (status chips,
 * avatars, banners), not as `:root` variables. Kept apart from `colors`, as there. The chosen set's too.
 */
export const statusColors: PaletteStatusColors = { ...paletteSet(DEFAULT_PALETTE, DEFAULT_SCHEME).statusColors };

/**
 * Makes `colors` and `statusColors` palette `id` in `scheme` (dark when not given). Called once at startup
 * (boot.ts), before anything has read a color; a module that already copied a value out (a StyleSheet, a
 * constant) keeps the old one.
 */
export function applyPalette(id: PaletteId, to: Scheme = DEFAULT_SCHEME): void {
  const next = paletteSet(id, to);
  Object.assign(colors, next.colors);
  Object.assign(statusColors, next.statusColors);
  current = id;
  scheme = to;
}

/** The palette `colors` and `statusColors` hold now. */
export function currentPalette(): PaletteId {
  return current;
}

/** Whether they hold its light or its dark set: what is drawn, System already resolved. */
export function currentScheme(): Scheme {
  return scheme;
}

/** Font family registered natively by the expo-font config plugin (app.config.ts) with these weights. */
export const fontFamily = 'Roboto';
export const fontWeights = { regular: '400', medium: '500', bold: '700' } as const;

/** ui.css sets `line-height: 1.25` on body; a few styles override it. */
export const lineHeightRatio = 1.25;
/** ui.css `.lh` (secondary lines under a title, notes, info boxes): wrapped text gets more air. */
export const relaxedLineHeightRatio = 1.4;
/** ui.css `.chip-hint`: the small second line in a chip. Not a `.t-*` style, so not in `type`. */
export const chipHintSize = 11;

/**
 * Type scale in dp (ui.css `.t-*`; the Android font scale applies on top, never capped).
 * `lh` is the line-height ratio where ui.css overrides the 1.25 default.
 */
export const type = {
  countdown: { size: 40, weight: fontWeights.medium, lh: 1.1 },
  display: { size: 28, weight: fontWeights.medium },
  nextTitle: { size: 28, weight: fontWeights.medium, lh: 1.15 },
  when: { size: 24, weight: fontWeights.medium },
  title: { size: 22, weight: fontWeights.medium },
  headline: { size: 22, weight: fontWeights.medium },
  value: { size: 22, weight: fontWeights.medium },
  sheetTitle: { size: 20, weight: fontWeights.medium },
  result: { size: 20, weight: fontWeights.medium },
  select: { size: 18, weight: fontWeights.medium },
  tile: { size: 17, weight: fontWeights.medium },
  section: { size: 16, weight: fontWeights.medium },
  bodyL: { size: 16, weight: fontWeights.regular },
  bodyM: { size: 15, weight: fontWeights.regular },
  body: { size: 14, weight: fontWeights.regular },
  label: { size: 13, weight: fontWeights.regular },
  overline: { size: 13, weight: fontWeights.medium },
  caption: { size: 12, weight: fontWeights.regular },
} as const;

export type TypeName = keyof typeof type;

/** Corner radii in dp (ui.css, by component). */
export const radii = {
  statusDot: 4,
  small: 12, // when button, action row
  inset: 14, // inset card, info box, small chips
  control: 16, // tile, select, stepper, banner, menu, nav pill
  card: 20, // card, chip, group card
  pill: 24, // outline / tonal / text buttons, icon button, segmented
  search: 26,
  primary: 28, // primary button, sheet top corners
} as const;
