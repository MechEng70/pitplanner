// Colors: palette A dark (docs/proposals/2026-12-03-palettes.md, T-087), frozen below so a changed, added or
// missing token fails. Type, line heights and radii must still equal the 0.2.0 kit's values
// (legacy/src/ui/ui.css). When legacy/ is deleted (T-039), move those expectations to a frozen copy first.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import tailwindConfig from '../../tailwind.config.js';
import { withAlpha } from './color';
import { chipHintSize, colors, lineHeightRatio, radii, relaxedLineHeightRatio, statusColors, type } from './tokens';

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
};

test('every color token is palette A dark, with the same names and nothing extra', () => {
  expect(Object.keys(colors).sort()).toEqual(Object.keys(A_DARK_COLORS).sort());
  expect(colors).toEqual(A_DARK_COLORS);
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
  expect(Object.keys(A_DARK_COLORS).length + Object.keys(A_DARK_STATUS).length).toBe(35);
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

test('the Tailwind theme exposes every token color (incl. status containers), and only token colors', () => {
  const theme = tailwindConfig.theme as { colors: object; fontSize: object };
  const flat = (o: object): string[] =>
    Object.values(o).flatMap(v => (typeof v === 'string' ? [v] : flat(v as object)));
  const themeColors = new Set(flat(theme.colors));
  themeColors.delete('transparent');
  const tokenColors = new Set<string>([...Object.values(colors), ...Object.values(statusColors)]);
  expect([...tokenColors].filter(c => !themeColors.has(c))).toEqual([]);
  expect([...themeColors].filter(c => !tokenColors.has(c))).toEqual([]);
  expect(Object.keys(theme.fontSize).sort()).toEqual(Object.keys(type).sort());
});

test('withAlpha turns a token hex into rgba', () => {
  expect(withAlpha(colors.accent, 0.16)).toBe('rgba(242, 179, 61, 0.16)');
  expect(() => withAlpha('orange', 1)).toThrow();
});
