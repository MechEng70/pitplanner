// WCAG 2.x contrast of the six color sets (T-087: palettes A, B and C, each in dark and in light): every
// text-on-background pair the app draws must reach 4.5:1 in each. The pairs are the roles as the kit and the
// screens use them: accent as text is `accentText` (in light the fill `accent` is too pale to read), a label
// on a fill has its own `on...` role. If a pair falls short, the function or a palette value is wrong: report
// it, do not nudge a color.
import { contrastRatio } from './contrast';
import { PALETTE_IDS, PALETTES, paletteSet, type PaletteId, type Scheme } from './palettes';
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
  ...on('accentText', ['bg', 'nav', 'surface', 'surface2', 'surface3', 'fieldOpen', 'result']),
  ...on('accentHi', ['bg', 'nav', 'surface', 'surface2']),
  ['onAccent', 'accent', 'primary button'],
  ['onError', 'error', 'destructive button'],
  ...on('onLane', ['laneSmoke', 'laneSmoke2', 'laneHot', 'laneGriddle'], 'lane label'),
  ['onLaneOven', 'laneOven', 'oven lane label'],
  ['text2', 'surface2', 'hold lane label'],
  ['onGoldContainer', 'goldContainer'],
  ...on('onAccentContainer', ['accentContainer', 'emberSoft', 'result']),
  ...on('ok', ['bg', 'surface', 'surface2', 'okContainer']),
  ...on('warn', ['bg', 'surface', 'surface2', 'warnContainer', 'goldContainer']),
  ...on('error', ['bg', 'surface', 'surface2', 'errorContainer']),
  ['onErrorContainer', 'errorContainer'],
  ...on('griddle', ['bg', 'surface', 'surface2', 'griddleContainer']),
];

/** The six sets: A, B and C, each in dark and in light. */
const SETS: [PaletteId, Scheme][] = PALETTE_IDS.flatMap((id): [PaletteId, Scheme][] => [
  [id, 'dark'],
  [id, 'light'],
]);
/** Every color of a set by token name. */
const colorsOf = (id: PaletteId, scheme: Scheme): Record<string, string> => {
  const set = paletteSet(id, scheme);
  return { ...set.colors, ...set.statusColors };
};

test("the six sets are six: a light set is not its palette's dark set", () => {
  expect(SETS.length).toBe(6);
  expect(new Set(SETS.map(([id, scheme]) => JSON.stringify(colorsOf(id, scheme)))).size).toBe(6);
  for (const id of PALETTE_IDS) {
    expect(colorsOf(id, 'dark')).toEqual({ ...PALETTES[id].colors, ...PALETTES[id].statusColors });
    expect(colorsOf(id, 'light')).toEqual({ ...PALETTES[id].light.colors, ...PALETTES[id].light.statusColors });
  }
});

describe.each(SETS)('palette %s %s', (id, scheme) => {
  const c = colorsOf(id, scheme);
  test.each(PAIRS.map(([fg, bg, why]) => [`${fg} on ${bg}${why ? ` (${why})` : ''}`, fg, bg]))(
    '%s is at least 4.5:1',
    (name, fg, bg) => {
      expect(c[fg]).toBeDefined();
      expect(c[bg]).toBeDefined();
      const ratio = contrastRatio(c[fg], c[bg]);
      // The set, the pair and the ratio, so a failure says which pair of which set and by how much.
      const pair = `${PALETTES[id].name} (${id}) ${scheme}: ${name}`;
      expect({ pair, ratio: Number(ratio.toFixed(2)), passes: ratio >= 4.5 }).toEqual({
        pair,
        ratio: Number(ratio.toFixed(2)),
        passes: true,
      });
    },
  );
});

// The lowest ratio of each set, so a change to a set's values shows here first.
test('the tightest pair of each set: dark A 4.59, B 4.57, C 4.59; light A 4.62, B 4.6, C 4.53', () => {
  const lowest = SETS.map(([id, scheme]) => {
    const c = colorsOf(id, scheme);
    const ratios = PAIRS.map(([fg, bg]) => [`${fg} on ${bg}`, Number(contrastRatio(c[fg], c[bg]).toFixed(2))] as const);
    return [id, scheme, ...ratios.reduce((min, r) => (r[1] < min[1] ? r : min))];
  });
  expect(lowest).toEqual([
    ['a', 'dark', 'text3 on surface3', 4.59],
    ['a', 'light', 'ok on okContainer', 4.62],
    ['b', 'dark', 'text3 on surface3', 4.57],
    ['b', 'light', 'accentText on surface3', 4.6],
    ['c', 'dark', 'text3 on surface3', 4.59],
    ['c', 'light', 'text3 on surface3', 4.53],
  ]);
});
