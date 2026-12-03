// The classes follow the chosen set (T-087: palette A, B or C, in dark or in light): this compiles the real
// Tailwind theme and global.css the way Metro does (Tailwind, then NativeWind's compiler), registers the result
// with NativeWind's native runtime and renders views. Under the wrapper app/_layout.tsx draws (a View whose
// style is vars(paletteVars(id, scheme))) a color class has that set's color, also inside a Modal (the kit's
// Sheet and Menu); outside it, palette A dark's from global.css's :root block.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ElementType, type ReactElement } from 'react';
import { Modal, Text, View } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { createInteropElement, cssInterop, StyleSheet, vars } from 'nativewind';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { cssToReactNativeRuntime } from 'react-native-css-interop/css-to-rn';
import tailwindConfig from '../../tailwind.config.js';
import { PALETTE_IDS, PALETTES, type PaletteId, type Scheme } from './palettes';
import { paletteVars } from './paletteVars';

// NativeWind leaves React Native's own components alone under Jest; this registers the two used here the way
// it does in the app (react-native-css-interop's runtime/components).
cssInterop(View, { className: 'style' });
cssInterop(Text, { className: 'style' });

const CLASSES =
  'flex-1 bg-surface text-ink-2 border-outline bg-scrim bg-scrim-menu bg-ember bg-background bg-lane-hot ' +
  'text-ember-text text-error-on bg-lane-now text-lane-on-oven text-ink';

/** The six sets: A, B and C, each in dark and in light. */
const SETS: [PaletteId, Scheme][] = PALETTE_IDS.flatMap((id): [PaletteId, Scheme][] => [
  [id, 'dark'],
  [id, 'light'],
]);
/** The set as palettes.ts writes it: a palette's own colors are its dark set, `light` holds the light one. */
const written = (id: PaletteId, scheme: Scheme) => {
  const set = scheme === 'light' ? PALETTES[id].light : PALETTES[id];
  return { ...set.colors, ...set.statusColors };
};

beforeAll(async () => {
  // Metro runs Tailwind with this set, and NativeWind's preset then compiles for native, not for the web.
  process.env.NATIVEWIND_OS = 'android';
  const css = readFileSync(join(__dirname, '../../global.css'), 'utf8');
  const config = { ...tailwindConfig, content: [{ raw: CLASSES, extension: 'html' }] };
  const built = await postcss([tailwindcss(config)]).process(css, { from: undefined });
  StyleSheet.registerCompiled(cssToReactNativeRuntime(built.css, { inlineRem: 16 }));
});

/** createElement through NativeWind, as the JSX in the app's files is compiled (its types are the JSX runtime's). */
const h = createInteropElement as unknown as typeof createElement;
/** A view (or text) with `className`, drawn by NativeWind. */
const el = (type: typeof View | typeof Text, className: string, testID: string, ...children: ReactElement[]) =>
  h(type as ElementType, { className, testID, key: testID }, ...children);
/** What app/_layout.tsx wraps the app in. */
const wrapper = (id: PaletteId, scheme: Scheme, ...children: ReactElement[]) =>
  h(View as ElementType, { className: 'flex-1', style: vars(paletteVars(id, scheme)), testID: 'root' }, ...children);
const styleOf = (testID: string) => screen.getByTestId(testID).props.style as Record<string, unknown>;

test.each(SETS)("under the wrapper for %s %s, color classes have that set's colors", async (id, scheme) => {
  const p = written(id, scheme);
  await render(
    wrapper(
      id,
      scheme,
      el(View, 'bg-surface border-outline', 'card'),
      el(Text, 'text-ink-2', 'label'),
      el(View, 'bg-ember', 'accent'),
      el(View, 'bg-background', 'shadcn'),
      el(View, 'bg-lane-hot', 'status'),
      // Roles added for light: accent as text, the label on an error fill, the now line, the oven lane's label.
      el(Text, 'text-ember-text', 'accentText'),
      el(Text, 'text-error-on', 'onError'),
      el(View, 'bg-lane-now', 'nowLine'),
      el(Text, 'text-lane-on-oven', 'onLaneOven'),
    ),
  );
  // The variables are not a style: the wrapper itself only fills the screen (`flex-1`).
  expect(styleOf('root')).toEqual({ flexGrow: 1, flexShrink: 1, flexBasis: '0%' });
  expect(styleOf('card')).toEqual({ backgroundColor: p.surface, borderColor: p.outline });
  expect(styleOf('label')).toEqual({ color: p.text2 });
  expect(styleOf('accent')).toEqual({ backgroundColor: p.accent });
  expect(styleOf('shadcn')).toEqual({ backgroundColor: p.bg });
  expect(styleOf('status')).toEqual({ backgroundColor: p.laneHot });
  expect(styleOf('accentText')).toEqual({ color: p.accentText });
  expect(styleOf('onError')).toEqual({ color: p.onError });
  expect(styleOf('nowLine')).toEqual({ backgroundColor: p.nowLine });
  expect(styleOf('onLaneOven')).toEqual({ color: p.onLaneOven });
});

test.each(SETS)('inside a Modal under the wrapper for %s %s (a Sheet, a Menu), the same', async (id, scheme) => {
  const p = written(id, scheme);
  await render(
    wrapper(
      id,
      scheme,
      createElement(
        Modal,
        { visible: true, transparent: true },
        el(View, 'bg-scrim', 'scrim', el(View, 'bg-surface', 'sheet', el(Text, 'text-ink-2', 'label'))),
        el(View, 'bg-scrim-menu', 'menuScrim'),
      ),
    ),
  );
  expect(styleOf('sheet')).toEqual({ backgroundColor: p.surface });
  expect(styleOf('label')).toEqual({ color: p.text2 });
  // The scrims carry their alpha in the value: it reaches the view as written (a light set's is lighter).
  expect(styleOf('scrim')).toEqual({ backgroundColor: p.scrim });
  expect(styleOf('menuScrim')).toEqual({ backgroundColor: p.scrimMenu });
  expect(p.scrim).toMatch(scheme === 'light' ? /^rgba\(\d+, \d+, \d+, 0\.5\)$/ : /^rgba\(\d+, \d+, \d+, 0\.6\)$/);
});

test('a light set under the wrapper is light: a white sheet with dark text, not the dark set', async () => {
  await render(wrapper('a', 'light', el(View, 'bg-surface', 'card'), el(Text, 'text-ink', 'label')));
  expect(styleOf('card')).toEqual({ backgroundColor: '#ffffff' });
  expect(styleOf('label')).toEqual({ color: '#16181b' });
});

test("outside the wrapper a class has palette A dark's color (global.css :root)", async () => {
  await render(el(View, 'bg-surface border-outline', 'card'));
  expect(styleOf('card')).toEqual({
    backgroundColor: PALETTES.a.colors.surface,
    borderColor: PALETTES.a.colors.outline,
  });
});
