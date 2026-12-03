// Colors: palette A dark (docs/proposals/2026-12-03-palettes.md, T-087), frozen below so a changed, added or
// missing token fails. A dark is the default; applyPalette points the tokens at any of the six sets (A, B, C
// in dark and in light: the saved choice, applied once at startup by boot.ts), and every Tailwind color class
// is a CSS variable of the chosen set. Type, line heights and radii must still equal the 0.2.0 kit's values
// (legacy/src/ui/ui.css). When legacy/ is deleted (T-039), move those expectations to a frozen copy first.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import tailwindConfig from '../../tailwind.config.js';
import { withAlpha } from './color';
import { PALETTE_IDS, PALETTES, paletteSet, parsePaletteId, type PaletteId, type Scheme } from './palettes';
import { cssVar, paletteVars, type TokenName } from './paletteVars';
import {
  applyPalette,
  chipHintSize,
  colors,
  currentPalette,
  currentScheme,
  lineHeightRatio,
  radii,
  relaxedLineHeightRatio,
  statusColors,
  type,
} from './tokens';

const ROOT = join(__dirname, '../..');
/** Every token name: the 31 of `colors` and the 14 of `statusColors`. */
const TOKENS = [...Object.keys(PALETTES.a.colors), ...Object.keys(PALETTES.a.statusColors)] as TokenName[];
/** The six sets: A, B and C, each in dark and in light. */
const SETS: [PaletteId, Scheme][] = PALETTE_IDS.flatMap(id => [
  [id, 'dark'],
  [id, 'light'],
]);

// Other tests in this file read the tokens as palette A dark.
afterEach(() => applyPalette('a', 'dark'));

const css = readFileSync(join(__dirname, '../../legacy/src/ui/ui.css'), 'utf8');
/** The declarations of the first rule whose selector is exactly `selector`. */
function rule(selector: string): Record<string, string> {
  const m = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css);
  if (!m) throw new Error(`no rule ${selector} in ui.css`);
  return Object.fromEntries(
    m[2]
      .split(';')
      .map(d => d.split(':').map(x => x.trim()))
      .filter(([k, v]) => k && v && !k.startsWith('/*')),
  );
}

/** Palette A dark, `colors` (Jason, 2026-12-03): the frozen copy the tokens must equal. */
const A_DARK_COLORS = {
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
  onGoldContainer: '#f2b33d',
  nowLine: '#eef0f2',
};

/** Palette A dark, `statusColors`. */
const A_DARK_STATUS = {
  okContainer: '#14291e',
  warnContainer: '#33200f',
  goldContainer: '#3a3216',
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
};

test('every color token is palette A dark, with the same names and nothing extra', () => {
  expect(currentPalette()).toBe('a');
  expect(currentScheme()).toBe('dark');
  expect(Object.keys(colors).sort()).toEqual(Object.keys(A_DARK_COLORS).sort());
  expect(colors).toEqual(A_DARK_COLORS);
});

test.each(SETS)('applyPalette(%s, %s) makes every token that set, and A dark brings A dark back', (id, scheme) => {
  // Modules that imported `colors` before the change hold these same two objects, so they follow it.
  const [sameColors, sameStatus] = [colors, statusColors];
  // The set as palettes.ts writes it: a palette's own `colors` are its dark set, `light` holds the light one.
  const written = scheme === 'light' ? PALETTES[id].light : PALETTES[id];
  applyPalette(id, scheme);
  expect(currentPalette()).toBe(id);
  expect(currentScheme()).toBe(scheme);
  expect(colors).toEqual(written.colors);
  expect(statusColors).toEqual(written.statusColors);
  expect(colors).toEqual(paletteSet(id, scheme).colors);
  expect(colors).toBe(sameColors);
  expect(statusColors).toBe(sameStatus);
  if (id !== 'a' || scheme !== 'dark') {
    expect(colors).not.toEqual(A_DARK_COLORS);
    expect(statusColors).not.toEqual(A_DARK_STATUS);
  }
  applyPalette('a', 'dark');
  expect(currentPalette()).toBe('a');
  expect(currentScheme()).toBe('dark');
  expect(colors).toEqual(A_DARK_COLORS);
  expect(statusColors).toEqual(A_DARK_STATUS);
});

test('a light set is light and its dark set is dark: the backgrounds and the text swap ends', () => {
  for (const id of PALETTE_IDS) {
    applyPalette(id, 'light');
    const light = { bg: colors.bg, text: colors.text };
    applyPalette(id, 'dark');
    // #f... against #0...: the first hex digit is enough to tell which end a color is at.
    expect([id, light.bg[1], light.text[1]]).toEqual([id, 'f', expect.stringMatching(/[01]/)]);
    expect([id, colors.bg[1], colors.text[1]]).toEqual([id, '0', 'e']);
  }
  applyPalette('a', 'light');
  expect([colors.bg, colors.text, colors.accentText]).toEqual(['#f4f5f7', '#16181b', '#8a5a00']);
});

test('applyPalette without a scheme is the dark set (the configs that load this file in Node)', () => {
  applyPalette('b', 'light');
  applyPalette('b');
  expect(currentScheme()).toBe('dark');
  expect(colors).toEqual(PALETTES.b.colors);
  expect(statusColors).toEqual(PALETTES.b.statusColors);
});

test('applying a set never changes the palette data', () => {
  const before = JSON.stringify(PALETTES);
  for (const [id, scheme] of SETS) applyPalette(id, scheme);
  applyPalette('a', 'dark');
  expect(JSON.stringify(PALETTES)).toBe(before);
  expect(PALETTES.a.colors).toEqual(A_DARK_COLORS);
  expect(PALETTES.a.statusColors).toEqual(A_DARK_STATUS);
});

test('a saved choice that is not a palette is A', () => {
  expect(PALETTE_IDS.map(id => parsePaletteId(id))).toEqual(['a', 'b', 'c']);
  expect(['d', 'A', '', 'light', undefined, null, 1, {}].map(raw => parsePaletteId(raw))).toEqual(Array(8).fill('a'));
  expect(parsePaletteId('toString')).toBe('a');
});

test('every one of the six sets has the same token names as A dark', () => {
  for (const [id, scheme] of SETS) {
    const set = paletteSet(id, scheme);
    expect([id, scheme, Object.keys(set.colors)]).toEqual([id, scheme, Object.keys(A_DARK_COLORS)]);
    expect([id, scheme, Object.keys(set.statusColors)]).toEqual([id, scheme, Object.keys(A_DARK_STATUS)]);
  }
});

test('the type scale matches the ui.css .t-* classes (size, weight, line height)', () => {
  for (const [name, t] of Object.entries(type)) {
    const r = rule(`.t-${name}`);
    expect([name, `${t.size}px`, t.weight]).toEqual([name, r['font-size'], r['font-weight'] ?? '400']);
    expect([name, 'lh' in t ? String(t.lh) : String(lineHeightRatio)]).toEqual([name, r['line-height'] ?? '1.25']);
  }
  expect(rule('body')['line-height']).toBe(String(lineHeightRatio));
});

test('status container colors are palette A dark, with the same names and nothing extra', () => {
  expect(Object.keys(statusColors).sort()).toEqual(Object.keys(A_DARK_STATUS).sort());
  expect(statusColors).toEqual(A_DARK_STATUS);
  expect(Object.keys(A_DARK_COLORS).length + Object.keys(A_DARK_STATUS).length).toBe(45);
});

test('relaxed line height and the chip hint size match ui.css', () => {
  expect(String(relaxedLineHeightRatio)).toBe(rule('.lh')['line-height']);
  expect(String(relaxedLineHeightRatio)).toBe(rule('.infobox')['line-height']);
  expect(`${chipHintSize}px`).toBe(rule('.chip-hint')['font-size']);
});

test('radii match the ui.css components they are named for', () => {
  const r = (sel: string) => rule(sel)['border-radius'];
  expect(`${radii.statusDot}px`).toBe(r('.status-dot'));
  expect(`${radii.small}px`).toBe(r('.when-btn'));
  expect(`${radii.inset}px`).toBe(r('.chips-s .chip'));
  expect(`${radii.control}px`).toBe(r('.tile'));
  expect(`${radii.card}px`).toBe(r('.card'));
  expect(`${radii.pill}px`).toBe(r('.btn-outline'));
  expect(`${radii.search}px`).toBe(r('.search'));
  expect(`${radii.primary}px`).toBe(r('.btn-primary'));
});

test('every token has its own CSS variable, named for it', () => {
  expect(cssVar('bg')).toBe('--pp-bg');
  expect(cssVar('bgDeep')).toBe('--pp-bg-deep');
  expect(cssVar('surface2')).toBe('--pp-surface2');
  expect(cssVar('onAccentContainer')).toBe('--pp-on-accent-container');
  expect(cssVar('laneSmoke2')).toBe('--pp-lane-smoke2');
  expect(TOKENS.length).toBe(45);
  expect(new Set(TOKENS.map(cssVar)).size).toBe(45);
});

test.each(SETS)("paletteVars(%s, %s) gives every variable that set's value, and nothing else", (id, scheme) => {
  const written = scheme === 'light' ? PALETTES[id].light : PALETTES[id];
  const all = { ...written.colors, ...written.statusColors };
  const vars = paletteVars(id, scheme);
  expect(Object.keys(vars).sort()).toEqual(TOKENS.map(cssVar).sort());
  for (const token of TOKENS) expect([token, vars[cssVar(token)]]).toEqual([token, all[token]]);
});

test('paletteVars without a scheme is the dark set, and a light set differs from it', () => {
  for (const id of PALETTE_IDS) {
    expect(paletteVars(id)).toEqual(paletteVars(id, 'dark'));
    expect(paletteVars(id, 'light')).not.toEqual(paletteVars(id, 'dark'));
    expect(paletteVars(id, 'light')['--pp-bg']).toBe(PALETTES[id].light.colors.bg);
  }
});

test("the Tailwind theme has a color class for every token, each the token's variable, and no other color", () => {
  const theme = tailwindConfig.theme as { colors: object; fontSize: object };
  const flat = (o: object): string[] =>
    Object.values(o).flatMap(v => (typeof v === 'string' ? [v] : flat(v as object)));
  const themeColors = new Set(flat(theme.colors));
  themeColors.delete('transparent');
  // A variable, never a value: a class follows the palette chosen at startup (app/_layout.tsx sets them).
  const tokenColors = new Set(TOKENS.map(token => `var(${cssVar(token)})`));
  expect([...tokenColors].filter(c => !themeColors.has(c))).toEqual([]);
  expect([...themeColors].filter(c => !tokenColors.has(c))).toEqual([]);
  expect(Object.keys(theme.fontSize).sort()).toEqual(Object.keys(type).sort());
});

test("global.css gives every variable palette A dark's value at :root, and no other variable", () => {
  const globalCss = readFileSync(join(ROOT, 'global.css'), 'utf8');
  const blocks = [...globalCss.matchAll(/:root\s*\{([^}]*)\}/g)];
  expect(blocks.length).toBe(1);
  const declared = blocks[0][1]
    .split(';')
    .map(d => d.trim())
    .filter(Boolean)
    .map(d => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]);
  expect(declared.length).toBe(45);
  expect(Object.fromEntries(declared)).toEqual(paletteVars('a', 'dark'));
});

// Tailwind cannot put an opacity on a variable: `bg-surface/50` compiles to no rule at all, and the view has
// no color with no error. Use a token that carries the alpha (scrim) or withAlpha() in a style.
test('no color class in app/ or src/ has an /NN opacity suffix', () => {
  const sources = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
    );
  const names = Object.keys((tailwindConfig.theme as { colors: object }).colors).join('|');
  const suffixed = new RegExp(`[a-z]+-(?:${names})(?:-[a-z0-9-]+)?/[\\d[][^\\s'"\`]*`, 'g');
  expect('bg-surface/50 text-ink-2/[0.5] bg-surface w-1/2'.match(suffixed)).toEqual([
    'bg-surface/50',
    'text-ink-2/[0.5]',
  ]);
  const bad = [...sources('src'), ...sources('app')]
    .filter(file => !file.endsWith('tokens.test.ts'))
    .flatMap(file => (readFileSync(join(ROOT, file), 'utf8').match(suffixed) ?? []).map(cls => `${file}: ${cls}`));
  expect(bad).toEqual([]);
});

test('withAlpha turns a token hex into rgba', () => {
  expect(withAlpha(colors.accent, 0.16)).toBe('rgba(242, 179, 61, 0.16)');
  expect(() => withAlpha('orange', 1)).toThrow();
});
