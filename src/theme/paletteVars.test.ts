// The classes follow the chosen palette (T-087): this compiles the real Tailwind theme and global.css the way
// Metro does (Tailwind, then NativeWind's compiler), registers the result with NativeWind's native runtime and
// renders views. Under the wrapper app/_layout.tsx draws (a View whose style is vars(paletteVars(id))) a color
// class has that palette's color, also inside a Modal (the kit's Sheet and Menu); outside it, palette A's from
// global.css's :root block.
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
import { PALETTE_IDS, PALETTES, type PaletteId } from './palettes';
import { paletteVars } from './paletteVars';

// NativeWind leaves React Native's own components alone under Jest; this registers the two used here the way
// it does in the app (react-native-css-interop's runtime/components).
cssInterop(View, { className: 'style' });
cssInterop(Text, { className: 'style' });

const CLASSES = 'flex-1 bg-surface text-ink-2 border-outline bg-scrim bg-scrim-menu bg-ember bg-background bg-lane-hot';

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
const wrapper = (id: PaletteId, ...children: ReactElement[]) =>
  h(View as ElementType, { className: 'flex-1', style: vars(paletteVars(id)), testID: 'root' }, ...children);
const styleOf = (testID: string) => screen.getByTestId(testID).props.style as Record<string, unknown>;

test.each(PALETTE_IDS)("under the wrapper for %s, color classes have that palette's colors", async id => {
  const p = { ...PALETTES[id].colors, ...PALETTES[id].statusColors };
  await render(
    wrapper(
      id,
      el(View, 'bg-surface border-outline', 'card'),
      el(Text, 'text-ink-2', 'label'),
      el(View, 'bg-ember', 'accent'),
      el(View, 'bg-background', 'shadcn'),
      el(View, 'bg-lane-hot', 'status'),
    ),
  );
  // The variables are not a style: the wrapper itself only fills the screen (`flex-1`).
  expect(styleOf('root')).toEqual({ flexGrow: 1, flexShrink: 1, flexBasis: '0%' });
  expect(styleOf('card')).toEqual({ backgroundColor: p.surface, borderColor: p.outline });
  expect(styleOf('label')).toEqual({ color: p.text2 });
  expect(styleOf('accent')).toEqual({ backgroundColor: p.accent });
  expect(styleOf('shadcn')).toEqual({ backgroundColor: p.bg });
  expect(styleOf('status')).toEqual({ backgroundColor: p.laneHot });
});

test.each(PALETTE_IDS)('inside a Modal under the wrapper for %s (a Sheet, a Menu), the same', async id => {
  const p = { ...PALETTES[id].colors, ...PALETTES[id].statusColors };
  await render(
    wrapper(
      id,
      createElement(
        Modal,
        { visible: true, transparent: true },
        el(View, 'bg-scrim', 'scrim', el(View, 'bg-surface', 'sheet')),
        el(View, 'bg-scrim-menu', 'menuScrim'),
      ),
    ),
  );
  expect(styleOf('sheet')).toEqual({ backgroundColor: p.surface });
  // The scrims carry their alpha in the value: it reaches the view as written.
  expect(styleOf('scrim')).toEqual({ backgroundColor: p.scrim });
  expect(styleOf('menuScrim')).toEqual({ backgroundColor: p.scrimMenu });
  expect(p.scrim).toMatch(/^rgba\(\d+, \d+, \d+, 0\.6\)$/);
});

test("outside the wrapper a class has palette A's color (global.css :root)", async () => {
  await render(el(View, 'bg-surface border-outline', 'card'));
  expect(styleOf('card')).toEqual({
    backgroundColor: PALETTES.a.colors.surface,
    borderColor: PALETTES.a.colors.outline,
  });
});
