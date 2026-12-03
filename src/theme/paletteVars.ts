// One CSS variable per color token (T-087). A NativeWind class can not hold a palette's color: Tailwind
// compiles the classes at build time, before anyone has chosen. So tailwind.config.js makes every color class
// its token's variable (`bg-surface` is `var(--pp-surface)`), and app/_layout.tsx gives the variables the
// chosen palette's values on the view it wraps the app in (global.css holds palette A's as the fallback).
// Pure, no imports but the palette data: Tailwind's config loads this file at build time.
import { PALETTES, type PaletteColors, type PaletteId, type PaletteStatusColors } from './palettes.ts';

/** A color token: one of the 27 `colors` or the 8 `statusColors`. */
export type TokenName = keyof PaletteColors | keyof PaletteStatusColors;
export type PaletteVar = `--pp-${string}`;

/** The token's variable: `bgDeep` is `--pp-bg-deep`, `text2` is `--pp-text2`. */
export function cssVar(token: TokenName): PaletteVar {
  return `--pp-${token.replace(/[A-Z]/g, upper => `-${upper.toLowerCase()}`)}`;
}

/** Every variable with the palette's value, for NativeWind's `vars()`. */
export function paletteVars(id: PaletteId): Record<PaletteVar, string> {
  const { colors, statusColors } = PALETTES[id];
  return Object.fromEntries(
    Object.entries({ ...colors, ...statusColors }).map(([token, value]) => [cssVar(token as TokenName), value]),
  );
}
