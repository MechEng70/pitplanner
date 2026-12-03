// Applies the saved palette and Mode (T-087): one of six color sets. index.js imports this file before
// expo-router, so it runs before any other app module is evaluated: the kit's constants and StyleSheets read
// `colors` when they are imported and must find the chosen set there. Mode System is the phone's own light or
// dark as it is at this moment; a later change of the phone's setting applies on a restart
// (src/theme/useSystemChange.ts). The three reads are synchronous (src/platform/palette.ts) and each falls
// back on its own: a palette that can not be read is A, a Mode is System, the phone's setting is dark. A saved
// value that is not one of the choices is A, or System. Whatever goes wrong, the app starts all the same.
import { phoneScheme, savedMode, savedPalette } from '@/platform/palette';
import {
  DEFAULT_MODE,
  DEFAULT_PALETTE,
  parseModeId,
  parsePaletteId,
  parseScheme,
  resolveScheme,
  type Scheme,
} from './palettes.ts';
import { applyPalette } from './tokens.ts';

/** The phone's setting when it can not be read: dark, the app's look before light mode. */
const PHONE_UNKNOWN: Scheme = 'dark';

/** What `get` reads, or `fallback` when it throws. */
function read<T>(get: () => T, fallback: T): T {
  try {
    return get();
  } catch {
    return fallback;
  }
}

const palette = read(() => parsePaletteId(savedPalette()), DEFAULT_PALETTE);
const mode = read(() => parseModeId(savedMode()), DEFAULT_MODE);
const phone = read(() => parseScheme(phoneScheme()), PHONE_UNKNOWN);

// Only System uses the phone's setting.
applyPalette(palette, resolveScheme(mode, phone));
