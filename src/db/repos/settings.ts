// Typed settings in kv: units, one-time flags, the plan draft. A missing or corrupt value reads as its default
// (units F and lb, no flags) or null (draft: the store makes a new one). An install from before T-119 also
// holds an "update" row (the GitHub update check, removed): nothing reads it, so it changes nothing.

import { parseDraft, type Draft } from '../../lib/draft.ts';
import type { Units } from '../../lib/format.ts';
import { DEFAULT_UI, parseUiState, type UiState } from '../../lib/uiState.ts';
import { isObj } from './json.ts';
import type { KvRepo } from './kv.ts';

export interface Flags {
  supportShown?: boolean;
  rateHintShown?: boolean;
}

/**
 * Beside `ui`: the Colors picker restarted the app to apply a choice, so Gear opens the picker again at the next
 * start (T-087; Jason, 2026-12-03). Only `true` counts; anything else reads as off.
 */
const REOPEN_COLORS = 'reopenColors';
const parseOn = (raw: unknown): true | null => (raw === true ? true : null);

export const DEFAULT_UNITS: Units = { temp: 'F', weight: 'lb' };

export function parseUnits(raw: unknown): Units | null {
  if (!isObj(raw)) return null;
  const { temp, weight } = raw;
  if ((temp !== 'F' && temp !== 'C') || (weight !== 'lb' && weight !== 'kg')) return null;
  return { temp, weight };
}

export function parseFlags(raw: unknown): Flags | null {
  if (!isObj(raw)) return null;
  const out: Flags = {};
  if (raw.supportShown === true) out.supportShown = true;
  if (raw.rateHintShown === true) out.rateHintShown = true;
  return out;
}

/** Every setter quarantines an unreadable stored value before replacing it (quarantine.ts). */
export function settingsRepo(kv: KvRepo) {
  return {
    units: (): Units => kv.get('units', parseUnits) ?? DEFAULT_UNITS,
    setUnits: (u: Units, now: number) => kv.set('units', u, now, parseUnits),
    flags: (): Flags => kv.get('flags', parseFlags) ?? {},
    setFlags: (f: Flags, now: number) => kv.set('flags', f, now, parseFlags),
    draft: (): Draft | null => kv.get('draft', parseDraft),
    /** `corrupt`: a draft was saved but cannot be loaded (the Plan screen says so; it stays until replaced). */
    readDraft: (): { value: Draft | null; corrupt: boolean } => kv.read('draft', parseDraft),
    setDraft: (d: Draft, now: number) => kv.set('draft', d, now, parseDraft),
    /** Where the user was (T-058): the tab and an open food edit. Missing or unreadable reads as the default. */
    ui: (): UiState => kv.get('ui', parseUiState) ?? DEFAULT_UI,
    setUi: (u: UiState, now: number) => kv.set('ui', u, now, parseUiState),
    /** On just before the Colors picker's restart; off again when that restart fails. */
    setReopenColors: (on: boolean, now: number) =>
      on ? kv.set(REOPEN_COLORS, true, now, parseOn) : kv.remove(REOPEN_COLORS, now, parseOn),
    /** Whether to open the picker, cleared as it is read: one start uses it, no later one. */
    takeReopenColors(now: number): boolean {
      const { value, corrupt } = kv.read(REOPEN_COLORS, parseOn);
      if (value || corrupt) kv.remove(REOPEN_COLORS, now, parseOn);
      return value === true;
    },
  };
}
export type SettingsRepo = ReturnType<typeof settingsRepo>;
