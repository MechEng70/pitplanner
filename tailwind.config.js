// NativeWind theme, built from src/theme/tokens.ts (type, radii) and the color tokens' names. Six color sets: the classes are variables (paletteVars.ts), set at startup.
// `colors` replaces Tailwind's palette, so only token colors exist as classes. A color class is never a value:
// it is its token's CSS variable (`bg-surface` is `var(--pp-surface)`, src/theme/paletteVars.ts), because the
// classes are compiled at build time and the palette is chosen on the phone (T-087). app/_layout.tsx gives the
// variables the chosen palette's values; global.css holds palette A's as the fallback. So an opacity suffix
// (`bg-surface/50`) compiles to nothing: tokens.test.ts keeps them out.
// Reusables components use the shadcn semantic names (background, primary, muted, accent, border, ...); they
// map onto the tokens here. Our ember accent is `ember` (`primary` in Reusables terms): Reusables' `accent` is
// a subtle pressed background.
import nativewindPreset from 'nativewind/preset';
import { cssVar } from './src/theme/paletteVars.ts';
import { radii, type, lineHeightRatio } from './src/theme/tokens.ts';

/** The color of token `name` (a key of `colors` or `statusColors`): its variable. */
const v = name => `var(${cssVar(name)})`;

const fontSize = Object.fromEntries(
  Object.entries(type).map(([name, t]) => [
    name,
    [
      `${t.size}px`,
      { lineHeight: `${Math.round(t.size * ('lh' in t ? t.lh : lineHeightRatio))}px`, fontWeight: t.weight },
    ],
  ]),
);

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [nativewindPreset],
  theme: {
    colors: {
      transparent: 'transparent',
      // Pit Planner tokens
      bg: { DEFAULT: v('bg'), deep: v('bgDeep') },
      surface: { DEFAULT: v('surface'), 2: v('surface2'), 3: v('surface3') },
      field: v('fieldOpen'),
      nav: v('nav'),
      outline: { DEFAULT: v('outline'), 2: v('outline2') },
      divider: v('divider'),
      ink: { DEFAULT: v('text'), 1: v('text1'), 2: v('text2'), 3: v('text3') },
      ember: {
        DEFAULT: v('accent'),
        hi: v('accentHi'),
        on: v('onAccent'),
        container: v('accentContainer'),
        'on-container': v('onAccentContainer'),
        soft: v('emberSoft'),
        text: v('accentText'),
      },
      result: v('result'),
      griddle: { DEFAULT: v('griddle'), container: v('griddleContainer') },
      ok: { DEFAULT: v('ok'), container: v('okContainer') },
      warn: { DEFAULT: v('warn'), container: v('warnContainer') },
      gold: { container: v('goldContainer'), 'on-container': v('onGoldContainer') },
      error: {
        DEFAULT: v('error'),
        on: v('onError'),
        container: v('errorContainer'),
        'on-container': v('onErrorContainer'),
      },
      scrim: { DEFAULT: v('scrim'), menu: v('scrimMenu') },
      lane: {
        smoke: v('laneSmoke'),
        smoke2: v('laneSmoke2'),
        hot: v('laneHot'),
        griddle: v('laneGriddle'),
        oven: v('laneOven'),
        hold: v('laneHold'),
        on: v('onLane'),
        'on-oven': v('onLaneOven'),
        now: v('nowLine'),
      },
      // React Native Reusables (shadcn) semantic names
      background: v('bg'),
      foreground: v('text'),
      card: { DEFAULT: v('surface'), foreground: v('text') },
      popover: { DEFAULT: v('surface2'), foreground: v('text') },
      primary: { DEFAULT: v('accent'), foreground: v('onAccent') },
      secondary: { DEFAULT: v('accentContainer'), foreground: v('onAccentContainer') },
      muted: { DEFAULT: v('surface2'), foreground: v('text2') },
      accent: { DEFAULT: v('surface3'), foreground: v('text') },
      destructive: { DEFAULT: v('error'), foreground: v('onError') },
      border: v('outline'),
      input: v('outline'),
      ring: v('accentHi'),
    },
    fontFamily: { sans: ['Roboto'] },
    fontSize,
    borderRadius: {
      none: '0px',
      ...Object.fromEntries(Object.entries(radii).map(([k, v]) => [k, `${v}px`])),
      full: '9999px',
    },
    extend: {},
  },
  plugins: [],
};
