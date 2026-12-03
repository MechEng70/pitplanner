// The color palettes (T-087; Jason, 2026-12-03): A "Charcoal and Amber" (the default, free), B "Night and Blue
// Flame" and C "Smoke and Sage" (Pro). Dark sets only for now; light comes later in 0.4.0. The values are the
// final shades of docs/proposals/2026-12-03-palettes.md (on `main`): B's griddle is violet, A's warning is orange.
// Every set has the same keys, the 27 `colors` and the 8 `statusColors` of tokens.ts. Pure data, no imports:
// Tailwind's config, the theme and the Colors picker all read this file. tokens.ts exports the chosen set.

export type PaletteId = 'a' | 'b' | 'c';

export const PALETTE_IDS: readonly PaletteId[] = ['a', 'b', 'c'];
export const DEFAULT_PALETTE: PaletteId = 'a';

/** A saved choice as a palette id. Anything that is not one of the three (nothing saved, an old or broken value) is A. */
export function parsePaletteId(raw: unknown): PaletteId {
  return raw === 'a' || raw === 'b' || raw === 'c' ? raw : DEFAULT_PALETTE;
}

export interface PaletteColors {
  bg: string;
  bgDeep: string;
  surface: string;
  surface2: string;
  surface3: string;
  fieldOpen: string;
  nav: string;
  outline: string;
  outline2: string;
  divider: string;
  text: string;
  text1: string;
  text2: string;
  text3: string;
  accent: string;
  accentHi: string;
  onAccent: string;
  accentContainer: string;
  onAccentContainer: string;
  emberSoft: string;
  result: string;
  griddle: string;
  griddleContainer: string;
  ok: string;
  warn: string;
  error: string;
  scrim: string;
}
export interface PaletteStatusColors {
  okContainer: string;
  warnContainer: string;
  goldContainer: string;
  errorContainer: string;
  onErrorContainer: string;
  scrimMenu: string;
  laneSmoke2: string;
  laneHot: string;
}
export interface Palette {
  /** The name the picker shows. */
  name: string;
  /** Pro only (B and C). A is free. */
  pro: boolean;
  colors: PaletteColors;
  statusColors: PaletteStatusColors;
}

export const PALETTES: Record<PaletteId, Palette> = {
  a: {
    name: 'Charcoal and Amber',
    pro: false,
    colors: {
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
    },
    statusColors: {
      okContainer: '#14291e',
      warnContainer: '#33200f',
      goldContainer: '#3a3216',
      errorContainer: '#3a1719',
      onErrorContainer: '#ffd9d9',
      scrimMenu: 'rgba(5, 6, 8, 0.7)',
      laneSmoke2: '#b9822a',
      laneHot: '#f2603f',
    },
  },
  b: {
    name: 'Night and Blue Flame',
    pro: true,
    colors: {
      bg: '#0a0e14',
      bgDeep: '#05080c',
      surface: '#131a24',
      surface2: '#1a2330',
      surface3: '#202b3a',
      fieldOpen: '#0e141c',
      nav: '#0f151e',
      outline: '#3a475c',
      outline2: '#55647c',
      divider: '#263042',
      text: '#e8eef6',
      text1: '#cdd6e2',
      text2: '#9daabb',
      text3: '#8493a6',
      accent: '#45c8f0',
      accentHi: '#7dd9f5',
      onAccent: '#031822',
      accentContainer: '#164152',
      onAccentContainer: '#a8e6fa',
      emberSoft: '#10303d',
      result: '#0c222c',
      griddle: '#b9a3f5',
      griddleContainer: '#251f3f',
      ok: '#7bdc8f',
      warn: '#ffcf70',
      error: '#ff9a8c',
      scrim: 'rgba(3, 6, 10, 0.6)',
    },
    statusColors: {
      okContainer: '#122b1a',
      warnContainer: '#2e2412',
      goldContainer: '#3a3018',
      errorContainer: '#3a1a18',
      onErrorContainer: '#ffd9d2',
      scrimMenu: 'rgba(3, 6, 10, 0.7)',
      laneSmoke2: '#2b8fb3',
      laneHot: '#f2603f',
    },
  },
  c: {
    name: 'Smoke and Sage',
    pro: true,
    colors: {
      bg: '#0f1311',
      bgDeep: '#080b09',
      surface: '#171e1a',
      surface2: '#1e2722',
      surface3: '#242e28',
      fieldOpen: '#121815',
      nav: '#131916',
      outline: '#3f4c45',
      outline2: '#586860',
      divider: '#2c3631',
      text: '#ecf1ee',
      text1: '#d1d9d4',
      text2: '#a3b0a9',
      text3: '#88978f',
      accent: '#7ddba3',
      accentHi: '#a5e8c0',
      onAccent: '#06200f',
      accentContainer: '#214532',
      onAccentContainer: '#bdf0d2',
      emberSoft: '#183326',
      result: '#13271d',
      griddle: '#8ec2f0',
      griddleContainer: '#1a2b3a',
      ok: '#7ddba3',
      warn: '#ffcf70',
      error: '#ff9a8c',
      scrim: 'rgba(6, 9, 7, 0.6)',
    },
    statusColors: {
      okContainer: '#1d2a23',
      warnContainer: '#2e2412',
      goldContainer: '#3a3018',
      errorContainer: '#3a1a18',
      onErrorContainer: '#ffd9d2',
      scrimMenu: 'rgba(6, 9, 7, 0.7)',
      laneSmoke2: '#4f9d76',
      laneHot: '#f2603f',
    },
  },
};
