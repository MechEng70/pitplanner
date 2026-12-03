// The saved palette and Mode are applied when boot.ts is imported (index.js imports it before expo-router, so
// before any module that reads a color at import time). Mode System is the phone's own light or dark, read
// then. Each case gets its own module registry, as a cold start does.
import { PALETTE_IDS, PALETTES, paletteSet, type ModeId, type PaletteId, type Scheme } from './palettes';

interface Saved {
  palette: () => unknown;
  mode: () => unknown;
  phone: () => unknown;
}
const fails = () => {
  throw new Error('no native module');
};

/** A cold start with the three reads answering as given: boot is imported, then the modules that read tokens. */
function start({ palette, mode, phone }: Saved) {
  let loaded!: { tokens: typeof import('./tokens'); nav: typeof import('./navTheme') };
  jest.isolateModules(() => {
    jest.doMock('@/platform/palette', () => ({ savedPalette: palette, savedMode: mode, phoneScheme: phone }));
    require('./boot');
    loaded = {
      tokens: require('./tokens') as typeof import('./tokens'),
      // navTheme reads its colors once, when it is imported, as the kit's constants and StyleSheets do.
      nav: require('./navTheme') as typeof import('./navTheme'),
    };
  });
  return loaded;
}

/** After boot every token, and what read them at import time, is set `id` in `scheme`. */
function expectSet({ tokens, nav }: ReturnType<typeof start>, id: PaletteId, scheme: Scheme) {
  const set = paletteSet(id, scheme);
  expect([tokens.currentPalette(), tokens.currentScheme()]).toEqual([id, scheme]);
  expect(tokens.colors).toEqual(set.colors);
  expect(tokens.statusColors).toEqual(set.statusColors);
  expect(nav.navTheme.colors.background).toBe(set.colors.bg);
  expect(nav.navTheme.colors.card).toBe(set.colors.nav);
  expect(nav.navTheme.colors.primary).toBe(set.colors.accentHi);
  expect(nav.navTheme.colors.text).toBe(set.colors.text);
  expect(nav.navTheme.dark).toBe(scheme === 'dark');
}

/** Mode, the phone's setting, what is drawn. Light and Dark are tried against the opposite phone setting. */
const MODES: [ModeId, Scheme, Scheme][] = [
  ['system', 'dark', 'dark'],
  ['system', 'light', 'light'],
  ['light', 'dark', 'light'],
  ['light', 'light', 'light'],
  ['dark', 'light', 'dark'],
  ['dark', 'dark', 'dark'],
];

describe.each(PALETTE_IDS)('a saved palette %s', id => {
  test.each(MODES)('with Mode %s on a %s phone is that palette in %s', (mode, phone, scheme) => {
    const app = start({ palette: () => id, mode: () => mode, phone: () => phone });
    expectSet(app, id, scheme);
    // The set is the one written in palettes.ts: a light set is never the dark one.
    const written = scheme === 'light' ? PALETTES[id].light : PALETTES[id];
    expect(app.tokens.colors).toEqual(written.colors);
  });
});

test.each([
  ['dark', 'light', true],
  ['light', 'dark', false],
] as const)('a %s scheme has %s status bar icons and navTheme.dark %s', (scheme, icons, dark) => {
  for (const id of PALETTE_IDS) {
    const { nav } = start({ palette: () => id, mode: () => scheme, phone: () => 'dark' });
    expect([id, nav.statusBarStyle, nav.navTheme.dark]).toEqual([id, icons, dark]);
  }
});

test("a light scheme starts from React Navigation's light theme, a dark one from its dark theme", () => {
  const { DarkTheme, DefaultTheme } = require('expo-router') as typeof import('expo-router');
  expect([DefaultTheme.dark, DarkTheme.dark]).toEqual([false, true]);
  const light = start({ palette: () => 'b', mode: () => 'light', phone: () => 'dark' }).nav.navTheme;
  const dark = start({ palette: () => 'b', mode: () => 'dark', phone: () => 'light' }).nav.navTheme;
  // Every color and font is ours in both; nothing of the base theme's shows.
  for (const theme of [light, dark]) {
    expect(Object.keys(theme).sort()).toEqual(Object.keys(DefaultTheme).sort());
    expect(Object.keys(theme.colors).sort()).toEqual(Object.keys(DefaultTheme.colors).sort());
    expect(Object.values(theme.colors).every(c => /^#[0-9a-f]{6}$/.test(String(c)))).toBe(true);
  }
  expect(light.colors).not.toEqual(dark.colors);
});

describe('a read that fails falls back on its own', () => {
  test('the palette: A, in the saved Mode', () => {
    expectSet(start({ palette: fails, mode: () => 'light', phone: () => 'dark' }), 'a', 'light');
    expectSet(start({ palette: fails, mode: () => 'system', phone: () => 'light' }), 'a', 'light');
    expectSet(start({ palette: fails, mode: () => 'dark', phone: () => 'light' }), 'a', 'dark');
  });

  test('the Mode: System, so the saved palette follows the phone', () => {
    expectSet(start({ palette: () => 'b', mode: fails, phone: () => 'light' }), 'b', 'light');
    expectSet(start({ palette: () => 'c', mode: fails, phone: () => 'dark' }), 'c', 'dark');
  });

  test("the phone's setting: dark for System; Light and Dark do not need it", () => {
    expectSet(start({ palette: () => 'c', mode: () => 'system', phone: fails }), 'c', 'dark');
    expectSet(start({ palette: () => 'c', mode: () => 'light', phone: fails }), 'c', 'light');
    expectSet(start({ palette: () => 'b', mode: () => 'dark', phone: fails }), 'b', 'dark');
  });

  test('all three: A dark, the look before palettes', () => {
    const app = start({ palette: fails, mode: fails, phone: fails });
    expectSet(app, 'a', 'dark');
    expect(app.tokens.colors).toEqual(PALETTES.a.colors);
    expect(app.nav.statusBarStyle).toBe('light');
  });
});

describe('a saved value that is not one of the choices', () => {
  test.each(['d', '', 'light', undefined, null, 7])('palette %p is A', saved => {
    expectSet(start({ palette: () => saved, mode: () => 'light', phone: () => 'dark' }), 'a', 'light');
    expectSet(start({ palette: () => saved, mode: () => 'dark', phone: () => 'light' }), 'a', 'dark');
  });

  test.each(['auto', '', 'a', 'Light', undefined, null, 7])('Mode %p is System: the phone decides', saved => {
    expectSet(start({ palette: () => 'b', mode: () => saved, phone: () => 'light' }), 'b', 'light');
    expectSet(start({ palette: () => 'b', mode: () => saved, phone: () => 'dark' }), 'b', 'dark');
  });

  test.each(['night', '', 'Light', 'system', undefined, null, 7])("the phone's setting %p is dark", saved => {
    expectSet(start({ palette: () => 'c', mode: () => 'system', phone: () => saved }), 'c', 'dark');
  });
});
