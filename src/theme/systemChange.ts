// Mode System when the phone changes between dark and light while the app runs (T-087). A new set of colors
// applies by restarting the app, and the app never restarts under the user's hands: this is asked only when
// the app comes to the foreground (useSystemChange.ts), never while it is on screen. Pure: no imports but the
// types, no clock, no platform.
import type { ModeId, Scheme } from './palettes.ts';

export interface SystemChange {
  /** The saved Mode. */
  mode: ModeId;
  /** What the app is drawn in now (tokens' currentScheme). */
  applied: Scheme;
  /** The phone's own setting now. */
  phone: Scheme;
  /** Something is being edited: a Sheet or a Menu is open, or a text field has focus. */
  editing: boolean;
}

/**
 * Whether to restart now, the app having just come to the foreground: only when Mode is System, the phone's
 * setting is no longer what is drawn, and nothing is being edited (then the next foreground asks again).
 * Modes Light and Dark never restart by themselves.
 */
export function restartForSystemChange({ mode, applied, phone, editing }: SystemChange): boolean {
  return mode === 'system' && phone !== applied && !editing;
}
