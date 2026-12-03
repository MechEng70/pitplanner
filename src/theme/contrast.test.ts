// WCAG 2.x contrast of the three palettes (T-087: A, B and C, all dark): every text-on-background pair the
// app draws must reach 4.5:1 in each. If a pair falls short, the function or a palette value is wrong: report
// it, do not nudge a color.
import { contrastRatio } from './contrast';
import { PALETTE_IDS, PALETTES } from './palettes';
import { colors } from './tokens';

test('known values: black on white is 21, a color on itself is 1, the order does not matter', () => {
  expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
  expect(contrastRatio('#8d949c', '#8d949c')).toBe(1);
  expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  expect(contrastRatio('#F2B33D', '#0e1012')).toBe(contrastRatio('#0e1012', '#f2b33d'));
});

test('anything but #rrggbb throws', () => {
  expect(() => contrastRatio('orange', '#ffffff')).toThrow();
  expect(() => contrastRatio('#fff', '#ffffff')).toThrow();
  expect(() => contrastRatio('#ffffff', colors.scrim)).toThrow();
});

type Pair = [fg: string, bg: string, why?: string];
const on = (fg: string, bgs: string[], why?: string): Pair[] => bgs.map(bg => [fg, bg, why]);

const PAIRS: Pair[] = [
  ...['text', 'text1', 'text2', 'text3'].flatMap(fg =>
    on(fg, ['bg', 'nav', 'surface', 'surface2', 'surface3', 'fieldOpen']),
  ),
  ...['text', 'text1', 'text2'].flatMap(fg => on(fg, ['result'])),
  ...on('accent', ['bg', 'nav', 'surface', 'surface2', 'surface3', 'fieldOpen', 'result']),
  ...on('accentHi', ['bg', 'nav', 'surface', 'surface2']),
  ['onAccent', 'accent', 'primary button; smoke lane label'],
  ['onAccent', 'error', 'destructive button'],
  ...on('onAccent', ['laneSmoke2', 'laneHot', 'griddle'], 'lane label'),
  ['text', 'outline2', 'oven lane label'],
  ['text2', 'surface2', 'hold lane label'],
  ...on('onAccentContainer', ['accentContainer', 'emberSoft', 'result']),
  ...on('ok', ['bg', 'surface', 'surface2', 'okContainer']),
  ...on('warn', ['bg', 'surface', 'surface2', 'warnContainer', 'goldContainer']),
  ...on('error', ['bg', 'surface', 'surface2', 'errorContainer']),
  ['onErrorContainer', 'errorContainer'],
  ...on('griddle', ['bg', 'surface', 'surface2', 'griddleContainer']),
];

describe.each(PALETTE_IDS)('palette %s', id => {
  const c = { ...PALETTES[id].colors, ...PALETTES[id].statusColors } as Record<string, string>;
  test.each(PAIRS.map(([fg, bg, why]) => [`${fg} on ${bg}${why ? ` (${why})` : ''}`, fg, bg]))(
    '%s is at least 4.5:1',
    (name, fg, bg) => {
      expect(c[fg]).toBeDefined();
      expect(c[bg]).toBeDefined();
      const ratio = contrastRatio(c[fg], c[bg]);
      // The palette, the name and the ratio, so a failure says which pair and by how much.
      const pair = `${PALETTES[id].name} (${id}): ${name}`;
      expect({ pair, ratio: Number(ratio.toFixed(2)), passes: ratio >= 4.5 }).toEqual({
        pair,
        ratio: Number(ratio.toFixed(2)),
        passes: true,
      });
    },
  );
});

// The lowest ratio of each palette, so a change to a palette's values shows here first.
test('the tightest pair of each palette: A 4.59, B 4.57, C 4.59', () => {
  const lowest = PALETTE_IDS.map(id => {
    const c = { ...PALETTES[id].colors, ...PALETTES[id].statusColors } as Record<string, string>;
    const ratios = PAIRS.map(([fg, bg]) => [`${fg} on ${bg}`, Number(contrastRatio(c[fg], c[bg]).toFixed(2))] as const);
    return [id, ...ratios.reduce((min, r) => (r[1] < min[1] ? r : min))];
  });
  expect(lowest).toEqual([
    ['a', 'text3 on surface3', 4.59],
    ['b', 'text3 on surface3', 4.57],
    ['c', 'text3 on surface3', 4.59],
  ]);
});
