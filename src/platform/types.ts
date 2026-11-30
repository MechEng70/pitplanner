// Platform service interfaces (TECH-DESIGN section 4). App logic in src/lib talks to these, never to
// expo-* packages or native modules directly. Android implementations: pit-alarms (T-013, T-015),
// expo-secure-store, expo-sharing, expo-linking, expo-document-picker (T-036). Test fakes record calls.

import type { AlarmSpec } from '../../engine/alarms.ts';

export type Unsubscribe = () => void;

export interface AlarmStatus {
  notifications: boolean;
  exactAlarms: boolean;
  batteryUnrestricted: boolean;
  fullScreen: boolean;
}

/** Done or +15 tapped on a step notification, queued natively until the app has applied it. */
export interface NotificationAction {
  type: 'done' | 'snooze15' | 'open';
  alarmId: string;
  keys: string[];
  at: number;
}

/** A tap as the phone's queue hands it over (T-079): `id` is unique and the same at every read. */
export interface QueuedAction extends NotificationAction {
  id: string;
}

/**
 * The Done / +15 taps waiting on the phone (T-079). Reading removes nothing; the app acknowledges the ids it
 * read only after the cook with those taps applied is saved, so a tap is never lost. A tap queued after the
 * read stays queued. A tap can be read twice (the app died between the save and the acknowledge), so the app
 * remembers the ids it applied (src/lib/alertTaps.ts).
 */
export interface AlertTapQueue {
  peekActions(): Promise<QueuedAction[]>;
  ackActions(ids: string[]): Promise<void>;
}

export interface StoredNag {
  alarmId: string;
  keys: string[];
  title: string;
  body: string;
  count: number;
  nextAt: number;
}

export interface AlarmEvent {
  alarmId: string;
  keys: string[];
  action?: string;
}

export interface AlarmService {
  /** Cancel every scheduled alarm and schedule exactly this set. Never patch alarms one by one. */
  replaceAll(alarms: AlarmSpec[]): Promise<{ scheduled: number; exact: boolean }>;
  cancelAll(): Promise<void>;
  /** Stop nagging these step keys (the step is done). */
  acknowledge(keys: string[]): Promise<void>;
  setQuiet(until: number | null): Promise<void>;
  testAlarm(seconds: number, title?: string, body?: string): Promise<{ at: number; exact: boolean }>;
  /** What the phone holds to fire. `test` marks a test alarm, which is not part of the cook's set. */
  scheduled(): Promise<{ alarms: (AlarmSpec & { test?: boolean })[]; nags: StoredNag[] }>;
  onFired(fn: (e: AlarmEvent) => void): Unsubscribe;
  onAction(fn: (e: AlarmEvent) => void): Unsubscribe;
}

/**
 * One ring as the phone logged it (T-068), with the app dead too: keys and times only, no step text.
 * `plannedAt` is when this ring was due (the step's time; for a repeat, the time that repeat was set for) and
 * `actualAt` when it rang, both epoch ms. `elapsedRealtime` is ms since boot at the ring: it does not move
 * when the time is changed. `repeat` is 0 for the first ring, 1 to 6 for "Still waiting", 7 for the last
 * "Cook needs you" (`last`). `source`: the alarm's own time came, the restore after a boot rang it as missed,
 * or a +15 min ring. `idle` and `interactive` (screen on) are null when the phone could not say. `posted`:
 * the notification was handed to the system without an error. `tone` (T-105): the tone the ring service
 * played, the phone's alarm tone (`system`), the app's own two beeps (`bundled`), or `none` when no tone
 * started or the service never ran; absent on rings logged before T-105.
 */
export interface AlarmRing {
  alarmId: string;
  keys: string[];
  plannedAt: number;
  actualAt: number;
  elapsedRealtime: number;
  repeat: number;
  last: boolean;
  source: 'alarm' | 'restore' | 'snooze';
  test: boolean;
  idle: boolean | null;
  interactive: boolean | null;
  posted: boolean;
  tone?: 'system' | 'bundled' | 'none';
}

/**
 * The phone's log of rings (T-068), the newest 500, oldest first. Re-planning and ending a cook leave it;
 * only the cap and `clearRings` remove rings.
 */
export interface RingLog {
  rings(): Promise<AlarmRing[]>;
  clearRings(): Promise<void>;
}

/** The phone's alarms as the app wires them: the alarm set, the queue of taps and the ring log. */
export type PhoneAlarms = AlarmService & AlertTapQueue & RingLog;

/** The phone's alarm volume (STREAM_ALARM, the one step alerts ring on, T-105): 0 is muted, `max` the top step. */
export interface AlarmVolume {
  volume: number;
  max: number;
}

export interface PermissionService {
  status(): Promise<AlarmStatus>;
  requestNotifications(): Promise<AlarmStatus>;
  /** `sound` is the phone's sound settings, where the alarm volume is (T-105). */
  openSettings(which: 'exactAlarm' | 'battery' | 'fullScreen' | 'notifications' | 'sound'): Promise<void>;
  /** The alarm volume now, for the low-volume check at Start cook (T-105). */
  alarmVolume(): Promise<AlarmVolume>;
}

export type SecretKey = 'haRefreshToken';

export interface SecretStore {
  get(k: SecretKey): Promise<string | null>;
  set(k: SecretKey, v: string): Promise<void>;
  remove(k: SecretKey): Promise<void>;
}

/** The 0.2.0 (Capacitor) app's saved preferences: one JSON string per key (T-011, imported in T-012). */
export interface LegacyStore {
  /** Empty when the app was never the Capacitor one, or after `retireCapacitorPrefs`. Changes nothing. */
  readCapacitorPrefs(): Record<string, string>;
  /** Only after the import has committed: keeps a copy and empties the original. True if there was data. */
  retireCapacitorPrefs(): boolean;
  /** The 0.2.0 cook history file (`files/history.json`) as text, or null when there is none. */
  readHistoryFile(): string | null;
  /** Only after the import has committed: renames the file to `history.json.imported`. */
  retireHistoryFile(): void;
}

/**
 * The system's date picker, then its time picker, starting from `initial` (epoch ms). Resolves the chosen
 * instant on the minute, or null when either dialog is dismissed.
 */
export type PickDateTime = (initial: number) => Promise<number | null>;

/** A .pitplan handed to the app: its text (and file name when known), or why it could not be read. */
export interface OpenedPlanFile {
  text?: string;
  name?: string;
  error?: string;
}

export interface ShareService {
  sharePlanFile(name: string, text: string): Promise<void>;
  /** Each opened file is handed over once; one that opened the app from cold goes to the first listener. */
  onPlanOpened(fn: (file: OpenedPlanFile) => void): Unsubscribe;
}

export interface AppLinks {
  openExternal(url: string): Promise<void>;
  openAuthSession(url: string, redirect: string): Promise<string | null>;
  onResume(fn: () => void): Unsubscribe;
}

/**
 * Google Play Billing for the one Pit Planner Pro product (T-110; the native module is T-111, iOS later behind
 * the same interface). No call rejects: a failure is an answer.
 */
export interface BillingService {
  /** Play's formatted price ("$4.99"), or null when Play cannot be reached or the product is missing. */
  price(): Promise<string | null>;
  /** Start the purchase on Play's own sheet. `unavailable`: Play cannot be reached or has no product. */
  buy(): Promise<'purchased' | 'pending' | 'canceled' | 'unavailable' | 'error'>;
  /**
   * What this Google account owns. `pending`: a purchase Play has not finished. `none`: Play said for certain
   * that nothing is owned. `unknown`: Play gave no answer (offline, an error).
   */
  owned(): Promise<'owned' | 'pending' | 'none' | 'unknown'>;
  /** Open Play's redeem page for a promo code. */
  redeem(): Promise<void>;
  /** Fires when a purchase changes outside a call, for example a redeemed code or a pending one finishing. */
  onChange(fn: () => void): Unsubscribe;
}

/**
 * An anonymous GET that reads JSON (the update check): no cookies or credentials, only the headers given.
 * Rejects when there is no answer (offline, timeout); `json` is null when the answer is not ok.
 */
export type GetJson = (url: string, headers: Record<string, string>) => Promise<{ ok: boolean; json: unknown }>;

/** What "Send to developer" says about the app and the phone (T-065). Nothing that names the person. */
export interface DeviceFacts {
  appVersion: string;
  /** Android versionCode; null when the build does not say. */
  build: number | null;
  /** Android release, e.g. "16". */
  androidVersion: string;
  apiLevel: number | null;
  model: string;
  /** The system font size as a scale: 1 is the default, 1.3 is 130%. */
  fontScale: number;
  /** IANA name, e.g. "America/Chicago". */
  timeZone: string;
}
export type ReadDeviceFacts = () => DeviceFacts;

/**
 * Open the share sheet with one text file for the developer. `recipient` is the address offered when the
 * tester picks an email app (Android: `modules/pit-share` sendFile); an implementation that cannot pass it
 * on still shows it in the sheet's title.
 */
export type ShareReport = (name: string, text: string, recipient: string) => Promise<void>;

/** Hand one text file to the share sheet (T-036: Gear's Export my data). Rejects when it was not shared. */
export type ShareFile = (name: string, text: string) => Promise<void>;

/**
 * A file picked in the system file picker, read as text (T-036: Gear's Restore from a file). `canceled`: the
 * user backed out. `tooBig`: over the cap, refused before it was read when the picker reports a size.
 * `unreadable`: the picker or the read failed.
 */
export type PickedFile = { text: string } | { canceled: true } | { error: 'tooBig' | 'unreadable' };

/** Open the system file picker for one file and read it, refusing a file over `maxChars`. Never rejects. */
export type PickTextFile = (maxChars: number) => Promise<PickedFile>;

/** Put plain text on the phone's clipboard (T-065: the developer's address). Rejects when it was not copied. */
export type CopyText = (text: string) => Promise<void>;

/** Errors nothing caught (the app is about to show its crash). The handler that was there still runs. */
export type OnUncaughtError = (fn: (error: unknown, fatal: boolean) => void) => Unsubscribe;

/**
 * Everything Start cook needs. Missing items block it until fixed or acknowledged (failure mode 9).
 * `fullScreen` is left out on purpose (Jason, 2026-11-20): with it off a step still rings.
 */
export const allGranted = (s: AlarmStatus) => s.notifications && s.exactAlarms && s.batteryUnrestricted;
