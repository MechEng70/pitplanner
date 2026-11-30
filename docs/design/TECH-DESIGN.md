# Pit Planner: technical design

Status: 2026-11-12, plan for the stack change (approved by Jason 2026-11-12). The app moves from Capacitor + Preact
(WebView; releases 0.1.0 and 0.2.0) to Expo + React Native. 0.2.0 is on Jason's and friends' phones; 0.3.0 is
the first Expo release and must upgrade it in place.

Companion documents: [TASKS.md](TASKS.md) (one entry per task), [WBS.md](WBS.md) (phases, critical path),
[SECURITY-EXCEPTIONS.md](SECURITY-EXCEPTIONS.md).

Read order for a fresh session: `CLAUDE.md` (rules and quality gate), `SPEC.md` (what the app does), this file
(how it is built), then your task in `TASKS.md`. `docs/HANDOFF.md` is the running log; `docs/HA-INTEGRATION.md`
is the Home Assistant plan. Where this file and SPEC.md disagree on behavior, SPEC.md wins; on structure, this
file wins. Fix the other document in the same task. SPEC.md section 2 (Architecture) and the Capacitor
mentions in CLAUDE.md are rewritten to match this file in T-002.

---

## 1. Stack

| Concern | Choice | Notes |
|---|---|---|
| App framework | Expo SDK 58 (current at planning: `expo` 58.0.x), React Native 0.88, TypeScript | Development builds (`npx expo run:android`, `expo-dev-client`), never Expo Go. New Architecture (default). Pinned in T-002: `expo` ~58.0.24, `react-native` 0.88.1, `react` 19.3.0, `expo-router` ~58.0.31; SDK upgrades are their own tasks. |
| Navigation | Expo Router (file-based, `app/`) | Tabs: Plan, Cook, Gear. Setup as a stack shown on first run. Sheets as kit components. |
| Styling | NativeWind 4.2 (Tailwind classes) | Theme from the design tokens (section 8). Dark only. |
| Components | React Native Reusables (shadcn-style source copied into `src/components/ui/`, built on `@rn-primitives`) | Themed to the mockups; we own the copied code. |
| Storage | `expo-sqlite` | One database `pitplanner.db`; versioned migrations from day one (section 5). |
| Secrets | `expo-secure-store` | Android Keystore-backed. HA refresh token only. |
| Files and sharing | `expo-file-system`, `expo-sharing`, intent filters via config plugin | `.pitplan` export and open. |
| Fonts | `expo-font` + Roboto (`@expo-google-fonts/roboto`) | Bundled. |
| Date and time | `@react-native-community/datetimepicker` 9.2 (added in T-017), only in `src/platform/dateTime.ts` | Android's own date dialog, then its time dialog (`PickDateTime`); what 0.2.0's `datetime-local` input opened. Dark through the app theme; no config plugin. |
| Native code | Expo Modules API (Kotlin) in `modules/` | `pit-alarms` (setAlarmClock, receivers, notifications), `pit-legacy` (one-time read of 0.2.0 data), `pit-share` (an opened `.pitplan`, read with a 256 KB cap; `sendFile`, which hands one file from the app's own cache or files folder to the share sheet with the recipient and subject filled in, T-065), `pit-billing` (Google Play Billing for the one-time product `pitplanner_pro`, T-111; section 4). iOS implementations later behind the same TS interfaces. |
| Engine | `engine/` pure TypeScript, unchanged | Runs in Metro and in `node --test`. |
| Build | Continuous Native Generation: `npx expo prebuild` generates `android/`; local Gradle signed release | No EAS. `android/` is generated and git-ignored; native config lives in `app.config.ts`, `plugins/` and `modules/`. |
| Server | none | No backend and no Redis: there is no server to run it on, and Redis does not run on a phone. All data is on the phone; Home Assistant is the user's own server and optional. |

## 2. Repository layout (target after T-002)

```
app/                    Expo Router routes: (tabs)/plan, (tabs)/cook, (tabs)/gear, setup/
src/
  components/ui/        React Native Reusables components (copied, themed)
  components/kit/       Pit Planner kit on top: Num, Stepper, Chips, Tile, ResultCard, Lanes, Sheet, ...
  screens/              screen bodies used by routes (routes stay thin; screens are tested)
  lib/                  app logic; pure helpers keep today's paths and exports (rule 3)
  db/                   SQLite: Db interface, migrations/, repositories, legacy import
  platform/             TS interfaces + Expo implementations (alarms, share, links, secrets)
  theme/                tokens.ts, fonts
modules/
  pit-alarms/           Expo module: alarm scheduler, receivers, notifications (+ JUnit tests)
  pit-legacy/           Expo module: reads the 0.2.0 Capacitor SharedPreferences once (+ JUnit tests)
  pit-share/            Expo module: the file of a VIEW/SEND intent, read with a 256 KB cap; sendFile (T-065) (+ JUnit tests)
  pit-billing/          Expo module: Google Play Billing for the one product pitplanner_pro (T-111) (+ JUnit tests)
plugins/                config plugins: release signing, intent filters, network security config
engine/  data/          unchanged
legacy/                 the Capacitor app (old src/ UI, android/ sources, capacitor.config.ts, vite config,
                        WebView device scripts) as reference until parity; not built, linted or tested;
                        deleted after 0.3.0 ships (T-039)
tools/                  check.sh, release scripts, device/ (Maestro + adb device tests)
```

The Capacitor build stays reproducible from tag `v0.2.0` (created in T-002 on commit `e86d930`, the commit the
0.2.0 APK was built from). A 0.2.x hotfix, if ever needed, is built on a branch from that tag, the only
exception to "commit on main".

## 3. Layers and dependency rules

| Layer | Path | May import | Must not import |
|---|---|---|---|
| Rules data | `data/*.json` | nothing | n/a |
| Engine | `engine/` | `engine/*` | React, React Native, Expo, `src/*`, clock, storage, network |
| App logic | `src/lib/` | engine, `src/db` and `src/platform` interfaces | React Native UI, `expo-*` directly |
| Storage | `src/db/` | engine types, its `Db` interface | screens; `expo-sqlite` only in `src/db/expoDb.ts` |
| Platform | `src/platform/` | `expo-*`, `modules/*` JS APIs | screens, app state |
| UI | `app/`, `src/screens/`, `src/components/` | `src/lib`, engine pure helpers, platform via hooks | `expo-sqlite`, `modules/*` |
| Native | `modules/*/android` | Android SDK, Expo Modules API | JS state (bridge only) |

Rules:
1. **The engine stays pure and is not touched by the port.** Every function takes `now` and `rules` as
   parameters; `engine/*.test.ts` keep running with `node --test`.
2. **Rules are data** (`data/foods.json`, schema `engine/rules.ts`, checked by `engine/rules.test.ts`).
   Food-safety numbers cite a primary source (USDA FSIS page, quoted) in the food's `sources`, starting with
   whole turkey (T-059); `rules.test.ts` checks it.
3. **Pure helpers keep their paths.** `engine/*.test.ts` import `src/lib/cookView.ts`, `finish.ts`,
   `historyView.ts`, `sharedPlan.ts`, `timing.ts`, and types from `cook.ts` and `history.ts` (`update.ts` and its engine test went with T-119). These
   stay at the same paths with the same exports, so the engine tests do not change; only their storage and
   platform imports are swapped (e.g. `history.ts` keeps `CookRecord`, its I/O moves to `src/db`).
4. **Platform access goes through `src/platform/`**; ESLint `no-restricted-imports` enforces it (T-003).
5. **Native holds only what must work with the app dead:** the alarm set, nags, queued notification actions
   (kept until the app acknowledges them, T-079).
6. **Units:** instants epoch ms; temps F; weights lb; convert at display (`engine/units.ts`, `src/lib/format.ts`).

## 4. Platform services

Same interfaces as planned before the stack change; implementations move to Expo.

```ts
// src/platform/types.ts
export interface AlarmService {
  replaceAll(alarms: AlarmSpec[]): Promise<{ scheduled: number; exact: boolean }>;
  cancelAll(): Promise<void>;
  acknowledge(keys: string[]): Promise<void>;
  setQuiet(until: number | null): Promise<void>;
  testAlarm(seconds: number, title?: string, body?: string): Promise<{ at: number; exact: boolean }>;
  scheduled(): Promise<{ alarms: AlarmSpec[]; nags: StoredNag[] }>;
  onFired(fn: (e: AlarmEvent) => void): Unsubscribe;
  onAction(fn: (e: AlarmEvent) => void): Unsubscribe;
}
export interface AlertTapQueue { // T-079: read, then acknowledge once saved
  peekActions(): Promise<QueuedAction[]>; // NotificationAction + a unique id; removes nothing
  ackActions(ids: string[]): Promise<void>; // removes exactly these ids
}
export type PhoneAlarms = AlarmService & AlertTapQueue; // what the store and the debug screen take
export interface PermissionService {
  status(): Promise<AlarmStatus>; // notifications, exactAlarms, batteryUnrestricted, fullScreen
  requestNotifications(): Promise<AlarmStatus>;
  openSettings(which: 'exactAlarm' | 'battery' | 'fullScreen' | 'notifications'): Promise<void>;
}
export interface SecretStore {
  get(k: SecretKey): Promise<string | null>;
  set(k: SecretKey, v: string): Promise<void>;
  remove(k: SecretKey): Promise<void>;
}
export interface ShareService {
  sharePlanFile(name: string, text: string): Promise<void>;
  onPlanOpened(fn: (file: { text?: string; name?: string; error?: string }) => void): Unsubscribe;
}
export interface AppLinks {
  openExternal(url: string): Promise<void>;
  openAuthSession(url: string, redirect: string): Promise<string | null>;
  onResume(fn: () => void): Unsubscribe;
}
```

| Service | Android (Expo) | Test fake | iOS (future, not in scope) |
|---|---|---|---|
| AlarmService, PermissionService | `modules/pit-alarms` (Kotlin port of the 0.2.0 plugin) | records calls | Swift module, same JS API: `UNUserNotificationCenter` time-sensitive alerts, AlarmKit where available; needs a Mac + Xcode and its own alarm review |
| SecretStore | `expo-secure-store` | in-memory | `expo-secure-store` (Keychain), no change |
| Storage (`Db`) | `expo-sqlite` | `better-sqlite3` in Jest | `expo-sqlite`, no change |
| ShareService | Out: `expo-sharing` + `expo-file-system`; the debug file goes out through `modules/pit-share` `sendFile` (T-065: an `ACTION_SEND` chooser with the recipient and subject, one read grant on the one file; falls back to `expo-sharing`). In (T-030): `modules/pit-share` reads the intent's `content://` or `file://` URI with a 256 KB cap (`expo-file-system` cannot see a SEND intent's file or cap a read); intent filters by `plugins/withPitplanIntents` | in-memory | `expo-sharing`; `.pitplan` document type via config plugin |
| File picker (`PickTextFile`, T-036) | `src/platform/pickFile.ts`: `expo-document-picker`, one file of any type copied to the cache, read with `expo-file-system`, the cache copy deleted (only under `Paths.cache`); refuses over the 2,000,000 character cap before reading when the picker or file reports a size, and again on the text length; never rejects (`canceled` / `tooBig` / `unreadable`). The data file goes out through `shareDataFile` (`shareFile.ts`, `application/json`, title "Export my data") | `fakeFilePicker`, `fakeFileShare` | `UIDocumentPickerViewController` through the same package |
| CopyText | `expo-clipboard` (`src/platform/clipboard.ts`, the only import): copies the developer's address on the debug screen (T-065) | `fakeClipboard` | `expo-clipboard` |
| AppLinks | `expo-linking`, `expo-web-browser` (Custom Tab auth session), `AppState` | scripted | same packages |
| BillingService (T-110, T-111) | `modules/pit-billing`: Google Play Billing Library in our own Expo module, no third-party service, no server (below) | scripted (T-110) | StoreKit in a Swift module behind the same JS API |

### pit-billing: Google Play Billing (T-111)

Jason's decision (2026-11-30): Google Play Billing directly, in our own Expo module, Play Billing Library 8 or
later, no third-party service. One product: `pitplanner_pro`, a one-time (non-consumable) product. Nothing
else counts: a purchase of any other product is ignored.

**Library:** `com.android.billingclient:billing:9.1.0` (released 2026-06-18), the newest stable version on
2026-11-30, read that day from developer.android.com (`/google/play/billing/release-notes` and
`/google/play/billing/integrate`) and checked against the classes in the library's own AAR. The plain Java
artifact, not `billing-ktx`. The version is one line in `modules/pit-billing/android/build.gradle`; the code
also type-checks unchanged against 8.3.0 (2025-12-23), the last 8.x. What the 8.x and 9.x API asks for and the
module does: `enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())`
(the no-argument form is gone), `enableAutoServiceReconnection()`, `queryProductDetailsAsync` with a
`QueryProductDetailsResult` (a product Play cannot offer is in its unfetched list, not an error),
`queryPurchasesAsync(QueryPurchasesParams)`, `acknowledgePurchase`. Play moves the minimum library version
every year: before raising it, read the release notes and run the module's tests (`PlayCodeTest` holds our
copy of Play's response codes to the library's).

**JS API** (`modules/pit-billing/src/index.ts`; app code reaches it through `src/platform/`). No function
rejects.

| Call | Resolves |
|---|---|
| `getPrice()` | Play's formatted price ("$4.99"), or `null`: no Play Store, no connection, product not found |
| `buy()` | `'purchased'`, `'pending'`, `'canceled'`, `'unavailable'` or `'error'` (table below). Opens Play's sheet from the current activity |
| `owned()` | `'owned'`, `'pending'`, `'none'`, or `'unknown'` when Play gave no answer. An error is never `'none'`: Pro turns off only on a clear answer |
| `addChangeListener(fn)` | `fn` runs when a purchase of ours changes outside a `buy()` (a promo code redeemed, a pending payment finished). JS then asks `owned()` |

Redeeming a code is not in the module: it is a link to Play's redeem page that JS opens.

**Kotlin, three files.** `Billing.kt` holds every rule in plain Kotlin behind the small `PlayBilling`
interface (no Android class, no library class), so `BillingTest` runs it against a fake Google Play.
`PlayStore.kt` is the only file that touches the library: each call answers with Play's response code and
never throws. `PitBillingModule.kt` passes calls through.

- **Connection:** made at the first call, not at app start. Calls made while it connects share the one
  `startConnection` (a second one while connecting is an error in the library). After the first success the
  library reconnects by itself at the next call (auto service reconnection); a call it cannot serve answers
  `SERVICE_DISCONNECTED`. A failed connection is tried again at the next call. A first connection Play does
  not answer in 15 s is given up as `SERVICE_UNAVAILABLE`, so no call waits forever. Play reports changes
  only while connected, so JS asks `owned()` at start and on resume as well as on the change event.
- **Acknowledgement:** a purchase in state PURCHASED that is not acknowledged is acknowledged at once:
  when Play's sheet closes, when `owned()` or `buy()` sees one, and when a change arrives from outside. Once
  per purchase and app run; a failed acknowledgement is tried again the next time `owned()` sees the
  purchase. Play refunds a purchase that is not acknowledged within three days. A PENDING purchase is never
  acknowledged and never reported as owned or purchased; neither is a purchase in a state we do not know.
- **`buy()`:** asks Play first what the account owns: owned resolves `'purchased'` and pending resolves
  `'pending'`, both without the sheet. Otherwise the product is read and the sheet opens (the offer token of
  a one-time product is taken from the product details by the library). A second `buy()` while a sheet is
  open takes over; the first resolves `'error'`.

| Play's response code | `buy()` | `owned()` | `getPrice()` |
|---|---|---|---|
| `OK` (0) with our product PURCHASED | `'purchased'`, acknowledged | `'owned'`, acknowledged | the price |
| `OK` with our product PENDING | `'pending'` | `'pending'` | |
| `OK` without a purchase of ours | `'error'` (from the sheet) | `'none'` | `null` when the product is not found |
| `USER_CANCELED` (1) | `'canceled'` | `'unknown'` | `null` |
| `ITEM_ALREADY_OWNED` (7) | the purchases are read again: `'purchased'` when Play shows it bought, `'pending'` when pending, `'error'` when Play shows nothing, the row below when that read fails | `'unknown'` | `null` |
| `SERVICE_DISCONNECTED` (-1), `SERVICE_UNAVAILABLE` (2), `SERVICE_TIMEOUT` (-3), `BILLING_UNAVAILABLE` (3, also a phone without the Play Store), `NETWORK_ERROR` (12), `ITEM_UNAVAILABLE` (4), `FEATURE_NOT_SUPPORTED` (-2) | `'unavailable'` | `'unknown'` | `null` |
| `DEVELOPER_ERROR` (5), `ERROR` (6), `ITEM_NOT_OWNED` (8), any code Play adds later, no activity to open the sheet from | `'error'` | `'unknown'` | `null` |
| The product is not found (not in Play Console, or not offered to this account) | `'unavailable'` | | `null` |

**Tests:** `modules/pit-billing/android/src/test` (plain JUnit, no Robolectric): 53 tests for the rules above
with a fake Google Play, and the parity of our response codes and purchase states with the library's. They
run in `tools/test-android.sh` with the other modules (it finds every `modules/*/android/src/test`).
`PlayStore.kt` and `PitBillingModule.kt` have no unit test: they are checked on a phone with license
testing (T-121).

## 5. Data model (SQLite)

Database `pitplanner.db` via `expo-sqlite`. Instants INTEGER epoch ms; temps REAL F; weights REAL lb. JSON
columns hold engine-owned shapes that evolve with the engine (validated and normalized on read).

```sql
-- 0001_init
CREATE TABLE kv (             -- small settings: units, one-time hint flags, plan draft, `pro` (T-110); an old `update` row is ignored
  key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE cookers (        -- gear: one row per cooker the user owns
  id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('smoker','griddle','oven')),
  profile TEXT NOT NULL,      -- JSON SmokerProfile | GriddleProfile | OvenProfile
  position INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE rate_overrides ( -- Cook rates: saved hr/lb at 225F and/or saved total hours, per food
  food_id TEXT PRIMARY KEY, hr_per_lb REAL, total_hours REAL,
  locked INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
CREATE TABLE active_cook (    -- at most one running cook, rewritten on every change
  id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL,  -- JSON ActiveCook
  started_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE cook_history (
  id TEXT PRIMARY KEY, served_at INTEGER NOT NULL, pit_temp_f REAL NOT NULL,
  late_min REAL,              -- minutes after the planned serve; NULL when unknown or ended early
  ended_early INTEGER NOT NULL DEFAULT 0 CHECK (ended_early IN (0, 1)),
                              -- 1: ended before serve (CookRecord.lateMin null); 0 with NULL
                              -- late_min: a record from before lateMin was kept (no status shown)
  notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
  CHECK (ended_early = 0 OR late_min IS NULL));  -- ended early has no lateness
CREATE TABLE cook_history_items (
  id INTEGER PRIMARY KEY, cook_id TEXT NOT NULL REFERENCES cook_history(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, name TEXT NOT NULL, food_id TEXT NOT NULL, method_id TEXT NOT NULL,
  smoker_id TEXT NOT NULL, quantity REAL NOT NULL, pit_temp_f REAL NOT NULL,
  minutes_on_heat REAL NOT NULL, planned_min REAL NOT NULL, actual_min REAL NOT NULL,
  options TEXT,               -- JSON Record<string, string>
  discarded INTEGER NOT NULL DEFAULT 0);
CREATE INDEX cook_history_items_learn ON cook_history_items(food_id, method_id, smoker_id);
```

Mapping from the 0.2.0 model: `gear` -> `cookers`; `settings`, `flags`, `update`, `draft` -> `kv`; `rates`,
`totalHours`, `rateLocks` -> `rate_overrides`; `activeCook` -> `active_cook`; `history.json` (`CookRecord[]`)
-> `cook_history` + `cook_history_items`. `logsOf(records)` becomes a query; `CookRecord` stays the type the
screens and `historyView.ts` use.

**Migrations, versioned from day one:**
- `src/db/migrations/NNNN_name.ts` exports `{ version: N, up(db) }`. The runner reads `PRAGMA user_version`,
  applies every higher migration in order, each in its own transaction, and sets `user_version`. A failed
  migration rolls back and the app shows an error screen with "Export my data", never a silent reset.
- Migrations are frozen (Jason, 2026-11-12): `src/db/migrations/checksums.json` holds each file's SHA-256 and
  `tools/migrations.test.mjs` (in `npm run check`) fails when a migration file changes, is removed or has no
  entry. `npm run migrations:freeze` records a new file and refuses to change an existing entry. Fixes are new
  migrations.
- `PRAGMA foreign_keys = ON` and `journal_mode = WAL` at open. `Db.transaction` nests with SAVEPOINTs: an inner
  step that fails undoes only its own writes.
- Tests (Jest, `better-sqlite3` behind the same `Db` interface): 0 -> latest matches a schema snapshot; for
  every version N, fixture data at N migrates to latest intact; every repository round-trips.
- **Unreadable values are quarantined, never silently lost** (Jason, 2026-11-12). A read never throws and never
  writes: a corrupt value reads as its default. Before a write replaces or deletes a value that cannot be
  read (a `kv` value, a cooker profile, the active cook, a rate, a history item's options), its raw text is
  copied in the same transaction to a `kv` row `quarantine:<origin>:<epoch ms>` holding `{ origin, at, raw }`
  (`src/db/repos/quarantine.ts`). A plan draft that cannot be loaded shows a one-line notice on Plan
  (`state.draftLost`) until the plan is changed.
- Export: `src/db/export.ts` dumps every row of every table as JSON (so it includes the quarantine rows and
  works on a database stuck at an old version). The migration error screen shares it (T-010); Gear > Export
  and import come in T-036.
- Startup: `app/_layout.tsx` calls `openAppDb` (`src/db/appDb.ts`) before any screen. `ok` builds the store
  over the repositories; a failure shows the migration error screen (kit empty state: title, body, Export
  my data, details) with the database left open at its old version. If it cannot be opened at all, Export my
  data shares the database file with its write-ahead log as one tar. Dev builds can force one failing start for the device test
  (`pitplanner://dev/db?fail=1`); release builds never read that flag.

**Can the 0.2.0 data be migrated? Yes.** Same app ID and signing key means Android keeps the app's data
directory across the upgrade. The Capacitor app stored:
- `@capacitor/preferences`: SharedPreferences file `CapacitorStorage` (`shared_prefs/CapacitorStorage.xml`),
  one JSON string per key (`gear`, `settings`, `draft`, `rates`, `totalHours`, `rateLocks`, `activeCook`,
  `flags`, `update`).
- `@capacitor/filesystem` `Directory.Data`: `files/history.json` (the directory Expo calls `documentDirectory`).
- Native alarm state: `AlarmStore` SharedPreferences in device-protected storage.

On first launch of 0.3.0, after migrations, `src/db/legacyImport.ts` runs once (guarded by
`kv.legacy_import`): `modules/pit-legacy` returns the `CapacitorStorage` entries as strings; JS reads
`history.json` with `expo-file-system`; both pass through the existing `normalize`/validation code and are
written to SQLite in one transaction. On success it sets `legacy_import = done` and renames the old files
(`*.imported`, kept until 0.4.0). A running cook is imported and its alarms rescheduled from `plan.events` if
its serve time is in the future; otherwise it is dropped.

**Notice after the import** (one-time kit Sheet, title "Pit Planner has a new look", one sentence, OK; copy
from Jason, 2026-11-13). Everything came over: "Your smokers, cook rates, plan and history came over." A part
failed to parse (the app imports what it can and keeps the originals): "Some of your old settings couldn't be
read. Check Gear before your next cook." Nothing could be read: "Your old data couldn't be brought over. Set up
your smoker in Gear to start." A new install with no 0.2.0 data shows nothing.
Tested on an emulator by installing the real `release/pitplanner-0.2.0.apk`, adding data, then
installing 0.3.0 over it (T-012, T-038).

Old alarms across the upgrade: alarms do not survive an app update (the 0.2.0 receivers already assume this and
reschedule on `MY_PACKAGE_REPLACED`). `pit-alarms` keeps the receiver class names
`io.github.mecheng70.pitplanner.alarms.*` so an in-flight `PendingIntent` still resolves, and the import
reschedules from the imported cook.

## 6. Alarm design (SPEC section 6), as an Expo module

`modules/pit-alarms` ports the 0.2.0 Kotlin (`legacy/android/.../alarms/`: `AlarmScheduler`, `AlarmStore`,
`Notifications`, `Receivers`, `AlarmsPlugin`) to the Expo Modules API. Behavior does not change:

```
plan.events --alarmsFromPlan(plan, now)--> AlarmSpec[] --AlarmService.replaceAll--> AlarmScheduler.replaceAll
   cancel every PendingIntent, then setAlarmClock() per alarm (the system leaves Doze for these)
AlarmReceiver -> Firing.ring: Notifications.build + post (Done / +15 min / Open; full-screen when critical
              or at night), then RingService.ring (inside onReceive)
              -> nag every 10 min, up to 6, then "Cook needs you"
ActionReceiver (Done / +15) -> AlarmStore.queueAction (id) -> app peeks on start/resume/tap -> applies the
              taps not yet applied -> saves the cook with their ids -> ackActions(ids) -> replaceAll
RestoreReceiver: LOCKED_BOOT_COMPLETED, BOOT_COMPLETED, MY_PACKAGE_REPLACED, TIME_SET, TIMEZONE_CHANGED,
                 SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED -> reschedule from AlarmStore
```

- The module's `AndroidManifest.xml` declares the receivers (`exported=false`, `directBootAware=true`) and
  permissions as the 0.2.0 manifest had them (`POST_NOTIFICATIONS`, `USE_EXACT_ALARM`,
  `SCHEDULE_EXACT_ALARM` up to API 32, `RECEIVE_BOOT_COMPLETED`, `USE_FULL_SCREEN_INTENT`, `VIBRATE`), less
  `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, removed for Google Play in T-102 (`openSettings('battery')` opens
  the app's own App info, `SettingsScreens.kt`); merged at prebuild. T-105 adds `FOREGROUND_SERVICE`,
  `FOREGROUND_SERVICE_SYSTEM_EXEMPTED` and `RingService`.
- Ringing (T-105). The alert itself is silent (channel `steps_v2`; `steps_v1` is deleted at the first
  `ensureChannel`). `RingService`, a foreground service (`systemExempted`, allowed with `USE_EXACT_ALARM`;
  `directBootAware`, not exported), takes the step's alert as its foreground notification and plays
  `AlarmSound` for 1 minute: a looping `MediaPlayer` with `USAGE_ALARM`, and a waveform buzz repeating from
  index 0 with alarm usage. The tone comes from `Tone.choose`: the phone's `alarm_alert` only when it is set,
  the phone has been unlocked since boot and the player starts; otherwise the bundled
  `res/raw/alarm_beep.wav` (Bee Timer's generated two 880 Hz beeps). It is started by FIRE, NAG, a +15 min
  ring, a missed step on restore, and test alerts. It stops on Done or +15 (`ActionReceiver`), a swipe
  (`DISMISS` delete intent, ring only; the repeats go on), `acknowledge` (a repeat whose keys are all done),
  `cancelAll`, and the 1-minute cap (`STOP_FOREGROUND_DETACH`: the alert stays). Opening the app does not stop
  it (the overnight full-screen intent opens the app). A second ring plays one tone, brings the newest alert to
  the front and restarts the minute. The receiver logs each ring with tone `none`; the service sets `system`
  or `bundled` once its tone runs. `shortService` was weighed and not used (TASKS T-105). `getAlarmVolume`
  (STREAM_ALARM) and `openSettings('sound')` serve T-105b's low-volume check.
- Events to JS (`onFired`, `onAction`) through the module's event emitter.
- The action queue (T-079). `AlarmStore` holds the Done / +15 taps in device-protected prefs, each with a
  UUID. Receivers queue on the main thread and the module reads on its own, so `queueAction`, `peekActions`
  and `ackActions` each run under one process-wide lock, and each write inside it is a `commit()` (on disk
  before the lock is let go; a receiver can be killed right after `onReceive`). A tap queued by a build before
  ids gets one at its first read, saved. The app (`drainAlerts`, `src/lib/store.tsx`) peeks, applies the taps
  whose ids the cook has not had (`src/lib/alertTaps.ts`), saves the cook with those ids in `appliedTaps` (the
  newest 50, in `active_cook.data`, no migration), and only then acknowledges every id it read. A failed save
  acknowledges nothing; a tap read twice (the app died between the save and the acknowledge) is skipped by id.
  Taps with no cook running, or that change nothing, are acknowledged and dropped, as before.
- New in the port: `setQuiet(until)` so Quiet also defers native nags (the known gap in 0.2.0). The window's
  end is stored natively (`AlarmStore.quietUntil`); repeats due inside it move to its end, a repeat that
  fires inside it is held without counting, and `setQuiet(null)` brings held repeats back to one interval
  from now (`Quiet.kt`). Ending the cook clears it.
- One notification owner: the module posts every step notification and requests `POST_NOTIFICATIONS` itself.
  `expo-notifications` and Notifee are not used (their schedulers do not use `setAlarmClock`).
- Invariants, each with a test: replace the whole set, never patch; stable step keys; notifications stay until
  handled; rings with the app dead after a locked reboot; time steps app-only, temperature events HA-only;
  missing permission blocks Start cook and shows the red banner.
- iOS: a future Swift implementation of the same `AlarmService`; out of scope.

## 7. Live-cook state machine

Behavior unchanged. `ActiveCook` (type exported from `src/lib/cook.ts`) is stored in `active_cook`. T-020
extracts the states into a new pure file `engine/cookState.ts` (existing engine files and tests untouched).

| State | Condition | Allowed actions | Alarm effect |
|---|---|---|---|
| Planning | no active cook | edit plan, Start cook | none |
| Cooking | cook, `pitDownAt == null` | Done, +15, Not yet, Running behind/ahead, Quiet, Pit went out, Start over, End cook | full set from `plan.events` |
| Cooking + Quiet | `quietUntil > now` | same | steps and nags inside the window held to its end; one summary |
| Cooking + overdue | pending step `dueAt < now` | Done (asks keep or move serve if off by >= 5 min) | nag every 10 min |
| PitDown | `pitDownAt != null` | Back up to temp, End cook | smoker steps held; `pitOutage` adds downtime + 15 min |
| Finishing | End cook | Save (logs to history), Discard | cancel all |

Every change: write `active_cook`, then `replaceAll` from the new plan. Scheduled times round to 5 min; actual
times stay exact. Changes made without asking keep serve only if every food keeps its minimum rest
(`holdsCover`).

## 8. UI, theme and text size

- **Source of truth:** mockup PNGs `docs/mockups/*.png` and sources `docs/mockups/source/*.dc.html`. Their
  token values were extracted into the Capacitor kit (`legacy/src/ui/ui.css`) and, since T-004, live in
  `src/theme/tokens.ts` (colors, type scale with line heights, radii, font): the only place values are
  defined. `tokens.test.ts` checks them against `ui.css` until T-039. Dark only; Roboto; one ember accent;
  griddle blue.
- **How the tokens reach the screens (T-004):**
  - Colors and radii: `tailwind.config.js` builds the NativeWind theme from the tokens and replaces Tailwind's
    palette, so only token colors exist as classes (`bg-surface`, `text-ink-2`, `bg-ember-container`,
    `rounded-card`). The shadcn names Reusables components use (`background`, `primary`, `muted`, `accent`,
    `border`, ...) are aliases of the same tokens; our ember is `ember` / `primary`, and Reusables' `accent` is
    the subtle pressed surface. ESLint bans color literals and inline styles in components.
  - Type: the `Text` component (`src/components/ui/text.tsx`) applies family, size, weight and line height
    as a style computed from the tokens (`textStyle`), not as classes: it follows the system font scale,
    containers set defaults through `TextContext` (a button's label), and Jest can assert it. Color is a
    class (`tone`).
  - Font: Roboto 400/500/700 from `@expo-google-fonts/roboto`, registered natively as one Android font family
    by the `expo-font` config plugin (`app.config.ts`), so `fontWeight` picks the file and nothing loads at
    startup.
  - Navigation colors: `src/theme/navTheme.ts`. `app.config.ts` reads the background color from the tokens.
  - `cn()` (`src/lib/utils.ts`) uses tailwind-merge 2 (the Tailwind 3 line) taught the token type scale.
  - Reusables CLI: with `cssVariables: false` it inlines `oklch()` literals, so each component it adds is
    rewritten onto the token classes (done for `text` and `button`; the rest in T-005).
- **Components:** Reusables primitives (Button, Text, Switch, Checkbox, RadioGroup, Dialog, Select,
  Separator), themed; the Pit Planner kit on top (Num, Stepper, Chips, Tile/Tiles, ResultCard, InfoBox, Banner,
  ListRow, StatusRow, Lanes chart on `react-native-svg`, Sheet). Screens use the kit only, no one-off styles.
- **Bottom sheets (D-4, decided in T-005):** the kit `Sheet` on React Native `Modal`
  (`src/components/kit/sheet.tsx`): scrim fade and slide-up on the native driver (honors reduce motion),
  Close, scrim tap and Android back (the system sends it to the top `Modal`, so stacked sheets close top
  first), `useSheet().close(after)`. The footer floats over the scroll area behind a fade and the
  content gets its measured height as bottom padding (the 0.2.0 ScrollWithFooter rule, `FooterScroll`).
  Nothing may half-show behind a pinned button (Jason, 2026-11-13): the fade is 32 dp (`FOOT_FADE`), solid
  for its last 8 dp, and the padding includes it, so at the end of the list nothing is dimmed. Without a
  footer the fade at the end is as tall as the space under the content (16 dp).
  Keyboard (Jason's D-4 condition, T-006): edge-to-edge, Android does not resize a `Modal` window for the
  keyboard, so the sheet lifts itself by the keyboard height and gets that much shorter; `FooterScroll`
  scrolls a focused field above the footer (`InputField` asks on focus, and again when the view resizes).
  Device test `sheet-keyboard` passes at 115% and 130%.
- **Kit (T-005):** `src/components/kit` (index re-exports `Text` and `Button` from `src/components/ui`).
  `Num` is a `Text` with tabular digits whose spaces become no-break spaces (CSS `nowrap`); it does not
  accept `numberOfLines`, `clamp`, `adjustsFontSizeToFit`, `ellipsizeMode`, `maxFontSizeMultiplier` or
  `allowFontScaling`, and the ESLint rule `pitplanner/num-text-size` (`eslint-rules/`) also rejects them on
  any element around a `Num`. A `Text` passes its type and tone to `Text` nested in it, so a `Num` in a
  sentence matches it. Icons (`react-native-svg`) take their container's color through `IconColor` like CSS
  `currentColor`. Status container colors ui.css writes as literals are `statusColors` in the tokens.
  Containers (radiogroup, group) are not accessibility elements, so TalkBack reaches each option; tests find
  them by label. Gallery: `pitplanner://dev/kit` (dev builds).
- **Spacing:** NativeWind inlines `rem` at 14 dp by default; `metro.config.cjs` sets `inlineRem: 16`, so
  Tailwind spacing classes are their nominal dp (`p-4` = 16). Regression test `src/theme/spacing.test.ts`.
- **Text size rule (Jason):** follow the system font scale (React Native's `allowFontScaling` default; no
  `maxFontSizeMultiplier` caps on content). Times, temps, weights and countdowns (`<Num>`) never truncate,
  shrink (`adjustsFontSizeToFit` is banned) or ellipsize at any scale; only secondary text may use
  `numberOfLines`. Layouts wrap instead. Checked at 100/115/130% on the phone in every UI task (Maestro +
  screencap) and by an ESLint rule that forbids `numberOfLines`/`adjustsFontSizeToFit` on `Num`.
- **Look:** a stock Android app (Material 3 patterns), not a web page: `android_ripple` on pressables, Android
  back closes the top sheet first, edge-to-edge with correct insets.

## 9. Home Assistant (v2)

Plan of record `docs/HA-INTEGRATION.md`, survey `docs/ha-entities.md`. Changes from the stack switch:
- Refresh token in `expo-secure-store` (no custom Keystore plugin). Access token in memory only.
- Login: `expo-web-browser` `openAuthSessionAsync` (Custom Tab) with redirect `pitplanner://auth-callback`;
  scheme in `app.config.ts` (`scheme: 'pitplanner'`). `client_id` page on GitHub Pages as planned.
- WebSocket: React Native's built-in `WebSocket`; REST via `fetch`. Network code in `src/lib/ha/`; pure logic in
  a new `engine/probe.ts`.
- LAN cleartext only per host, through a network security config written by a config plugin.

## 10. Security

| Asset | Rule |
|---|---|
| Release signing key `~/keys/pitplanner.jks` | The same key as 0.1.0/0.2.0 (required for the in-place upgrade). Never in the repo. `plugins/withReleaseSigning` reads a git-ignored `keystore.properties` at the repo root (moved from `android/`, which is now generated) at prebuild. The release script checks cert SHA-256 `b6c32d12...0a29`. |
| HA refresh token (0.4.0) | `expo-secure-store` only; never in SQLite, logs, `.pitplan`, crash text or the repo. Requirement (Jason, 2026-11-16): the HA token store is excluded from backups (cloud backup and device-to-device transfer). The backup rules below only include, so a store they do not name is left out; when `expo-secure-store` is added (T-045), check that its own config plugin does not replace `plugins/withBackupRules` and that the merged manifest still points at `@xml/pitplanner_backup_rules` and `@xml/pitplanner_data_extraction_rules`. |
| SQLite database | App-private; no secrets. Android backup stays on for it (cook history matters), with explicit rules (`plugins/backupRules.ts`, T-035): only `files/SQLite/` (the database) and the 0.2.0 data (`CapacitorStorage` prefs, `files/history.json` and their `.imported` copies) are backed up. Left out: the device-protected alarm store `pit_alarms`/`pit_alarms_meta` (a copy of the running cook, set again from the database at every start; restored on a new phone it would ring old alarms as missed), caches, dev-build files. `expo-secure-store` is not in the build yet (0.3.0 stores no secret). |
| `.pitplan` import | Untrusted: 256 KB cap, validated by `src/lib/sharedPlan.ts`, numbers clamped (quantity, rest, pit temp 150-700F), serve date 2000-2099 or the file is damaged, unknown foods dropped; the serve date offered is one computation, not a loop (T-035). Only the URI the intent carries is opened, never one inside the app's own storage or providers (`OpenedPlan.ownStorage`, T-035). |
| Network | HTTPS only for remote HA. The app's own code makes no network request: the GitHub update check is gone (T-119, 2026-11-30; `src/lib/update.ts`, `updateWiring.ts` and `src/platform/http.ts` are deleted, and 0.2.0's saved update link is no longer imported). Google's Play Billing Library, inside `modules/pit-billing`, talks to Google Play for the purchase and carries Google's own reporting (`datatransport`, log source `PLAY_BILLING_LIBRARY`); what that sends was not examined. |
| Exported components | Main activity only (launcher, `.pitplan` VIEW/SEND, `pitplanner://`); receivers `exported=false`. The link filter has the schemes `pitplanner` and `exp+pitplanner` (the second from expo-dev-client's config plugin, in the release too) with categories DEFAULT and BROWSABLE, so a web page can open either. In a release build every route a link reaches is gated or harmless (T-035 security pass, finding 7: left as it is). The `.pitplan` filters (`plugins/pitplanIntents.ts`): VIEW of `content://`/`file://` typed JSON, octet-stream or x-pitplan; VIEW of a path ending `.pitplan`; SEND of those three types. Category DEFAULT only, no BROWSABLE. |
| Permissions | Release: `INTERNET` (the app's own manifest still declares it; nothing of ours uses it since T-119, but the billing library's dependency `transport-backend-cct` declares it and `ACCESS_NETWORK_STATE` too, so removing ours would not take it out of the release, and by Jason's rule of 2026-11-30 it then stays), and from `modules/pit-alarms` `POST_NOTIFICATIONS`, `USE_EXACT_ALARM`, `SCHEDULE_EXACT_ALARM` (API 32 and lower), `RECEIVE_BOOT_COMPLETED`, `USE_FULL_SCREEN_INTENT`, `VIBRATE`, `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_SYSTEM_EXEMPTED` (T-105: `RingService`, type `systemExempted`, allowed with `USE_EXACT_ALARM`; Play Console asks for a foreground service declaration for it) (`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` was removed in T-102: Google Play allows it for a few app types only, and `tools/release.sh --verify` refuses a bundle that asks for it); androidx's own signature permission `<app id>.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Blocked in `app.config.ts` (`blockedPermissions`, T-035): `READ/WRITE_EXTERNAL_STORAGE` (both variants, never used) and `SYSTEM_ALERT_WINDOW` (release only; React Native's dev tools use it in the dev build). `tools/manifest.test.mjs` checks the app manifest. From `modules/pit-billing` (T-111), through the Play Billing Library 9.1.0, read from the AARs on 2026-11-30 (not yet from a merged manifest; check the bundle's list at the first build with the module): `com.android.vending.BILLING` (the library's own manifest; Play offers in-app products only after it has seen this permission in an upload); `INTERNET` and `ACCESS_NETWORK_STATE` from the library's dependency `com.google.android.datatransport:transport-backend-cct:3.1.8`, and `ACCESS_NETWORK_STATE` again from `transport-runtime:3.1.8`. The library's other dependencies (`play-services-base`, `-basement`, `-tasks`, `-location` 19.0.0 and its `play-services-places-placereport`, `transport-api`) declare no permission; no location permission comes in. So `ACCESS_NETWORK_STATE` is new with billing, and taking our own `INTERNET` line out (the Pro plan, question 11) does not take `INTERNET` out of the bundle: the billing library brings it back unless `app.config.ts` blocks it, and billing with it blocked has not been tried. Open, Jason's decision. |
| Purchases (`modules/pit-billing`, T-111) | Google Play does the paying; the app never sees a card or an account. The module stores nothing: no file, no preference, no database row. The purchase token stays in the native module's memory and is used for one thing, acknowledging the purchase: it is never handed to JS, logged or written (`PlayPurchase.toString` leaves it out, and a test reads every log line for it). The order id, the signature and the account identifiers are never read. Logged (logcat, tag `PitBilling`): the call, its result and Play's response code, nothing else. No network code of our own and no server: the library talks to the Play Store app on the phone. No receipt check on a server, by decision (the Pro plan, 2026-11-30): a patched APK can pretend to be Pro. What the library adds to the app besides its permissions (above): two activities that are not exported (`ProxyBillingActivity`, `ProxyBillingActivityV2`), a `<queries>` entry for Play's billing service, and from `datatransport` two services and a receiver, none exported. The library's own classes use `datatransport` (log source `PLAY_BILLING_LIBRARY`, destination CCT): it reports to Google by itself, over the network. What it sends was not examined; it matters for the store listing's wording and the Data safety form (T-120). |
| Tool tokens | Snyk and GitHub tokens from the user's own CLI config only. |
| Static checks | Semgrep + Snyk in `npm run check`; exceptions only via `SECURITY-EXCEPTIONS.md`. |

## 11. Quality gate and test strategy

`npm run check` (`tools/check.sh`) runs in order and stops at the first failure. Same six steps; tools change
where the stack does:

1. **Prettier** write, then check (TS/TSX/JS/JSON/CSS; markdown, `data/`, `docs/`, `legacy/` and generated
   `android/` excluded).
2. **ESLint**, zero warnings (`eslint.config.js`): `eslint-config-expo` (flat: React, React Hooks, import, Expo)
   + `typescript-eslint` recommended + `eslint-plugin-react-native` (`no-color-literals` and `no-inline-styles`
   enforce theme tokens; `no-raw-text`, `no-unused-styles`, `split-platform-components`), and the section 3
   layer rules as `no-restricted-imports` per path (plus no clock, network or storage in `engine/`). The local
   rule for `Num` text size comes with the kit (T-005).
3. **Typecheck** `tsc --noEmit`, TypeScript 6.0.3 (D-2).
4. **Tests** `npm run test:all`:
   - engine: `node --test engine/*.test.ts` (unchanged);
   - gate self-test: `node --test tools/*.test.mjs`: every layer rule fires on a virtual file (ESLint
     `lintText`), a lint error fails `eslint --max-warnings 0`, and planted secrets (Stripe, GitHub, PEM key,
     built at runtime in a temp dir outside the repo) fail `tools/semgrep.sh`;
   - app logic, repositories, migrations, UI: Jest (`jest-expo`, `jest.setup.ts` mocks safe-area insets and
     fonts) + React Native Testing Library; SQLite code against `better-sqlite3`;
   - native: JUnit (+ Robolectric) in `modules/*/android/src/test`, run by `tools/test-android.sh` as
     `:<project>:testDebugUnitTest` in the prebuilt `android/` (project names from Expo autolinking). Running
     since 2026-11-12 with a placeholder test in `modules/pit-alarms`; a failing test fails the step.
   Before step 4, `tools/prebuild-if-stale.sh` runs `npx expo prebuild --platform android --no-install` when
   `android/` is missing or any file in `app.config.ts`, `src/theme/tokens.ts`, `package.json`,
   `package-lock.json`, `plugins/`, `modules/` or `assets/` is newer than the stamp `android/.prebuild-stamp`
   (Gradle output in `modules/` ignored; `tools/prebuild.test.mjs`).
5. **Semgrep** (`tools/semgrep.sh`): `p/typescript p/kotlin p/secrets r/generic.secrets` (the last adds GitHub
   tokens, which `p/secrets` misses), ERROR severity, `--no-git-ignore`, over the whole repo minus
   `.semgrepignore`: generated `android/`, module build output, `legacy/`, `reference/`, `docs/` (SE-002). The
   rulesets are cached as YAML in `~/.cache/pitplanner/semgrep-rules/` (outside the repo: Semgrep's rules
   license, public repo) and refreshed when older than 7 days, best effort (`npm run semgrep:update` forces it).
   The scan reads only the cache, so steps 1-5 work offline; Snyk (step 6) needs the network.
6. **Snyk** `snyk test --all-projects --severity-threshold=high` (npm + the prebuilt `android/` Gradle
   projects, our modules included as `android/` subprojects; `modules/` is excluded from standalone discovery
   because a module's `build.gradle` has no wrapper and cannot run alone; Gradle scope per SE-001; npm
   dev-tooling ignores per SE-003; `tools/snyk.sh` also fails if Snyk skips a project or tests fewer than
   exist: every `package-lock.json` plus every Gradle project `gradlew projects` lists, checked by
   `tools/snyk-coverage.mjs`, regression test `tools/snyk.test.mjs`), then `snyk code test
   --severity-threshold=high`. If the Gradle part fails, run `cd android && ./gradlew assembleDebug` once and
   retry.

A warm run takes 1 to 2.5 minutes: Snyk 40-105 s (cloud scan, varies with the network), native tests about
20 s, the rest about 15 s. Before the rule cache, Semgrep fetched its rules from
semgrep.dev on every run: 503s and slow responses stretched the tests step from 9 s to 42 s once, and with the
registry unreachable a scan took 97 s and failed.

`npm run snyk:monitor` runs after a release or a push to main (not in the gate).

| Level | Tool | Where |
|---|---|---|
| Engine | node:test | `engine/*.test.ts` (unchanged) |
| App logic, repositories, migrations | Jest + `better-sqlite3` | `src/**/*.test.ts` |
| UI components and screens | Jest + React Native Testing Library | `src/**/*.test.tsx` |
| Native | JUnit, Robolectric | `modules/*/android/src/test/` |
| Device | `npm run device`: Maestro taps by label, `uiautomator dump` checks, adb screencap at 115/130%, heads-up banners off, device log cleared and kept only (app lines, redacted) on failure (`tools/device/README.md`). Default target: the test emulator (API 36, 360x792 dp, `tools/device/avd.sh`); Jason's phone (`--phone`) only for tests marked **Real phone** in TASKS | dev build `io.github.mecheng70.pitplanner.debug` |
| Regression | any level | one per fixed bug, failing first |

The Playwright-over-CDP device scripts only work with the WebView; they move to `legacy/` and are replaced by
Maestro flows (T-006). The alarm device tests (Doze, locked reboot) are re-run on the Expo build (T-016)
following `docs/alarm-testing.md`. The Vitest tests from the Capacitor UI move to `legacy/` with it; the
behaviors they cover (e.g. Food details timing) are re-tested in Jest when each screen is ported.

## 12. Build and release

- **Variants** in `app.config.ts` by `APP_VARIANT`: `development` -> `io.github.mecheng70.pitplanner.debug`,
  "Pit Planner dev" (installs beside the release, own data); `production` -> `io.github.mecheng70.pitplanner`,
  "Pit Planner". The app ID is permanent.
- **Version:** `package.json` `version` -> `expo.version`; `android.versionCode = (major*10000 + minor*100 +
  patch) * 1000 + stage` (`plugins/version.ts`). Stage: alpha.N = N, beta.N = 300 + N, rc.N = 600 + N, final
  release = 999; N is 1 to 299, minor and patch under 100, major up to 209 (Android's limit is 2100000000).
  Example: 0.3.0-alpha.1 300001 < 0.3.0-beta.1 300301 < 0.3.0-rc.1 300601 < 0.3.0 300999 < 0.3.1-alpha.1
  301001. A prerelease always sorts below its final release and every version above the one before; 0.1.0
  (100) and 0.2.0 (200) shipped under the old scheme and are below all of it, so 0.2.0 upgrades in place.
- **Release (local, no EAS):**
  1. All tasks for the release done; `git status` clean on `main`; `npm run check` passes.
  2. Bump `package.json` version (0.3.0 for the first Expo release).
  3. `npm run release`: stops the test emulator (memory), `npm run check`, `APP_VARIANT=production
     APP_VERSION=<version> npx expo prebuild --platform android --clean`, then `cd android && ./gradlew
     assembleRelease` with the same two variables (signing from `plugins/withReleaseSigning`; expo-constants
     writes the embedded `assets/app.config`, which `Constants.expoConfig` reads, during this build: T-035
     finding 1), then verify the cert SHA-256 with `apksigner`, versionCode/versionName, and the embedded app
     config's version, versionCode, app ID and variant (`tools/release-app-config.mjs`) ->
     `release/pitplanner-<version>.apk`. It regenerates the development `android/` on exit. `--version
     x.y.z-alpha.N` builds an internal prerelease; `--dry-run` prints the steps; `--verify <apk>` checks an APK.
  4. Upgrade test on an emulator: install `release/pitplanner-0.2.0.apk`, add data, install the new APK over
     it, check the import (by hand in T-038; a Maestro flow after that).
  5. Commit the version bump; tag `v<version>`; push `main` and the tag (Jason approves).
  6. `gh release create v<version> <apk> --notes-file docs/release-notes/<version>.md` with the SHA-256
     (`--prerelease` for betas). Google Drive mirror optional (D-1).
  7. `npm run snyk:monitor`.
  8. Check the in-app update row on a phone on the previous version; update `docs/HANDOFF.md`.

## 13. Open decisions and risks

| ID | Decision or risk | Recommendation |
|---|---|---|
| D-1 | Distribution | Decided 2026-11-12: GitHub Releases primary, Google Drive optional mirror. |
| D-2 | TypeScript version | Decided in T-002: TypeScript 6.0.3 (`~6.0.3`, what SDK 58 pins). The `typescript7` alias and the 6/7 split are gone; `npm run typecheck` is `tsc --noEmit` over `tsconfig.json` (extends `expo/tsconfig.base`, adds `strict`, `allowImportingTsExtensions`, `noUnusedLocals`). Metro and `jest-expo` resolve the engine's explicit `.ts` imports with no resolver config, so there is no `metro.config.js` or `babel.config.js` yet (NativeWind adds them in T-004). |
| D-3 | Snyk Gradle scope (SE-001) | Approved: `releaseRuntimeClasspath` only until T-057, deadline 2027-02-01. Re-check after the first prebuild: SDK 58 brings its own AGP, so the findings may change. |
| D-4 | Bottom sheets | Decided in T-005 (2026-11-12): kit Sheet on React Native `Modal`. Confirmed by Jason on the condition that a sheet with a text field and the keyboard open keeps the focused field and the pinned footer visible: passes since T-006 (device test `sheet-keyboard`). `@gorhom/bottom-sheet` 5.2.14 (May 2026) predates RN 0.88, needs `react-native-gesture-handler` as a second native dependency, and gives drag-to-dismiss, which the 0.2.0 sheet never had (its handle is visual only). `Modal` gives parity, native back handling per sheet and plain Jest tests. Revisit only if a screen needs drag or snap points. |
| D-5 | App state | Keep the current pattern (one context store, every change written through repositories); no new state library unless the Cook screen shows re-render cost. |
| D-6 | Port in place vs side by side | In place: the Capacitor app moves to `legacy/` in T-002; the Expo app lives at the root. 0.2.x hotfixes from a branch off tag `v0.2.0`. Friends stay on 0.2.0 until 0.3.0 reaches parity. |
| D-7 | Generated `android/` (CNG) | Yes: no hand edits; everything through `app.config.ts`, config plugins and modules. Keeps Expo SDK upgrades tractable. |
| D-8 | Device test tool | Maestro (YAML flows over adb, works with any RN build); Detox is heavier and needs instrumented builds. Jason installs the Maestro CLI. |
| D-9 | GitHub Pages for the HA `client_id` | Dropped (Jason, 2026-11-16): 0.4.0 uses a pasted long-lived token, so no `client_id` page (`docs/HA-INTEGRATION.md` 8.1). |
| R-1 | NativeWind 4.2 / Reusables vs RN 0.88 and the New Architecture | Closed in T-004 (2026-11-12): NativeWind 4.2.7 (react-native-css-interop 0.2.7, Tailwind 3.4.19) and Reusables (`@rn-primitives/slot` 1.5.2) run on RN 0.88.1 with Fabric on the phone; spike at 115/130% in `docs/fidelity/t004-spike-vs-05.png`. Caveat: the Reusables CLI output needs rewriting onto the tokens (section 8). Fallback, if a later component fails: `StyleSheet` with the same tokens inside that kit component. |
| R-2 | Import from 0.2.0 fails on a friend's phone | Partial import + fresh-start notice; originals kept as `*.imported` until 0.4.0; emulator upgrade test with the real 0.2.0 APK before release. |
| R-3 | Alarm regressions in the port | Port the Kotlin nearly verbatim; JUnit tests first; full device alarm test (Doze, locked reboot) before 0.3.0; Saturday cook (T-037). |
| R-4 | Visual drift from the mockups in a new toolkit | Fidelity screenshots per tab at 115/130% against `docs/mockups/*.png`; Jason approves each tab. |
| R-5 | The port rewrites the whole UI (about 7,500 lines of Preact) | Port tab by tab, reusing the pure `src/lib` helpers; no new features until parity; HA work starts after 0.3.0. |
| R-6 | Losing the signing key | Two off-GitHub backups, checked each release. |

### Ring log (T-068, section 6 addendum)

`RingLog.kt` in `modules/pit-alarms` keeps one record per ring in device-protected prefs (`pit_alarm_rings`),
the newest 500. Each record holds `alarmId`, `keys`, `plannedAt` (the step's `at`, or the repeat's own due
time), `actualAt` (the clock when the receiver ran), `elapsedRealtime`, `repeat`, `last`, `source` (`alarm`,
`restore`, `snooze`), `test`, `idle`, `interactive` and `posted`; no titles or body text. The clocks and
PowerManager are read before the notification is posted; the record is written after the notification and
the next repeat are in place, under one lock with `commit()`, inside a catch, so a failing log never stops
an alert. `replaceAll`, End cook and restore leave it alone. The module adds `getRings` and `clearRings`;
the app reads it through `PhoneAlarms.rings()` and `src/lib/debugReport.ts` adds `rings.records` (ms, ISO,
`lateMs`) or `rings.error`. It is not in the backup rules. `idle` is weak evidence: an alarm-clock alarm
takes the phone out of Doze shortly before it fires.
