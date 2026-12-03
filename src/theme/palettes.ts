// The color palettes (T-087; Jason, 2026-12-03): A "Charcoal and Amber" (the default, free), B "Night and Blue
// Flame" and C "Smoke and Sage" (Pro), each in dark and in light: six sets. The values are the final shades of
// docs/proposals/2026-12-03-palettes.md (on `main`): A light's neutrals are the cool ones, B's griddle is
// violet, A's warning is orange. Every set has the same keys. `colors` and `statusColors` of a palette are its
// DARK set (as in alpha.4); `light` holds the light set; paletteSet(id, scheme) gives either.
// Roles added for light (in dark each equals an older token, so dark looks as before): accentText (accent as
// text, icon, selected and focus border), onError (the label on an error fill), nowLine, and the timeline's own roles laneSmoke, laneGriddle, laneOven, laneHold with the
// labels onLane and onLaneOven.
// The Pro chip has a pair of its own (T-132): proContainer and onProContainer, Gear's "pro" avatar. In every
// set they are the accent tint and the text color that sits on it (a calm chip, never the warning color).
// Pure data, no imports: Tailwind's config, the theme, the Colors picker and the Android side all read this file.

export type PaletteId = 'a' | 'b' | 'c';
/** The Mode setting. System follows the phone. */
export type ModeId = 'system' | 'light' | 'dark';
/** What is drawn: the mode once System is resolved. */
export type Scheme = 'light' | 'dark';

export const PALETTE_IDS: readonly PaletteId[] = ['a', 'b', 'c'];
export const DEFAULT_PALETTE: PaletteId = 'a';
export const MODE_IDS: readonly ModeId[] = ['system', 'light', 'dark'];
export const DEFAULT_MODE: ModeId = 'system';

/** A saved choice as a palette id. Anything that is not one of the three (nothing saved, an old or broken value) is A. */
export function parsePaletteId(raw: unknown): PaletteId {
  return raw === 'a' || raw === 'b' || raw === 'c' ? raw : DEFAULT_PALETTE;
}

/** A saved Mode. Anything that is not one of the three (nothing saved, an old or broken value) is System. */
export function parseModeId(raw: unknown): ModeId {
  return raw === 'system' || raw === 'light' || raw === 'dark' ? raw : DEFAULT_MODE;
}

/** The phone's own setting as a scheme. Anything that is not 'light' is dark (the app's look before light mode). */
export function parseScheme(raw: unknown): Scheme {
  return raw === 'light' ? 'light' : 'dark';
}

/** What a Mode draws: Light and Dark are themselves, System is the phone's setting. */
export function resolveScheme(mode: ModeId, phone: Scheme): Scheme {
  return mode === 'system' ? phone : mode;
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
  accentText: string;
  onError: string;
  onProContainer: string;
  nowLine: string;
}
export interface PaletteStatusColors {
  okContainer: string;
  warnContainer: string;
  proContainer: string;
  errorContainer: string;
  onErrorContainer: string;
  scrimMenu: string;
  laneSmoke2: string;
  laneHot: string;
  laneSmoke: string;
  laneGriddle: string;
  laneOven: string;
  laneHold: string;
  onLane: string;
  onLaneOven: string;
}
export interface PaletteSet {
  colors: PaletteColors;
  statusColors: PaletteStatusColors;
}
export interface Palette extends PaletteSet {
  /** The name the picker shows. */
  name: string;
  /** Pro only (B and C). A is free. */
  pro: boolean;
  /** The light set. `colors` and `statusColors` above are the dark set. */
  light: PaletteSet;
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
      accentText: '#f2b33d',
      onError: '#1a1300',
      onProContainer: '#fbd98a',
      nowLine: '#eef0f2',
    },
    statusColors: {
      okContainer: '#14291e',
      warnContainer: '#33200f',
      proContainer: '#4a3a17',
      errorContainer: '#3a1719',
      onErrorContainer: '#ffd9d9',
      scrimMenu: 'rgba(5, 6, 8, 0.7)',
      laneSmoke2: '#b9822a',
      laneHot: '#f2603f',
      laneSmoke: '#f2b33d',
      laneGriddle: '#8ec2f0',
      laneOven: '#59626c',
      laneHold: '#8d949c',
      onLane: '#1a1300',
      onLaneOven: '#eef0f2',
    },
    light: {
      colors: {
        bg: '#f4f5f7',
        bgDeep: '#e2e5ea',
        surface: '#ffffff',
        surface2: '#eceef1',
        surface3: '#e3e6ea',
        fieldOpen: '#fafbfc',
        nav: '#fafbfc',
        outline: '#b4b9c1',
        outline2: '#868c95',
        divider: '#d9dce1',
        text: '#16181b',
        text1: '#33373c',
        text2: '#5a6068',
        text3: '#60666d',
        accent: '#e9a21b',
        accentHi: '#6e4700',
        onAccent: '#1a1300',
        accentContainer: '#f6dfa6',
        onAccentContainer: '#5c3d00',
        emberSoft: '#fbebc7',
        result: '#fdf5e1',
        griddle: '#1f6baa',
        griddleContainer: '#dcebf8',
        ok: '#1e794c',
        warn: '#a84300',
        error: '#b3261e',
        scrim: 'rgba(14, 16, 18, 0.5)',
        accentText: '#8a5a00',
        onError: '#ffffff',
        onProContainer: '#5c3d00',
        nowLine: '#16181b',
      },
      statusColors: {
        okContainer: '#dff2e6',
        warnContainer: '#fde6d3',
        proContainer: '#f6dfa6',
        errorContainer: '#fbe0dd',
        onErrorContainer: '#7a1a14',
        scrimMenu: 'rgba(14, 16, 18, 0.6)',
        laneSmoke2: '#cf8a12',
        laneHot: '#ec6a45',
        laneSmoke: '#e9a21b',
        laneGriddle: '#5aa3e0',
        laneOven: '#6a707a',
        laneHold: '#60666d',
        onLane: '#1a1300',
        onLaneOven: '#ffffff',
      },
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
      accentText: '#45c8f0',
      onError: '#031822',
      onProContainer: '#a8e6fa',
      nowLine: '#e8eef6',
    },
    statusColors: {
      okContainer: '#122b1a',
      warnContainer: '#2e2412',
      proContainer: '#164152',
      errorContainer: '#3a1a18',
      onErrorContainer: '#ffd9d2',
      scrimMenu: 'rgba(3, 6, 10, 0.7)',
      laneSmoke2: '#2b8fb3',
      laneHot: '#f2603f',
      laneSmoke: '#45c8f0',
      laneGriddle: '#b9a3f5',
      laneOven: '#55647c',
      laneHold: '#8493a6',
      onLane: '#031822',
      onLaneOven: '#e8eef6',
    },
    light: {
      colors: {
        bg: '#f3f6fa',
        bgDeep: '#e2e8f0',
        surface: '#ffffff',
        surface2: '#edf1f6',
        surface3: '#e4e9f0',
        fieldOpen: '#f9fbfd',
        nav: '#f9fbfd',
        outline: '#b3bfcd',
        outline2: '#7f8c9c',
        divider: '#d3dce7',
        text: '#0e1722',
        text1: '#2b3644',
        text2: '#4f5d6e',
        text3: '#5b6878',
        accent: '#0272b0',
        accentHi: '#01507c',
        onAccent: '#ffffff',
        accentContainer: '#c3e3f6',
        onAccentContainer: '#01446a',
        emberSoft: '#dceffa',
        result: '#ecf6fc',
        griddle: '#6548c7',
        griddleContainer: '#e9e4fa',
        ok: '#1b7938',
        warn: '#8a5a00',
        error: '#b3261e',
        scrim: 'rgba(10, 14, 20, 0.5)',
        accentText: '#026da6',
        onError: '#ffffff',
        onProContainer: '#01446a',
        nowLine: '#0e1722',
      },
      statusColors: {
        okContainer: '#ddf2e2',
        warnContainer: '#fbebc7',
        proContainer: '#c3e3f6',
        errorContainer: '#fbe0dd',
        onErrorContainer: '#7a1a14',
        scrimMenu: 'rgba(10, 14, 20, 0.6)',
        laneSmoke2: '#01517d',
        laneHot: '#c23a1e',
        laneSmoke: '#0272b0',
        laneGriddle: '#6548c7',
        laneOven: '#5f6c7c',
        laneHold: '#5b6878',
        onLane: '#ffffff',
        onLaneOven: '#ffffff',
      },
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
      accentText: '#7ddba3',
      onError: '#06200f',
      onProContainer: '#bdf0d2',
      nowLine: '#ecf1ee',
    },
    statusColors: {
      okContainer: '#1d2a23',
      warnContainer: '#2e2412',
      proContainer: '#214532',
      errorContainer: '#3a1a18',
      onErrorContainer: '#ffd9d2',
      scrimMenu: 'rgba(6, 9, 7, 0.7)',
      laneSmoke2: '#4f9d76',
      laneHot: '#f2603f',
      laneSmoke: '#7ddba3',
      laneGriddle: '#8ec2f0',
      laneOven: '#586860',
      laneHold: '#88978f',
      onLane: '#06200f',
      onLaneOven: '#ecf1ee',
    },
    light: {
      colors: {
        bg: '#f4f6f3',
        bgDeep: '#e3e8e3',
        surface: '#ffffff',
        surface2: '#eef1ed',
        surface3: '#e5e9e4',
        fieldOpen: '#fafbf9',
        nav: '#fafbf9',
        outline: '#b4bfb7',
        outline2: '#808d85',
        divider: '#d2dad4',
        text: '#121815',
        text1: '#2e3832',
        text2: '#55625b',
        text3: '#5f6b64',
        accent: '#1f7a55',
        accentHi: '#145a3d',
        onAccent: '#ffffff',
        accentContainer: '#bfe3d0',
        onAccentContainer: '#0f4a32',
        emberSoft: '#d8eee2',
        result: '#ebf6f0',
        griddle: '#1f6baa',
        griddleContainer: '#dcebf8',
        ok: '#1f7452',
        warn: '#8a5a00',
        error: '#b3261e',
        scrim: 'rgba(15, 19, 17, 0.5)',
        accentText: '#1f7452',
        onError: '#ffffff',
        onProContainer: '#0f4a32',
        nowLine: '#121815',
      },
      statusColors: {
        okContainer: '#e5e9e4',
        warnContainer: '#fbebc7',
        proContainer: '#bfe3d0',
        errorContainer: '#fbe0dd',
        onErrorContainer: '#7a1a14',
        scrimMenu: 'rgba(15, 19, 17, 0.6)',
        laneSmoke2: '#165a3e',
        laneHot: '#c23a1e',
        laneSmoke: '#1f7a55',
        laneGriddle: '#1f6baa',
        laneOven: '#606d65',
        laneHold: '#5f6b64',
        onLane: '#ffffff',
        onLaneOven: '#ffffff',
      },
    },
  },
};

/** One of the six sets. */
export function paletteSet(id: PaletteId, scheme: Scheme): PaletteSet {
  const p = PALETTES[id];
  return scheme === 'light' ? p.light : { colors: p.colors, statusColors: p.statusColors };
}
