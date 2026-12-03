// Applies the saved palette (T-087). index.js imports this file before expo-router, so it runs before any
// other app module is evaluated: the kit's constants and StyleSheets read `colors` when they are imported and
// must find the chosen palette there. The read is synchronous (src/platform/palette.ts). Anything that goes
// wrong (no native module, a broken value) leaves palette A, the default, and the app starts all the same.
import { savedPalette } from '@/platform/palette';
import { DEFAULT_PALETTE, parsePaletteId } from './palettes.ts';
import { applyPalette } from './tokens.ts';

try {
  applyPalette(parsePaletteId(savedPalette()));
} catch {
  applyPalette(DEFAULT_PALETTE);
}
