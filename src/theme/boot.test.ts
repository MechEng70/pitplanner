// The saved palette is applied when boot.ts is imported (index.js imports it before expo-router, so before any
// module that reads a color at import time). Each case gets its own module registry, as a cold start does.
import { PALETTES } from './palettes';

/** A cold start with `savedPalette` answering as given: boot is imported, then the modules that read tokens. */
function start(savedPalette: () => unknown) {
  let loaded!: { tokens: typeof import('./tokens'); navTheme: typeof import('./navTheme').navTheme };
  jest.isolateModules(() => {
    jest.doMock('@/platform/palette', () => ({ savedPalette }));
    require('./boot');
    loaded = {
      tokens: require('./tokens') as typeof import('./tokens'),
      // navTheme reads its colors once, when it is imported, as the kit's constants and StyleSheets do.
      navTheme: (require('./navTheme') as typeof import('./navTheme')).navTheme,
    };
  });
  return loaded;
}

test.each(['a', 'b', 'c'] as const)('a saved %s is the palette every token has after boot', id => {
  const { tokens, navTheme } = start(() => id);
  expect(tokens.currentPalette()).toBe(id);
  expect(tokens.colors).toEqual(PALETTES[id].colors);
  expect(tokens.statusColors).toEqual(PALETTES[id].statusColors);
  // Imported after boot, a module that reads a color at import time has the chosen palette's.
  expect(navTheme.colors.background).toBe(PALETTES[id].colors.bg);
  expect(navTheme.colors.card).toBe(PALETTES[id].colors.nav);
  expect(navTheme.colors.primary).toBe(PALETTES[id].colors.accentHi);
});

test('a read that fails leaves palette A', () => {
  const { tokens, navTheme } = start(() => {
    throw new Error('no native module');
  });
  expect(tokens.currentPalette()).toBe('a');
  expect(tokens.colors).toEqual(PALETTES.a.colors);
  expect(tokens.statusColors).toEqual(PALETTES.a.statusColors);
  expect(navTheme.colors.background).toBe(PALETTES.a.colors.bg);
});

test.each(['d', '', undefined, null, 7])('a saved value that is not a palette (%p) is A', saved => {
  const { tokens } = start(() => saved);
  expect(tokens.currentPalette()).toBe('a');
  expect(tokens.colors).toEqual(PALETTES.a.colors);
});
