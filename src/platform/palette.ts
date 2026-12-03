// The saved color palette and the restart that applies it (T-087; Jason, 2026-12-03: picking a palette saves
// it and restarts the app). The choice is kept by the pit-alarms module, in the phone's own storage beside the
// alarms (AlarmStore, key `palette`), because the alert's accent color must follow it while the app is not
// running, and because it has to be read synchronously at startup, before the theme loads (src/theme/boot.ts).
import { reloadAppAsync } from 'expo';
import { parseModeId, parsePaletteId, parseScheme, type ModeId, type PaletteId, type Scheme } from '@/theme/palettes';

type PitAlarms = (typeof import('../../modules/pit-alarms'))['pitAlarms'];

/**
 * The module, loaded on first use. Loading it throws where there is no native module (every Jest suite that
 * does not mock it), and the theme imports this file in all of them: a top-level import would break them all.
 */
function pitAlarms(): PitAlarms {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded on use; see above.
  return (require('../../modules/pit-alarms') as typeof import('../../modules/pit-alarms')).pitAlarms;
}

/** The saved palette, read synchronously. A when nothing is saved, the value is not a palette, or the read fails. */
export function savedPalette(): PaletteId {
  try {
    return parsePaletteId(pitAlarms().palette());
  } catch {
    return parsePaletteId(undefined);
  }
}

/** Saves the choice. Synchronous: it is on disk when this returns. */
export function savePalette(id: PaletteId): void {
  pitAlarms().setPalette(id);
}

/**
 * Restarts the app's JavaScript so the saved palette applies (a bundle reload, dev and release alike). The
 * process lives on: alarms already registered stay registered and a ringing alert keeps ringing.
 */
export async function restartApp(): Promise<void> {
  await reloadAppAsync('Color palette changed');
}

/**
 * The saved Mode (System, Light or Dark), read synchronously. System when nothing is saved, the value is not a
 * mode, or the read fails. Kept by pit-alarms beside the palette (AlarmStore, key `mode`).
 */
export function savedMode(): ModeId {
  try {
    return parseModeId(pitAlarms().mode());
  } catch {
    return parseModeId(undefined);
  }
}

/** Saves the Mode. Synchronous: it is on disk when this returns. */
export function saveMode(mode: ModeId): void {
  pitAlarms().setMode(mode);
}

/**
 * The phone's own light or dark setting, read synchronously: what System resolves to. Not the app's forced
 * mode. Dark when the read fails.
 */
export function phoneScheme(): Scheme {
  try {
    return parseScheme(pitAlarms().phoneScheme());
  } catch {
    return 'dark';
  }
}
