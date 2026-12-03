// Design tokens: the one place colors, type and radii are defined (TECH-DESIGN section 8). The colors are
// palette A dark (Charcoal and Amber) from docs/proposals/2026-12-03-palettes.md (on main; T-087), no longer the
// 0.2.0 kit's colors; tokens.test.ts holds a frozen copy of them and contrast.test.ts checks every text and
// background pair. Type, line heights and radii still come from the mockup artboards via the 0.2.0 kit,
// legacy/src/ui/ui.css, and tokens.test.ts checks they still match it. tailwind.config.js builds the NativeWind
// theme from this file, and the React Navigation theme (src/theme/navTheme.ts) reads it too. Dark only. No
// imports: Tailwind loads this file at build time.

/** Colors, named as in the 0.2.0 kit's ui.css (`--text-1` is `text1`). */
export const colors = {
  bg: '#0e1012',
  bgDeep: '#08090b',
  surface: '#181b1f',
  surface2: '#21252a',
  surface3: '#272c32',
  fieldOpen: '#121519',
  nav: '#14171a',
  outline: '#3d444c',
  outline2: '#59626c',
  divider: '#2b3036',
  text: '#eef0f2',
  text1: '#d4d8dd',
  text2: '#a9b0b8',
  text3: '#8d949c',
  accent: '#f2b33d',
  accentHi: '#f7c96b',
  onAccent: '#1a1300',
  accentContainer: '#4a3a17',
  onAccentContainer: '#fbd98a',
  emberSoft: '#3a2e14',
  result: '#261f10',
  griddle: '#8ec2f0',
  griddleContainer: '#172a3a',
  ok: '#6fcf97',
  warn: '#ff9552',
  error: '#ff8585',
  scrim: 'rgba(5, 6, 8, 0.6)',
} as const;

export type ColorName = keyof typeof colors;

/**
 * Container colors the 0.2.0 kit's ui.css wrote as literals on the components that use them (status chips,
 * avatars, banners), not as `:root` variables. Kept apart from `colors`, as there.
 */
export const statusColors = {
  okContainer: '#14291e', // .avatar-ok, .status-ok
  warnContainer: '#33200f', // .avatar-warn, .status-warn, .banner-warn
  goldContainer: '#3a3216', // .avatar-gold
  errorContainer: '#3a1719', // .status-error, .banner-error
  onErrorContainer: '#ffd9d9', // .banner-error text
  scrimMenu: 'rgba(5, 6, 8, 0.7)', // .scrim-menu: darker than the sheet scrim, the field shows over it
  laneSmoke2: '#b9822a', // .seg-smoke2: a food's second smoker phase on the lane chart (wrapped)
  laneHot: '#f2603f', // .seg-hot: a smoker phase well above the set temp (wings at 400F)
} as const;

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
