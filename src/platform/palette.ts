// The saved color palette and the restart that applies it (T-087; Jason, 2026-12-03: picking a palette saves
// it and restarts the app). The choice is kept by the pit-alarms module, in the phone's own storage beside the
// alarms, because the alert's accent color must follow it while the app is not running, and because it has to
// be read synchronously at startup, before the theme loads (src/theme/boot.ts).
import { parsePaletteId, type PaletteId } from '@/theme/palettes';

/** The saved palette, read synchronously. A when nothing is saved, the value is not a palette, or the read fails. */
export function savedPalette(): PaletteId {
  // Scaffolding: the native read is added with the pit-alarms change (same signature).
  return parsePaletteId(undefined);
}

/** Saves the choice. Synchronous: it is on disk when this returns. */
export function savePalette(_id: PaletteId): void {
  // Scaffolding: see savedPalette.
}

/** Restarts the app's JavaScript so the saved palette applies. Alarms already registered stay registered. */
export async function restartApp(): Promise<void> {
  // Scaffolding: see savedPalette.
}
