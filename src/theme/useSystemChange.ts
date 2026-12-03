// The wiring of the System-change rule (systemChange.ts; T-087): each time the app comes to the foreground,
// read the saved Mode and the phone's own light or dark, and restart into it when the rule says so. Nothing
// here listens to the phone's setting itself, so a change made while the app is on screen does nothing until
// the app has left the screen and come back. app/_layout.tsx mounts it with the app's resume signal.
import { useEffect } from 'react';
import { TextInput } from 'react-native';
import { anyMenuOpen } from '@/components/kit/menu';
import { anySheetOpen } from '@/components/kit/sheet';
import { phoneScheme, restartApp, savedMode } from '@/platform/palette';
import type { AppLinks } from '@/platform/types';
import { restartForSystemChange } from './systemChange.ts';
import { currentScheme } from './tokens.ts';

/** Something is being edited: a kit Sheet or Menu is open, or a text field has focus. */
export function editOpen(): boolean {
  return anySheetOpen() || anyMenuOpen() || TextInput.State.currentlyFocusedInput() != null;
}

export function useSystemChange(onResume: AppLinks['onResume']): void {
  useEffect(() => {
    // A restart already asked for: a second foreground before it lands does not ask again.
    let restarting = false;
    return onResume(() => {
      if (restarting) return;
      let restart = false;
      try {
        restart = restartForSystemChange({
          mode: savedMode(),
          applied: currentScheme(),
          phone: phoneScheme(),
          editing: editOpen(),
        });
      } catch {
        // A read failed: leave the app as it is; the next foreground asks again.
      }
      if (!restart) return;
      restarting = true;
      restartApp().catch(() => {
        restarting = false;
      });
    });
  }, [onResume]);
}
