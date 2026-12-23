# Pit Planner: tasks

## Versions (Jason, 2026-11-16)

- **0.3.0:** the Expo rebuild, parity with 0.2.0. Its tasks are WBS phases 1 to 10.
- **0.3.x:** reserved for bug fixes.
- **0.3.1-beta.3 (Jason, 2026-11-30): the launch build.** The final 0.3.1 goes to production on Google Play
  from it. Pro and billing (T-110 to T-115, T-117, T-118, T-120, T-121), T-089 and T-108, T-109, the T-099
  wording and the docs moved to Play (T-116), the update check off GitHub (T-119), the APKs off GitHub at
  launch (T-122). Plan: `docs/proposals/2026-11-30-pro-plan.md`.
- **0.3.2 (Jason, 2026-11-30): right after launch.** T-084, T-085, T-088 and the 130% footer layout.
- **0.4.0:** Home Assistant phase 1, T-042 to T-050 (mockups, the client_id page, sign-in, the WebSocket
  client, discovery, Gear, a probe per food, live probe temps).
  **Also in 0.4.0 (Jason, 2026-12-02): the light theme, T-087.** Free; it follows the phone's light or dark
  setting. Custom colors are Pro and come after 0.4.0 (T-127).
- **0.5.0:** fish (T-071), the receiver picks cookers (T-070), Chef iQ probes direct over Bluetooth (T-080;
  Jason, 2026-11-17). The alarm log on the Android side (T-068) was moved into 0.3.0 and is done (merged
  2026-11-16).
- **0.5.0 or later:** T-051 to T-055 (Home Assistant phases 2 to 4).
- Nothing from 0.4.0 or later is started before 0.3.0 ships.

One entry per task, each sized for one session (under a day). Phases, order and the critical path are in
[WBS.md](WBS.md); architecture and rules in [TECH-DESIGN.md](TECH-DESIGN.md).

**Stack change (2026-11-12, plan approved by Jason):** the app is being rebuilt on Expo + React Native
(TECH-DESIGN section 1). T-001 stays as done. Everything from T-002 is renumbered for the new stack; the old
Capacitor-era entries T-002..T-040 are superseded (mapping at the end of this file).

How to work a task (every task; see CLAUDE.md "Quality gate"):
1. Read CLAUDE.md, SPEC.md, TECH-DESIGN.md, `docs/HANDOFF.md`, then this entry. Look at the named mockups in
   `docs/mockups/` (PNG and `source/*.dc.html`) before building a screen; the Capacitor version in `legacy/`
   shows how each screen behaves today.
2. Check the dependencies are done. If not, stop and say so.
3. Write the tests listed (failing first for bug fixes), then the code.
4. Run `npm run check` until it passes. Report its summary.
5. Update the status line here, `docs/HANDOFF.md`, and SPEC.md if behavior changed. Commit on `main` (push
   only when Jason asks).
6. List the device steps for Jason (the "Device testing" field) in the final message.

Status values: `todo`, `in progress`, `done (commit)`, `blocked (reason)`.

Device tests run on the test emulator (`npm run device`, `tools/device/avd.sh`: Android 16, 360x792 dp like
the phone). Jason's phone is used only where a task says **Real phone** (Jason, 2026-11-12): real alarms in
Doze, after a reboot and on the lock screen, OEM battery behavior, Bluetooth and the HA probes, other people's
phones and accounts, and the real cook. Then `npm run device -- --phone` (data backed up and restored).

UI tasks share these acceptance rules (not repeated per task): match the named mockups; theme tokens only;
`Num` values never truncate, shrink or ellipsize at 115% and 130% (Maestro screenshots in `docs/fidelity/`);
Android back closes the top sheet first; copy per CLAUDE.md.

---

## Phase 1: Cook timing fix

### T-001 Close out the cook timing fix (HA-INTEGRATION "Do first")
- **Status:** done (`b524245`); Jason's phone check on 0.2.0 passed 2026-11-12. Engine work; independent of the stack.
- **Goal:** every "Do first" item verifiably met, with screenshots.
- **Files:** `engine/plan.test.ts`, `engine/timing.test.ts`, `src/screens/plan/FoodEdit.test.tsx` (moves to
  `legacy/` in T-002), `docs/fidelity/timing-*.png`, `docs/HANDOFF.md` (checklist table).
- **Depends on:** none.
- **Acceptance:** met: HANDOFF maps items 1-7 to code and tests; 0.75 hr/lb fires 6:20 AM for a 5:00 PM serve;
  nothing clipped at 115/130%.
- **Tests:** done. The Vitest FoodEdit cases are rewritten for React Native in T-019.
- **Device testing (Jason):** on 0.2.0: brisket 12 lb at 0.75 hr/lb with "Use for future" checked; Plan fires
  about 6:20 AM for 5:00 PM; still 0.75 after reopening the next day.

---

## Phase 2: Scaffold and quality gate

### T-002 Expo scaffold; Capacitor app to `legacy/`
- **Status:** done (`a8a8ad6`, close-out in the next commit). Dev build on the phone 2026-11-12: three tabs, Plan
  shows "Fire the smoker at 6:20 AM" (`docs/fidelity/t002-expo-dev-build.png`). SE-003 approved with
  conditions (override tried, ignores kept, expire 2027-02-10).
- **Goal:** an Expo SDK 58 app with Expo Router tabs (Plan, Cook, Gear placeholders) runs as a development
  build on the phone and imports the engine; the Capacitor app is kept as reference.
- **Files:** `package.json`, `app.config.ts`, `app/_layout.tsx`, `app/(tabs)/{_layout,plan,cook,gear}.tsx`,
  `tsconfig.json`, `babel.config.js`, `metro.config.js`, `.gitignore` (`android/`, `ios/`, `.expo/`),
  `legacy/**` (moved: old `src/` UI, `android/` sources, `capacitor.config.ts`, `index.html`, Vite configs,
  `public/`, `tools/device/*.mjs`), `SPEC.md` section 2, `CLAUDE.md` (stack lines), `README.md`.
- **Depends on:** Jason approves this plan (approved 2026-11-12).
- **Approach:**
  1. `git tag v0.2.0 e86d930` (the commit the 0.2.0 APK was built from); push the tag only when Jason says.
  2. `git mv` the Capacitor files into `legacy/` (keep `engine/`, `data/`, `assets/`, `reference/`, `docs/` at
     the root). Pure helpers used by the engine tests (`src/lib/cookView.ts`, `finish.ts`, `historyView.ts`,
     `sharedPlan.ts`, `timing.ts`, `update.ts`, `format.ts`, `rules.ts`, and the types in `cook.ts` and
     `history.ts`) stay in `src/lib/` (TECH-DESIGN section 3 rule 3); their Capacitor imports become interface
     calls filled in by T-009/T-015.
  3. Create the Expo app at the root (template files copied in, not a nested folder): SDK 58, Expo Router,
     TypeScript; `app.config.ts` with `APP_VARIANT` variants (TECH-DESIGN section 12), `scheme: 'pitplanner'`,
     versionCode from `package.json`, icon and splash from `assets/`.
  4. Prove the engine runs in Metro: the Plan placeholder shows the `buildPlan` fire time for the Saturday
     fixture. Fix `.ts` import resolution in Metro/Jest config if needed (D-2), never in `engine/`.
  5. Settle the TypeScript version (D-2) and record it in TECH-DESIGN.
  6. Rewrite SPEC.md section 2 and the CLAUDE.md lines that name Capacitor or Preferences.
- **Acceptance:** `npx expo run:android` installs "Pit Planner dev" (`...pitplanner.debug`) beside the release
  app and shows three tabs and the fire time; `npm run test:engine` unchanged and green; tag exists locally.
- **Tests:** engine suite unchanged; one Jest smoke test rendering the Plan placeholder.
- **Device testing (Jason):** none (Claude installs the dev build).
- **Notes (done 2026-11-12):**
  - Versions: `expo` ~58.0.24, `react-native` 0.88.1, `react` 19.3.0, `expo-router` ~58.0.31, TypeScript ~6.0.3
    (D-2 decided: `typescript7` dropped). Metro and Jest resolve the engine's `.ts` imports with no config, so
    no `metro.config.js` or `babel.config.js` yet (T-004 adds them for NativeWind).
  - Kept in `src/lib/` (copied; the originals stay in `legacy/src/lib/` with the rest of the old UI): the
    listed helpers plus `gear.ts` (pure, used by Setup and Gear). `cook.ts` `syncAlarms(cook, now, alarms,
    units)` now takes an `AlarmService` (`src/platform/types.ts`, TECH-DESIGN section 4) and the display units
    instead of calling the Capacitor plugin and Preferences. `history.ts` keeps `CookRecord` and `logsOf`; its
    file I/O stays in legacy (SQLite in T-009). `share.ts`, `storage.ts`, `store.tsx` and `src/platform/*.ts`
    (Capacitor bridges) are legacy only.
  - Moved whole: `tools/device/` to `legacy/tools/device/` (except `compose.py`, kept for T-006) and
    `tools/release.sh` to `legacy/tools/` (T-007 writes the Expo one).
  - Pulled forward from T-003 so `npm run check` passes now: Capacitor, Preact, Vite and Vitest deps and configs
    removed; minimal ESLint config (`@eslint/js` + typescript-eslint; T-003 adds expo, React Native and layer
    rules); minimal `jest.config.js` (jest-expo, TZ America/New_York for fixtures); `legacy/` and generated
    `android/` excluded from Semgrep/Snyk (SE-002 extended); `tools/test-android.sh` reports no native tests
    until `modules/` has some. T-003 still owns the prebuild step in `check.sh` and running module JUnit.
  - Added `expo-dev-client` (development builds) and `expo-system-ui` (dark root background).
  - The old Capacitor dev copy on the phone was backed up to
    `legacy/tools/device/out/dev-copy-backup-2026-11-12/data.tar` (git-ignored). The Expo dev build has the same
    package ID but a different debug key, so the old dev copy was uninstalled (release app untouched).
  - First Snyk scan of the Expo stack: two high npm findings in dev tooling (`braces` via Metro, `open` via
    dev-middleware), not in the app bundle; ignored path by path in `.snyk`, written up as SE-003.

### T-003 Quality gate on the new stack
- **Status:** done (see `git log --grep T-003`)
- **Goal:** `npm run check` runs all six steps against the Expo app (TECH-DESIGN section 11).
- **Files:** `tools/check.sh`, `tools/test-android.sh`, `eslint.config.js`, `.prettierignore`, `.semgrepignore`,
  `.snyk`, `jest.config.js`, `jest.setup.ts`, `package.json` scripts, `docs/design/SECURITY-EXCEPTIONS.md`
  (SE-002 extended to `legacy/`; SE-001 re-checked after the first prebuild).
- **Depends on:** T-002.
- **Approach:** ESLint flat config: `eslint-config-expo` + typescript-eslint + `eslint-plugin-react-native` +
  `no-restricted-imports` layer rules; Jest with `jest-expo` and React Native Testing Library; `test:all` =
  engine + Jest + Gradle module tests; `check.sh` prebuilds `android/` when missing or stale; Semgrep and Snyk
  paths per TECH-DESIGN; remove Vite, Vitest and Preact deps and configs.
- **Acceptance:** `npm run check` passes; a planted hardcoded secret fails Semgrep; a lint error fails ESLint;
  warm run under 4 minutes.
- **Tests:** the gate itself; a Jest test proving the setup (font and safe-area mocks).
- **Device testing (Jason):** none.
- **Notes (done 2026-11-12):**
  - ESLint: `eslint-config-expo/flat` + typescript-eslint + `eslint-plugin-react-native` (color literals and
    inline styles banned, so the T-002 placeholders now use `StyleSheet`); layer rules per path from TECH-DESIGN
    section 3, plus no `Date.now()`/`new Date()`/`fetch`/`node:*` in `engine/`. The rule caught a real
    violation: `src/lib/cook.test.ts` imported the fixture from `screens/`; the fixture moved to
    `src/lib/fixtures/saturday.ts`. `Num` text-size rule stays with T-005.
  - Gate self-test `tools/gate.test.mjs` (`npm run test:gate`, part of `test:all`): 24 ESLint cases on virtual
    files (nothing written to the repo), the `--max-warnings 0` exit code, and planted Stripe, GitHub and PEM
    secrets in a temp dir outside the repo failing `tools/semgrep.sh`.
  - Semgrep gained `r/generic.secrets`: `p/secrets` alone did not flag a GitHub token. No new findings in the repo.
  - Jest: `jest.setup.ts` (safe-area and `expo-font` mocks); `src/test/jestSetup.test.tsx` fails without it.
    Added `expo-font` (T-004 uses it for Roboto).
  - `tools/prebuild-if-stale.sh` (stamp `android/.prebuild-stamp`) runs before step 4. `tools/test-android.sh`
    gets Gradle project names from Expo autolinking.
  - Follow-ups after review (2026-11-12, before T-004): a placeholder `modules/pit-alarms` (module name only,
    Kotlin package `io.github.mecheng70.pitplanner.alarms`) with one JUnit test, so the native path runs now
    (`:pit-alarms:testDebugUnitTest`, 18 s; a broken assertion fails the step). T-013 builds on it. Semgrep
    rules cached outside the repo (`tools/semgrep.sh`), so the gate no longer depends on semgrep.dev (it
    returned 503s while this was built). SE-001 rewritten for the SDK 58 count.
  - SE-001 re-checked on SDK 58 (AGP 9.2.1): 53 high/critical, all build-machine configurations; release
    classpath 0. Scope limit unchanged.
  - Warm `npm run check`: 1 to 2.5 minutes, mostly Snyk's cloud scan (under the 4 minute target).

### T-004 Theme: tokens, NativeWind, Reusables, Roboto (spike)
- **Status:** done (see `git log --grep T-004`); R-1 closed.
- **Goal:** the mockup look in React Native, and proof that NativeWind and React Native Reusables work on RN
  0.88 with the New Architecture (R-1).
- **Files:** `src/theme/tokens.ts`, `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`,
  `components.json` (Reusables), `src/components/ui/*` (first: text, button), `app/_layout.tsx` (fonts, dark
  theme, system bar colors), `app/dev/spike.tsx` (dev-only route).
- **Depends on:** T-002.
- **Approach:** token values from `legacy/src/ui/ui.css` (extracted from `docs/mockups/source`); type scale
  from the same file; Roboto 400/500/700 via `expo-font`; Reusables CLI init with NativeWind; spike screen with
  a card, chips and a stepper, screenshot next to mockup 05.
- **Acceptance:** spike at 115/130% matches the mockup colors and type. If NativeWind or Reusables fail on
  RN 0.88, record the fallback (StyleSheet with the same tokens) in TECH-DESIGN and continue.
- **Tests:** Jest: tokens equal the `ui.css` values; text variants use the right font.
- **Device testing (Jason):** glance at the spike screenshot.
- **Notes (done 2026-11-12):**
  - Tokens: `src/theme/tokens.ts` (colors, type scale with line heights incl. countdown/nextTitle, radii, font).
    `tailwind.config.js` builds the theme from it and replaces Tailwind's palette; Reusables' shadcn names are
    aliases (our ember is `ember`/`primary`). `app.config.ts` and `src/theme/navTheme.ts` read it too.
  - Type is a style from the tokens in `Text` (Jest can assert it; follows font scale), color is a class.
    `Button` has the four 0.2.0 kinds with their label type via `TextContext`.
  - Roboto 400/500/700 registered natively by the `expo-font` plugin (one Android family); no runtime load.
  - Reusables CLI 0.7.1 with `cssVariables: false` writes `oklch()` literals and skips `cn`/deps: `text` and
    `button` were rewritten by hand; T-005 does the same per component.
  - Config: `babel.config.cjs` and `metro.config.cjs` (CommonJS because of `"type": "module"`), `@/` alias in
    tsconfig and Jest, Jest transforms `@rn-primitives`/NativeWind, `cn()` on tailwind-merge 2.
  - Spike `app/dev/spike.tsx` (dev builds only): `docs/fidelity/t004-spike-vs-05.png` (mockup 05, 115%, 130%).
    Changing the font scale while the app runs recreates the activity and the dev build logs "configured
    linking in multiple places" once; a fresh launch at 130% is clean. T-006 should relaunch after each scale.
  - Gate fixes found on the way: `prebuild-if-stale.sh` treated Gradle output in `modules/` (and folder times)
    as source changes and prebuilt on every run (regression test `tools/prebuild.test.mjs`, failing first);
    Snyk tried `modules/pit-alarms/android/build.gradle` as a standalone project and skipped it (`modules`
    now excluded from discovery; the module is scanned as an `android/` subproject, 22 projects, none skipped).
  - Follow-ups after Jason's review (2026-11-12, before T-005):
    - Gate: `tools/snyk.sh` (step 6) fails when Snyk skips a project or tests fewer than exist (21 Gradle + 1
      npm = 22 today); regression test `tools/snyk.test.mjs` failed on the old step first.
    - SE-003: `braces` is SNYK-JS-BRACES-19963945 / CVE-2026-93687 on `braces@3.0.3`, all versions affected,
      no fix; not CVE-2024-4068 (fixed in 3.0.3, already installed).
    - Font size changed with the app open, release build (dev variant, release build type): same process and
      React instance, but the activity is recreated and the React tree remounts: the app returns to the Plan
      tab and in-memory UI state is lost. No error is logged in release (the "configured linking" message is
      dev-only). Not fixed; see HANDOFF "Known open items".
    - T-002 screenshot cropped below the status bar; CLAUDE.md now requires it for every device screenshot.
    - Jason's review of the spike: requirements PR-1 (temp dropdown, no presets), PR-2 (food icons), PR-3
      (changing a value never moves the control) added to T-017, with the `stable-controls` device test in
      T-006. The temp presets were Claude's invention for the spike, against SPEC section 1, not 0.2.0 behavior.
  - Tests: tokens equal `ui.css` (colors, type, line heights, radii), Tailwind exposes exactly the token colors,
    text variants and button labels use Roboto at the token size/weight, no font-scale cap, `cn`, `withAlpha`.


### T-005 Kit components
- **Status:** done (see `git log --grep T-005`); D-4 decided.
- **Goal:** the Pit Planner kit (TECH-DESIGN section 8), so screens never style ad hoc.
- **Files:** `src/components/kit/*` (Text variants, Num, Stack/Row, Card, Button, IconButton, Chips,
  Segmented, Stepper, Tile/Tiles, InfoBox, ResultCard, Banner, ListRow, StatusRow, CheckRow, Field, Sheet,
  EmptyState, icons via `react-native-svg`), `eslint-rules/num-text-size.js`, `app/dev/kit.tsx`, tests.
- **Depends on:** T-004.
- **Approach:** port the behavior of `legacy/src/ui/components.tsx` component by component; settle D-4
  (bottom sheet) first; Android back closes the top sheet; ripple on pressables; same accessibility roles and
  labels as the legacy kit (tests query by role and label).
- **Acceptance:** the kit gallery shows every component; the lint rule rejects `numberOfLines` and
  `adjustsFontSizeToFit` on `Num`; `Num` renders tabular digits (`fontVariant: ['tabular-nums']`, Jest) so a value
  keeps its width as it changes (T-017 PR-3); `Avatar` shows the cooker icon (T-017 PR-2).
- **Tests:** RNTL per component (Stepper handlers and disabled, Chips selection, Sheet back and close,
  CheckRow toggle); lint rule unit test.
- **Device testing (Jason):** none.
- **Notes (done 2026-11-12):**
  - D-4: kit Sheet on React Native `Modal`, not `@gorhom/bottom-sheet` (reasons in TECH-DESIGN section 13).
    Back goes to the top Modal, so stacked sheets close top first. Footer floats behind a 14 dp fade
    (`FooterScroll`, reused by `Screen` later).
  - Kit in `src/components/kit/` (`index.ts` re-exports `Text`/`Button`): Num, Stack/Row/Fill/Fixed/Spacer/
    Divider, Card, Avatar, IconAvatar, Tile/Tiles, InfoBox, ResultCard, Banner, EmptyState, GroupCard,
    IconButton, Chips (wrap, small, scroll), Segmented, Stepper, Field, ListRow, StatusRow, CheckRow, Sheet,
    `useSheet`, all 0.2.0 icons on `react-native-svg` (added, 15.16.0). Not ported yet (no task needs them
    before their screen): AppBar/Screen, Lanes, Menu/SelectField, ChoiceCards, SetupPage, InputField,
    OptionCard, PickRow, StatusChip, ActionRow, InfoRow, BandNote, TextArea, SearchField; each comes with
    the first screen that uses it.
  - `Num`: tabular digits, spaces to no-break spaces (RN has no `nowrap`), cutting props not in its type.
    Lint rule `pitplanner/num-text-size` (`eslint-rules/num-text-size.js`, RuleTester under node:test in
    `npm run test:gate`, plus a wiring case in `tools/gate.test.mjs`) rejects `numberOfLines`, `clamp`,
    `adjustsFontSizeToFit`, `ellipsizeMode`, `maxFontSizeMultiplier`, `allowFontScaling={false}` on a Num
    or any element around one.
  - `Text`: nested Text inherits the outer type and tone (so `Num` in a sentence matches); new `clamp` (one
    line) and `relaxed` (ui.css `.lh`, 1.4) props. `Button`: disabled primary is grey with a tertiary label
    (ui.css), `tone` accent (outline) and danger (text), icons take the label color.
  - Tokens: `statusColors` (ok/warn/gold/error containers, on-error-container: ui.css literals),
    `relaxedLineHeightRatio`, `chipHintSize`; tested against ui.css.
  - Bug found: NativeWind inlined `rem` as 14 dp, so every Tailwind spacing class was 12.5% short (T-004's
    button padding included). `inlineRem: 16` in `metro.config.cjs`; regression test
    `src/theme/spacing.test.ts` (failed first).
  - Accessibility: radiogroup/group containers are not accessibility elements (TalkBack reaches each
    option); tests find them by label. Icons are hidden from TalkBack. Banner's message is the alert.
  - Gallery: `app/dev/kit.tsx`, `pitplanner://dev/kit` (dev builds only).

### T-006 Device test tooling (Maestro)
- **Status:** done (see `git log --grep T-006`)
- **Goal:** unattended device passes for the React Native app, replacing the WebView/CDP scripts.
- **Files:** `tools/device/run.sh` (rewritten), `tools/device/lib.sh`, `tools/device/check.mjs`, `ui.mjs`,
  `ui.test.mjs`, `targets.tsv`, `crop.py`, `tools/device/compose.py` (kept), `tools/device/db.sh` (back up and
  restore the dev build's data via `run-as`), `tools/device/README.md`.
- **Depends on:** T-002; Jason has installed the Maestro CLI.
- **Approach:** keep today's safety in `run.sh`: wake and refuse if locked, back up data, heads-up banners off,
  font scale 1.15 then 1.3, restore everything on exit. Flows tap by accessibility label; `adb exec-out
  screencap` for images.
- **Acceptance:** `npm run device -- --only smoke` installs the dev build and captures the tabs at both scales,
  data restored afterwards. Screenshots are cropped below the status bar (CLAUDE.md). After each font-scale
  change the app is relaunched (changing it with the app open recreates the activity; see T-004 notes).
- **Device test `stable-controls` (T-017 PR-3):** at 115% and 130%, record the on-screen bounds (`uiautomator
  dump`) of the control being tapped and of every element above it, tap it N times (stepper + five times then -
  five times; a temp choice; a mode toggle), dump again, and fail listing any element whose bounds changed.
  Targets: the `app/dev/spike` stepper now (it jumps per Jason's T-004 review, so the flow must fail there:
  that proves it detects a jump), then Plan (T-017) and Food details (T-019).
- **Device test `sheet-keyboard` (D-4 condition, Jason 2026-11-12):** a kit Sheet with a text field and the
  keyboard open keeps the focused field and the pinned footer visible, at 115% and 130%. If `Modal` cannot
  pass it, stop and tell Jason.
- **Tests:** n/a (tooling); `shellcheck` clean.
- **Device testing (Jason):** none since the emulator is the default; for `--phone`, the phone unlocked and
  plugged in.
- **Notes (done 2026-11-12):**
  - `npm run device -- [--no-build] [--only smoke,sheet-keyboard,stable-controls]`; full pass with build about
    8.5 minutes. Starts Metro if it is not running (and stops it after), cold-starts the dev build through the
    dev-client link (a plain deep link on a cold start opens the dev launcher) and then opens the route.
  - Maestro 2.12 quirks: it reads stdin (it swallowed the rest of `targets.tsv`), `repeat: times: ${N}` runs
    "indefinitely" for N=1, and `takeScreenshot` ignores the path. So tap and scroll flows are written per
    step into `out/`, Maestro gets `/dev/null` as stdin, and screenshots are adb screencap, cropped below the
    status bar. Maestro's debug output goes to `out/maestro`.
  - Privacy guard: in one early run at 130% the notification shade was open after a tap and the dump held
    other apps' notifications. `dump` now refuses any window that is not the app (collapses the shade, fails
    the step, writes nothing). Not seen again in two full runs.
  - `sheet-keyboard` failed first, as expected for Modal edge-to-edge: keyboard top at 2056 px, focused Weight
    field at 2512-2720 and Save at 2880-3104, both under the keyboard. Fix in the kit: the Sheet lifts itself
    by the keyboard height (`Keyboard` events; regression test in `sheet.test.tsx`), then the field sat behind
    the floating footer, so `FooterScroll` reveals the focused field above the footer (`reveal.ts`, unit
    tested). Now passes at both scales (Weight at the bottom, then Name at the top with the keyboard open).
    Kit `InputField` ported for it (legacy InputField, ui.css `.input`); gallery `pitplanner://dev/kit?sheet=form`.
  - `stable-controls` checks the control, its row and everything above it (any node starting above the
    control's bottom edge). Spike result at both scales: the temp chips and the Ready by / Start at toggle
    move 5 to 7 px when selected (the selected label is bolder, so wider): detected, so the detector self-test
    passes. The spike stepper itself did not move: Roboto's digits are already equal width, so "0.75 hr/lb"
    and "1.00 hr/lb" have the same bounds. Targets live in `targets.tsv` (T-017 and T-019 add theirs with
    `expect stays`).
  - `db.sh restore` only replaces the dirs the backup holds and refuses an empty or unreadable tar; round trip
    checked on the phone.
  - Follow-ups after Jason's review (2026-11-12):
    - Tab bar icons were empty boxes: T-005 never ported the 0.2.0 `BottomNav`, so the default tab bar drew a
      missing glyph. Now kit `BottomNav` (icon pill over the label, at least 80 dp, grows with the font) is the
      tab bar. The old default bar had a fixed height and its labels ended at the screen's bottom edge
      (uiautomator bounds), so they were likely cut at 130%; now whole at both scales. Smoke checks the
      selected tab by its label.
    - `stable-controls` targets can start scrolled to the bottom (`start` column). The spike shows the 0.2.0
      "Unusual rate" warning under its stepper (brisket's usual range from `foods.json`); scrolled to the end,
      More x5 removes it and the screen jumps 188 px at 130%: `spike-bottom` fails as Jason asked (detector
      self-test). Moved nodes are matched by class and label first, so the list names what really moved.
    - Screenshots never show the keyboard: it is closed first, or for `sheet-keyboard` the image ends at its
      top edge (no IME banners like "Emoji size updated", no clipboard suggestions).
    - `run.sh` keeps only the two newest data backups in `out/`.
    - Privacy fix: Maestro's debug and test output hold the phone's whole logcat (every app's log). Semgrep
      found another app's access token in one such copy under `out/maestro` (git-ignored, never committed).
      Each Maestro call now writes to a temp dir outside the repo that is deleted when the flow ends; nothing
      from Maestro but its step lines is kept. Semgrep keeps scanning `tools/device/out/` as a safety net.
  - Second round (Jason, 2026-11-12):
    - `~/.maestro/tests/` deleted (Jason's yes). The device log is cleared before and after each run and
      saved only when a test fails: the app's own lines (`logcat --uid`), redacted (`redact.mjs`, tested).
    - Default target is the test emulator (`avd.sh`, API 36, 360x792 dp, KVM; boots headless in about 35 s);
      `--phone` for tasks marked **Real phone**. Install goes to the target only (`assembleDebug` + `adb
      install`; `installDebug` would install on every attached device). The phone's data is backed up and
      restored; the emulator's is not (nothing of Jason's on it).
    - The emulator found two things the phone could not: React Native's keyboard height leaves out the
      navigation bar inset (the phone's gesture bar is 0 dp), so the sheet lifted 24 dp short and Save sat
      under the keyboard (fixed, regression test in `sheet.test.tsx`); and the LogBox toast for a
      NativeWind warning ("ImageBackground is deprecated", from react-native-css-interop) covered the tab
      bar (that one warning is ignored in `app/_layout.tsx`).
    - `launch` closes the dev menu's first-launch intro; `launch` and every screenshot wait for the
      "Refreshing..." banner to clear (and retake if it came up during the capture).

### T-007 Release build: signing plugin, versionCode, release script
- **Status:** done (see `git log --grep T-007`)
- **Goal:** `npm run release` produces an APK signed with the existing key that Android accepts as an update to
  0.2.0.
- **Files:** `plugins/withReleaseSigning.ts`, `releaseSigning.ts`, `version.ts` (+ tests, fixture), `keystore.properties.example` (repo root), `tools/release.sh`,
  `app.config.ts`.
- **Depends on:** T-002.
- **Approach:** the plugin reads the git-ignored root `keystore.properties` (path to `~/keys/pitplanner.jks`,
  alias, passwords) and writes the signing config into the generated Gradle at prebuild. `release.sh`: check,
  `APP_VARIANT=production npx expo prebuild --platform android --clean`, `assembleRelease`, `apksigner verify
  --print-certs` (SHA-256 must be `b6c32d12...0a29`), print versionCode.
- **Acceptance:** an internal `0.3.0-alpha.1` APK (not distributed) has the 0.2.0 cert and versionCode 300 and
  installs over `release/pitplanner-0.2.0.apk` on an emulator without uninstalling.
- **Tests:** node:test for the versionCode helper; release script dry run.
- **Device testing (Jason):** none (emulator).
- **Notes (done 2026-11-12):**
  - `plugins/withReleaseSigning.ts` (TypeScript, applied in `app.config.ts`) uses the pure
    `plugins/releaseSigning.ts`: Gradle reads the root `keystore.properties` at build time (no secret is
    written into `android/`), release builds use `signingConfigs.release`, and a release build without the
    file fails instead of falling back to the debug key. Tested on a copy of the generated `build.gradle`
    (`plugins/fixtures/app-build.gradle`); a template change it does not recognize fails at prebuild.
  - `plugins/version.ts`: versionCode with prereleases (`0.3.0-alpha.1` -> 300), shared by `app.config.ts` and
    `release.sh`; `APP_VERSION` sets the version for an internal prerelease.
  - `npm run release [-- --version x.y.z-alpha.N] [--dry-run] [--verify <apk>]`. A real release (no
    `--version`) needs clean `main`; `--version` only takes prereleases. It never overwrites an APK in
    `release/`, verifies cert, app ID, versionCode and versionName, prints the APK's SHA-256, and generates
    the development `android/` again on exit.
  - Root `keystore.properties` created from the legacy one (store path made absolute; Gradle does not expand
    `~`), git-ignored, mode 600. `keystore.properties.example` documents it.
  - Bug found: the first full run died after the build at `aapt2 dump badging | head -1` (SIGPIPE under
    pipefail, exit 141); the cleanup then removed the APK. Fixed with `sed -n 1p`; regression test with stub
    build tools that print a long dump (`tools/release.test.mjs`, failed first).
  - Result: `release/pitplanner-0.3.0-alpha.1.apk` (internal, not distributed), cert SHA-256
    `b6c32d12...0a29`, versionCode 300, SHA-256 `43f6ef64...5110`. On the emulator over
    `release/pitplanner-0.2.0.apk` (run once first): `adb install -r` succeeded, versionCode 200 -> 300,
    firstInstallTime unchanged (same install, same data dir), the app opens on Plan, no crash.
  - A full release run takes about 20 minutes here (the release JS bundle was 8.5 minutes cold). The emulator
    crashed once during a build under memory load (23 of 30 GB in use); it restarts with its data.
  - Follow-ups after Jason's review (2026-11-12, before T-008):
    - versionCode scheme changed so prereleases sort below their release: (major*10000 + minor*100 + patch) *
      1000 + stage, stage N for alpha.N, 300 + N for beta.N, 600 + N for rc.N, 999 for the final release
      (TECH-DESIGN section 12; tests in `plugins/version.test.ts` failed first). The acceptance line's
      "versionCode 300" is now 300001 for 0.3.0-alpha.1 and 300999 for 0.3.0.
    - `release.sh` stops the test emulator before anything else (`avd.sh stop` now waits until it is gone).
    - What to back up for signing: HANDOFF "Release signing: what to back up" (names only).

---

## Phase 3: Storage

### T-008 SQLite: Db interface, migration runner, schema v1
- **Status:** done (see `git log --grep T-008`)
- **Goal:** `pitplanner.db` with versioned migrations from day one (TECH-DESIGN section 5).
- **Files:** `src/db/db.ts` (interface), `src/db/expoDb.ts` (expo-sqlite), `src/db/testDb.ts` (better-sqlite3),
  `src/db/migrate.ts`, `src/db/migrations/0001_init.ts`, `src/db/schema.snapshot.sql`, tests.
- **Depends on:** T-003.
- **Approach:** runner per TECH-DESIGN (user_version, one transaction per migration, rollback on error,
  foreign keys on, WAL); error screen hook for a failed migration.
- **Acceptance:** 0 -> 1 matches the snapshot; re-running is a no-op; a failing migration leaves version and
  data unchanged.
- **Tests:** Jest on better-sqlite3: snapshot, idempotence, rollback.
- **Device testing (Jason):** none.
- **Notes (done 2026-11-12):**
  - `Db` (`src/db/db.ts`) is synchronous: `exec`, `run`, `all`, `get`, `transaction(fn)`, `close`. A
    transaction is one uninterrupted block of JS, so nothing can interleave with it, and the store (T-010) can
    load before the first render. `expoDb.ts` uses expo-sqlite's sync API (`openDatabaseSync`, `execSync`,
    `runSync`, `getAllSync`, `getFirstSync`); `testDb.ts` is better-sqlite3 (dev dependency, tests only).
    Both share `runTransaction` (BEGIN IMMEDIATE, COMMIT, ROLLBACK on a throw, no nesting).
  - `migrate.ts`: `migrate(db, migrations)` applies every migration above `PRAGMA user_version`, each in one
    transaction with its version bump. `openMigrated(db, migrations)` sets WAL and foreign keys, migrates, and
    returns `{ ok: true, db, from, to }` or `{ ok: false, error }` (the error screen hook: `MigrationError`
    with `kind` `failed` or `newer` and the version). A database from a newer app is refused, not touched.
    The list is in `src/db/migrations/index.ts`; a misnumbered list throws.
  - `schema.snapshot.sql` holds the schema as SQLite stores it, by object name. A new migration updates it in
    the same commit.
  - Tests (16): snapshot, the six tables, no-op re-run, rollback (throwing migration, bad SQL), earlier
    migrations kept, newer database, foreign-key cascade, WAL on a file, CHECK constraints, transactions,
    and `expoDb` against a stand-in for expo-sqlite on better-sqlite3 (same method names and result shapes).
  - Not done here: nothing in the app opens the database yet (T-010 wires it into startup), so `expoDb` has not
    run on a device. The error screen itself ("Export my data") is in T-010 (Jason's yes, 2026-11-12).
  - T-009 changed this migration before it shipped: `cook_history.late_min` is REAL and `ended_early` is new
    (see T-009 notes). From the first release that contains it, 0001 is never edited again.
  - Added `expo-sqlite` ~58.0.17, `better-sqlite3` and `@types/better-sqlite3` (dev).

### T-009 Repositories
- **Status:** done (see `git log --grep T-009`)
- **Goal:** typed reads and writes for kv, cookers, rate_overrides, active_cook and cook history.
- **Files:** `src/db/repos/*.ts`, `src/lib/history.ts` (keeps `CookRecord`; I/O through the repo), tests.
- **Depends on:** T-008.
- **Approach:** JSON columns validated and normalized on read (reuse `normalize` for ActiveCook); the history
  repo assembles `CookRecord` from the two tables; `logsOf` becomes a query with the same result.
- **Acceptance:** every repo round-trips; a corrupt JSON row reads as the default and never throws to the UI.
- **Tests:** Jest repo tests including corrupt rows; `engine/history.test.ts` green and unchanged.
- **Device testing (Jason):** none.
- **Notes (done 2026-11-12):**
  - `repos(db)` in `src/db/repos/index.ts` returns `kv`, `settings`, `cookers`, `rates`, `activeCook`,
    `history`. All synchronous; every write takes `now`.
    - `settings` (over `kv`): `units`/`setUnits` (default F, lb), `flags`/`setFlags`, `update`/`setUpdate`,
      `draft`/`setDraft` (null when missing: the store makes the default draft).
    - `cookers`: `load(): Cookers`, `save(cookers, now)` replaces the set, `count()` (0 = gear never saved,
      the store's `firstRun`). Row id is `kind:profileId`.
    - `rates`: `load()` returns `{ rates, totalHours, rateLocks }` (the store's three maps), `setRate`,
      `setTotalHours` (null removes), `setLock`; a row with nothing left is deleted.
    - `activeCook`: `load()`, `save(cook, now)`, `clear()`; read through `normalize` (`src/lib/cook.ts`).
    - `history`: `list(): CookRecord[]` in the order saved, `logs()` (a query; equals `logsOf(list())`),
      `save(record, now)` (same id replaces in place, for T-028's edit), `remove(id)`.
  - Corrupt data never throws on read: bad JSON or a wrong shape in `kv` reads as the default; a corrupt
    cooker row is skipped and the others load; an unusable rate is ignored; an unreadable cook is no cook;
    corrupt item `options` read as none and the cook still counts. A draft with one bad item is dropped whole.
  - **Schema v1 changed (not shipped yet, so 0001 was edited, with the snapshot and TECH-DESIGN section 5):**
    `late_min INTEGER` alone could not tell "ended before serve" (`lateMin: null`, shown as "Ended early")
    from "saved before lateness was kept" (`lateMin` absent, no status shown), so every imported 0.2.0 record
    without `lateMin` would have read "Ended early". Now `late_min REAL` plus `ended_early INTEGER NOT NULL
    DEFAULT 0`; a test checks the three cases through `serveStatus`.
  - New `src/lib/draft.ts`: the `Draft` type (from the legacy store) and `parseDraft`. T-010's store imports
    it. `src/lib/history.ts` is unchanged apart from its comment; `engine/history.test.ts` untouched, green.
  - Tests: `src/db/repos/repos.test.ts` (31 cases).

### T-010 App store over repositories
- **Status:** done (see `git log --grep T-010`)
- **Goal:** app state (gear, units, draft, rates, totals, locks, history, cook, flags, firstRun) loads from
  SQLite and writes through on every change (D-5).
- **Files:** `src/lib/store.tsx` (React context; port of `legacy/src/lib/store.tsx`), `src/lib/cook.ts` (types
  kept; platform via interfaces), `app/_layout.tsx` (open and migrate the database before the first screen),
  `src/screens/shared/MigrationError.tsx`, `src/db/export.ts` (the JSON dump; T-036 adds the Gear row and
  import on top of it), `tools/device/flows/` + `targets`/`run.sh` entries for the two device tests, tests.
- **Depends on:** T-009.
- **Migration error screen (Jason's yes, 2026-11-12):** shown instead of the app when `openMigrated` returns
  `ok: false` (a failed migration, or a database from a newer app); never a silent reset. Built only from
  existing kit components, no new UI patterns:
  - one plain sentence: the update failed and your data is safe;
  - an "Export my data" button (kit `Button`): shares a JSON dump of what can still be read (the database is
    at its old version, untouched) through the share sheet;
  - expandable error details (collapsed by default): migration version and the error message.
  If an existing kit component cannot do the expandable part, stop and ask Jason before adding one.
- **Acceptance:** killing the app after any change and reopening shows the change; `planInput(state)` returns
  the same shape as before. On the emulator (`npm run device`), with the real expo-sqlite database:
  - a fresh install opens and migrates `pitplanner.db` (`user_version` 1, the six tables, WAL), and a change
    made in the app is still there after the app is killed and reopened;
  - a forced migration failure (dev build only, for example a dev-client link that adds a throwing migration
    on the next start) shows the error screen at 115% and 130%; `user_version` and the data are unchanged;
    Export my data opens the share sheet; after the forced failure is removed the app opens normally with
    its data.
- **Tests:** Jest store tests with the test DB and platform fakes; RNTL for the error screen (sentence, export
  called once, details hidden until expanded, both failure kinds); export dump unit test. The forced-failure
  switch cannot exist in a production build (test).
- **Device testing (Jason):** none (emulator). Jason judges the error screen screenshots at 115% and 130%
  against the kit gallery: same components, plain copy, nothing cut.
- **Notes (done 2026-11-12):**
  - Before the task (Jason's T-009 review; commit "T-009 follow-ups"): migrations frozen by checksum
    (`tools/migrations.test.mjs`, `npm run migrations:freeze`, CLAUDE.md rule); `cook_history` CHECK
    (`ended_early = 1` requires `late_min IS NULL`); quarantine (`src/db/repos/quarantine.ts`, TECH-DESIGN
    section 5); `Db.transaction` inside a transaction joins the outer one.
  - Store: `src/lib/store.tsx` (`StoreProvider repos clock`, `useStore`, `loadState`, `planInput`,
    `defaultServe`). Writes are synchronous, then state updates; writers read the latest state from a ref, so
    two changes in one event build on each other. New against 0.2.0: `draftLost`, `setUpdate`; `setGear` ends
    the first run when it saves gear (as a restart would). Not in the store yet: alarm sync after a cook
    change (T-015) and the update check on launch and resume (its own task; `setUpdate` is ready for it).
    Its test is `src/test/store.test.tsx` (src/lib may not import React Native test tools); helpers
    `src/test/store.tsx` (`testRepos`, `storeWrapper`) for screen tests.
  - Startup: `app/_layout.tsx` -> `openAppDb(__DEV__)` (`src/db/appDb.ts`, opened once) -> `StoreProvider`,
    or `MigrationErrorScreen`. A database that cannot be opened at all is the same screen with Export off.
  - Error screen `src/screens/shared/MigrationError.tsx` (rebuilt after Jason's review): the kit
    `EmptyState` with the `Warn` icon, title "Pit Planner couldn't update", body "Your data is safe. Tap
    Export my data and send the file to Jason.", the primary `Button` "Export my data", then the text `Button`
    "Show details" / "Hide details" centered like the body, with the details in an `InfoBox`. A failed export
    shows the kit `Banner` "The export did not work. Try again." The same screen for a failed migration, a
    database from a newer app and a database that cannot be opened; the details say which.
  - Export: `src/db/export.ts` (`exportDump`, `exportFileName`), shared by `src/platform/shareFile.ts`
    (expo-file-system cache file + expo-sharing; both added, `~58.0.x`).
  - Draft notice: `state.draftLost` shows the kit `Banner` (warn) "Your saved plan could not be loaded." on
    the Plan placeholder; T-017 carries it into the real screen.
  - Dev only: `pitplanner://dev/db` (`app/dev/db.tsx`, redirects to Plan outside dev builds) shows
    `user_version`, journal mode, tables and units; `?set=C|F` saves units through the store; `?fail=1` arms
    one failing start (`startupMigrations`: the flag is deleted, a throwing migration is appended). A release
    build never reads the flag (`appDb.test.ts`).
  - Emulator (`npm run device -- --only db,migration-error`, real expo-sqlite, 115% and 130%): all pass.
    `db`: `user_version 1`, `journal wal`, the six tables; units saved as C then F are there after a kill and
    restart. `migration-error`: armed, next start shows the sentence, Export my data and Show details, no
    tabs; details show after the tap; Export my data opens the share sheet; the start after is normal with
    the same version, tables and units. Screenshot `docs/fidelity/t010-migration-error.png`. The grey gear
    at the top right is the Expo dev client's own button (dev builds only), not part of the screen.
  - Fixes after Jason's review (2026-11-12, before T-011):
    - A database that cannot be opened at all: Export my data shares the database files themselves as one
      tar (`pitplanner-database-<date>.tar`: `pitplanner.db`, `-wal`, `-journal`; `src/lib/tar.ts`, checked
      against the system `tar`; `shareFilesAsTar`). Not the `.db` file alone: on the emulator the `.db` file
      was 4 KB and its write-ahead log 190 KB, so the file alone would have held almost none of the data.
      Device test `db-unopenable` (emulator only; swaps the file for a text file and puts it back).
    - Nested `Db.transaction` calls are SAVEPOINTs: an inner step that throws undoes only its own writes,
      also when the caller catches the error (tests in `migrate.test.ts` and through `expoDb`).
    - The `db` device test failure at 115% (first T-010 run): cause found. `launch` returned as soon as the
      app's window existed; for some seconds that window shows only the dev client's Tools button while the
      bundle loads (measured: window at 8.6 s, tabs at 14.4 s on a cold Metro). The link was not lost (sent
      during loading it was acted on 3 times out of 3, later), but the test's next `launch` force-stopped the
      app before the save had run. It was never a database problem. Fix: `wait_for_app` waits for the app's
      own UI (the tab bar or the error screen), and `db` sends its link once and fails if the saved value
      does not show (no retry). `npm run device -- --no-build --only db --repeat 10`: 20 of 20 passed (10 at
      115%, 10 at 130%; 40 save, kill, restart cycles).
    - `--repeat N` added to the device runner.
  - Device runner fixes found on the way: a just-booted emulator could still show its keyguard, so the run
    stopped with "locked" (now asks up to 15 s; the phone is never unlocked); the first start after an
    install could still be loading when the `set` link arrived, so `db` now waits for the saved units on
    screen before the kill.

### T-011 `pit-legacy` module
- **Status:** done (see `git log --grep T-011`); device check passed 2026-11-12.
- **Goal:** read the 0.2.0 `CapacitorStorage` SharedPreferences from JS, once.
- **Files:** `modules/pit-legacy/` (`expo-module.config.json`, Kotlin module, TS API), JUnit tests.
- **Depends on:** T-003.
- **Approach:** `readCapacitorPrefs(): Record<string, string>` and `retireCapacitorPrefs()` (called only after
  the SQLite import commits; keeps a renamed copy until 0.4.0).
- **Acceptance:** returns the entries where they exist; an empty map otherwise.
- **Tests:** Robolectric: seeded prefs read back; none -> empty; retire keeps the copy.
- **Device testing (Jason):** none.
- **Notes (2026-11-12):**
  - `modules/pit-legacy`: `LegacyPrefs` (Kotlin; `read()`, `retire()`, `retired()`) and `PitLegacyModule`
    (`PitLegacy`: synchronous `readCapacitorPrefs`, `retireCapacitorPrefs`), package
    `io.github.mecheng70.pitplanner.legacy`. TS API `modules/pit-legacy/index.ts`; the app uses
    `legacyStore` (`src/platform/legacy.ts`, interface `LegacyStore` in `src/platform/types.ts`, so T-012's
    import takes a fake in tests).
  - `read` returns the string entries of the `CapacitorStorage` preferences and changes nothing; other value
    types and other preference files are left out. `retire` copies every entry to
    `CapacitorStorage.imported`, and only when that copy is committed empties the original; it returns false
    when there is nothing to retire, and a second call keeps the copy.
  - Tests: `LegacyPrefsTest` (Robolectric 4.16.1, the version expo-modules-core tests with; 9 cases), run by
    `npm run check` step 4 as `:pit-legacy:testDebugUnitTest`.
  - Device check (emulator, `npm run device -- --only db`, 115% and 130%): passed. The dev database screen
    shows `legacy prefs none`; with a `CapacitorStorage.xml` shaped like the Capacitor app's written into the
    dev build's data, a restart shows `legacy prefs gear, settings`; the file is removed again. Nothing calls
    `retire` on a device until T-012.
  - Memory (Jason, 2026-11-12; the first device run for this task was stopped by the system for low memory):
    - Cause: the emulator (4 GB guest) was open during the Gradle build, with a Gradle daemon at 5.8 GB and a
      Kotlin daemon at 2.1 GB. Gradle's heap was already capped at 2 GB; the rest was outside the heap (20
      workers on 20 cores, GC threads, code cache, direct buffers).
    - `plugins/withGradleMemory.ts` (pure `gradleMemory.ts`, tested) writes into the generated
      `gradle.properties`: `org.gradle.jvmargs=-Xmx2g -XX:MaxMetaspaceSize=768m -XX:ReservedCodeCacheSize=256m
      -XX:MaxDirectMemorySize=512m -XX:ParallelGCThreads=4 -XX:ConcGCThreads=2`,
      `kotlin.daemon.jvmargs=-Xmx1536m -XX:MaxMetaspaceSize=512m` (same GC thread limits),
      `org.gradle.workers.max=6`, `org.gradle.daemon.idletimeout=600000` (10 minutes). Gradle is started with
      `MALLOC_ARENA_MAX=2` by the device runner, the Android tests and the release script.
    - Emulator: `avd.sh` starts it with `-memory 3072` every time (and creates new AVDs with 3072).
    - `npm run device` builds the APK first with no emulator running, runs `tools/stop-gradle.sh` (Gradle
      `--stop` and the Kotlin daemon; also with `--no-build`), then boots the emulator and installs.
    - Measured on the passing run (full debug build, then the test): Gradle daemon peak 2.6 GB, Kotlin daemon
      1.8 GB, emulator 4.4 GB, Metro 1.4 GB; the four together never above 5.6 GB (build and emulator no
      longer overlap); lowest available memory 8.8 GB of 30 with the desktop apps open (they held about 13 GB).
  - GPU (2026-11-13): `-gpu host` tried and dropped. The emulator picked the Intel Iris Xe (Mesa), not the
    NVIDIA RTX 4060. The app never opened ("did not open within 90s" on every launch): 0 passes, every test
    failed, over 45 minutes for one run. Software graphics (SwiftShader): all 14 results pass in 16 min 24 s.
    `avd.sh` stays on `swiftshader_indirect` (`EMU_GPU` overrides it for another try).
  - Re-run 2026-11-13 after a rebuild, emulator font scale reset to 100%: `npm run device -- --only db` passed
    at 115% and 130% (6 min 55 s with the build).

### T-012 Import from 0.2.0 and the fresh-start notice
- **Status:** done (see `git log --grep T-012`); upgrade from the real 0.2.0 APK passed on the emulator 2026-11-13.
- **Goal:** the first launch of 0.3.0 keeps the user's data, or says plainly what could not be kept
  (TECH-DESIGN section 5).
- **Files:** `src/db/legacyImport.ts`, `src/screens/shared/ImportNotice.tsx`, tests, `docs/HANDOFF.md`.
- **Depends on:** T-009, T-010, T-011.
- **Approach:** parse each key with the existing validators; one transaction; history from `history.json` via
  expo-file-system; active cook kept only if its serve time is in the future (alarms rescheduled once T-015
  exists); notice copy per TECH-DESIGN; originals renamed `*.imported`.
- **Acceptance:** on an emulator: install `release/pitplanner-0.2.0.apk`, set up gear, a saved rate, a draft and
  two history cooks; install a 0.3.0-alpha over it; everything shows. A corrupted `gear` entry gives the partial
  notice; no readable data gives the fresh-start notice.
- **Tests:** Jest import tests with fixture JSON shaped like a real 0.2.0 install (no personal data); each
  failure path.
- **Device testing (Jason):** none yet (his phone upgrades at T-038).
- **Notes (2026-11-13):**
  - `src/db/legacyImport.ts`: `importLegacy(db, legacyStore, now)` runs in `app/_layout.tsx` after migrations
    and before the store loads, once (report saved in `kv.legacy_import`: `none`, `done`, `partial`, `fresh`).
    One transaction. Each key goes through the repositories' own validators; cookers are checked one by one,
    rates value by value. Anything unreadable is quarantined (`quarantine:legacy:<key>:<time>`) and named in
    the notice; unreadable `flags` and `update` are quarantined without a notice. A running cook is kept only
    when its serve time is ahead (alarms are rescheduled once T-015 exists).
  - Old files: retired only when everything came along (`done`): `CapacitorStorage` to
    `CapacitorStorage.imported`, `files/history.json` to `history.json.imported` (`LegacyStore` gained
    `readHistoryFile`, `retireHistoryFile`). On `partial` or `fresh` they stay where they are. If the write
    fails nothing is imported and nothing saved, so the next start tries again.
  - Notice: `ImportNotice` (kit Sheet, title "Pit Planner has a new look", one sentence, OK), shown once
    (`noticeSeen`). Copy from Jason (2026-11-13), in `NOTICE_BODY`: full import "Your smokers, cook rates,
    plan and history came over."; partial "Some of your old settings couldn't be read. Check Gear before your
    next cook."; fresh start "Your old data couldn't be brought over. Set up your smoker in Gear to start."
    A new install (no 0.2.0 data) shows nothing.
  - Tests: `src/db/legacyImport.test.ts` (fixture `src/db/fixtures/legacy020.ts`, plus a cook exactly as the
    0.2.0 app wrote it: `lateMin: null`, the save time as id), `ImportNotice.test.tsx`. The device fixtures in
    `tools/device/fixtures/legacy-020` are generated from the same fixture and checked by
    `legacy020.device.test.ts`.
  - Acceptance on the emulator: `tools/device/upgrade020.sh setup` installed the real
    `release/pitplanner-0.2.0.apk` and made the data in the app itself (Setup with Pit Boss 820, griddle and
    oven; brisket at 0.75 hr/lb saved for future and added to the plan; two cooks started, ended and saved to
    history; `tools/device/webview.mjs` drives the WebView over DevTools). `upgrade020.sh check
    release/pitplanner-0.3.0-alpha.2.apk` installed the alpha (versionCode 300002) over it: the
    app opened on its tabs with no notice; import `done`; three cookers, smoker Pit Boss 820; rate brisket
    0.75; one plan item; units F lb; two past cooks; nothing quarantined; both `.imported` copies kept. There
    are no Gear or History screens yet, so "everything shows" was checked in the database.
  - Notices: device test `legacy-import` (dev build, fixture files): everything readable, a corrupted gear
    entry and nothing readable each show their sentence, once.
  - The upgrade run above was made before the full-import notice existed (the app then opened with no
    notice). `upgrade020.sh check` now expects that notice; that line first runs in T-038.
  - Emulator leftovers removed with Jason's yes (2026-11-13): the release app with its test data, the data
    kept from T-007's alpha.1 install, and the files of the canceled `legacy-import` run.

---

## Phase 4: Alarm module

### T-013 `pit-alarms` Expo module (Kotlin port)
- **Status:** done (see `git log --grep T-013`); test alarm rang with the screen off on the emulator 2026-11-13.
- **Goal:** the 0.2.0 alarm plugin as an Expo module with the same behavior, plus `setQuiet`.
- **Files:** `modules/pit-alarms/android/src/main/java/io/github/mecheng70/pitplanner/alarms/*.kt`
  (AlarmScheduler, AlarmStore, Notifications, Receivers, PitAlarmsModule), module `AndroidManifest.xml`,
  `modules/pit-alarms/index.ts`.
- **Depends on:** T-003.
- **Approach:** copy the legacy Kotlin; replace the Capacitor `Plugin`/`PluginCall` layer with an Expo `Module`
  (`AsyncFunction`, `Events`); keep class names and package (in-flight intents, TECH-DESIGN section 5); add
  `setQuiet(until)`: nags due inside the window move to its end.
- **Acceptance:** the dev build rings a 10 s test alarm with the screen off; the JS API matches `AlarmService`
  and `PermissionService`.
- **Tests:** in T-014.
- **Device testing (Jason):** none (Claude runs the 10 s test).
- **Notes (2026-11-13):**
  - `AlarmStore`, `AlarmScheduler`, `Notifications` and `Receivers` are the 0.2.0 files with these changes
    only: the module cannot name the app's `MainActivity` or `R`, so the open and alarm-clock intents use the
    package's launch intent (`Notifications.launchIntent`) and `ic_stat_pit` lives in the module's own
    `res/drawable`; events go through `PitAlarmsModule.emit`; `drainActions` returns a list. Package, receiver
    class names and the `FIRE` / `NAG` / `DONE` / `SNOOZE` action strings are unchanged.
  - `PitAlarmsModule` (Expo `Module`, name `PitAlarms`): `setAlarms`, `cancelAll`, `acknowledge`, `setQuiet`,
    `testAlarm`, `getScheduled`, `drainActions`, `status`, `requestNotifications` (through Expo's permission
    manager; resolves with the status), `openSettings(which)` (one function for the four 0.2.0 settings
    calls); events `alarmFired`, `alarmAction`.
  - `setQuiet(until)`: see TECH-DESIGN section 6. The rule is pure (`Quiet.kt`: `active`, `defer`,
    `release`) with a JUnit test now (`QuietTest`, replaces the placeholder test); the scheduler, store and
    receiver tests are T-014.
  - Manifest: the module's `AndroidManifest.xml` has the three receivers and the permissions exactly as 0.2.0
    declared them (`USE_EXACT_ALARM`, `SCHEDULE_EXACT_ALARM` up to API 32, `VIBRATE`; TECH-DESIGN listed
    `WAKE_LOCK`, which 0.2.0 never had; TECH-DESIGN corrected).
  - JS: `modules/pit-alarms/index.ts` exports `pitAlarms`; `src/platform/alarms.ts` assigns it to
    `AlarmService` and `PermissionService`, so the typecheck proves the API matches. T-015 adds the wiring.
  - Device: dev route `pitplanner://dev/alarm` (`?test=20:x`; dev builds only, not an app screen) and
    device test `alarm` (emulator only): the alarm is stored, the screen is turned off, the
    notification is posted on `steps_v1`, and afterwards nothing is stored or repeating. Sound is not checked
    (the emulator runs without audio); the real phone is T-016.

### T-014 `pit-alarms` native tests
- **Status:** done (see `git log --grep T-014`)
- **Goal:** every alarm invariant (TECH-DESIGN section 6) has a JUnit/Robolectric test.
- **Files:** `modules/pit-alarms/android/src/test/...` (AlarmStoreTest, AlarmSchedulerTest, ReceiversTest,
  QuietTest), module `build.gradle` test dependencies.
- **Depends on:** T-013.
- **Approach:** Robolectric `ShadowAlarmManager`: replaceAll cancels and schedules exactly the new set with
  `setAlarmClock`; restore after boot; +15 snooze; Done queues an action and cancels the nag; Quiet defers nags
  (regression for the 0.2.0 gap).
- **Acceptance:** the tests run in `npm run check` step 4.
- **Tests:** as listed.
- **Device testing (Jason):** none.
- **Notes (2026-11-13):**
  - 41 tests in `modules/pit-alarms/android/src/test` (Robolectric 4.16.1, SDK 35), run by `npm run check`
    step 4 as `:pit-alarms:testDebugUnitTest`. `TestSupport.kt` (`AlarmTestBase`) reads what AlarmManager
    holds, delivers a scheduled alarm to its receiver through its own PendingIntent, and reads the shade.
  - `AlarmStoreTest`: round trip, actions drained once in order, `quietUntil`, unreadable text reads as
    nothing, device-protected storage, the one-time move from normal storage.
  - `AlarmSchedulerTest`: `replaceAll` sets exactly the new set with `setAlarmClock` and never patches
    (also the same set twice gives one alarm per step); past steps not scheduled; test alarms left alone;
    a step scheduled again stops repeating; `cancelAll`; restore after boot (stored alarms and repeats, a
    missed step rings at once and repeats, an overdue repeat rings 5 s after boot); Done for some keys of
    an alarm; +15; exact alarms denied gives an inexact alarm and `exact = false`; Quiet moves, holds and
    releases repeats.
  - `ReceiversTest`: a step rings with Done / +15 min on `steps_v1` and starts repeating; the
    notification is not auto-cancel; six repeats 10 minutes apart with "N min past the step.", then "Cook
    needs you" once; test alarms do not repeat; a stale alarm does nothing; Done and +15 from the
    notification queue their action; a boot broadcast restores; the three receivers are in the manifest,
    not exported, direct-boot aware; a repeat that fires inside Quiet is held without ringing or counting
    (regression for the 0.2.0 gap); ids with odd characters survive the intent.
  - One production change for testability: the alarm code reads the time from `Clock.now()` (`Clock.kt`;
    the tests set `Clock.source`). Robolectric does not control `System.currentTimeMillis()`.
  - Robolectric's AlarmManager never refuses `setAlarmClock`, so the denied case uses a test shadow
    (`ExactAlarmsDenied`) that throws the `SecurityException` Android documents.
  - Not covered here (device only, T-016): sound, full-screen takeover at night, Doze, a real locked reboot.
    "Time steps app-only, temperature events HA-only" and "missing permission blocks Start cook" are JS
    invariants (engine tests, T-015, T-021).

### T-015 Alarm and permission services in JS
- **Status:** done (see `git log --grep T-015`)
- **Goal:** the `src/platform` implementations and app wiring: `syncAlarms` after every cook change, drain
  actions on start and resume, permission status, hidden debug screen (Gear version tapped 5 times).
- **Files:** `src/platform/alarms.ts`, `src/platform/permissions.ts`, `src/platform/fakes.ts`, `src/lib/cook.ts`,
  `app/debug.tsx`, tests.
- **Depends on:** T-010, T-013.
- **Acceptance:** an imported active cook (T-012) gets its alarms; the debug screen lists alarms and nags and
  fires any event in 10 s.
- **Tests:** Jest with fakes: one `replaceAll` per change (never patch); a drained Done applies once.
- **Device testing (Jason):** none.
- **Notes (2026-11-13):**
  - Sync is in the store (`src/lib/store.tsx`; `StoreProvider` takes `alarms`): `setCook` saves the cook and
    then replaces the phone's whole alarm set through `syncAlarms` (`cancelAll` when the cook ends). Syncs run
    one at a time and each reads the cook as it is when its turn comes, so the phone never ends on an older
    set. A units change with a cook running re-syncs (alert text follows the units). `state.alarmSync`
    (`ok`, `inexact`, `failed`) is there for the Cook screen's warning (T-021); nothing shows it yet.
  - `syncAlarms` now also calls `setQuiet` (the cook's `quietUntil`, or off), so Quiet holds native repeats.
  - `drainAlerts(resync)` (store) applies queued Done / +15 taps with `applyActions`; the phone hands them
    over once and a step already done is skipped, so a tap applies once. `useAlarmWiring`
    (`src/lib/alarmWiring.ts`, mounted in `app/_layout.tsx`) runs it at start (with `resync`: a cook gets
    its alarms back, e.g. one imported from 0.2.0), on resume (`src/platform/resume.ts`) and on a tap while
    the app is open; a change opens the Cook tab.
  - Beyond the task text: at start with no cook running, step alarms or repeats still on the phone are
    cleared (test alarms stay). Without it, a cook the import could not bring across would keep ringing
    from 0.2.0's stored alarms.
  - `src/platform/alarms.ts` (`alarmService`), `permissions.ts` (`permissionService`), `fakes.ts`
    (`fakeAlarms`, `fakeResume`). `scheduled()` in `AlarmService` now carries the `test` mark.
  - Debug screen: `src/screens/debug/DebugScreen.tsx`, route `app/debug.tsx` (`pitplanner://debug`): alert
    status, Send a test alert in 10 sec, every step of the cook (or the draft plan) with a 10 sec button,
    what is stored on the phone, notification taps (Read and clear), Cancel all alarms. The 0.2.0 screen's
    Allow rows (`AlertChecks`) come with T-025. **Not done here: the 5 taps on the Gear version.** Gear is
    still a placeholder with no version line; T-026 adds the line and the taps.
  - Release builds (Jason, 2026-11-13): the screen opens only from the 5 taps, never from a
    `pitplanner://debug` link. `src/lib/debugPass.ts`: the taps call `grantDebugPass()` and then open the
    route; `DebugGate` takes the pass as the screen opens (used up, so a later link is refused) and
    otherwise sends the route to Plan. Dev builds keep the link. Tests: `DebugGate.test.tsx`.
  - Tests: `src/test/alarmSync.test.tsx` (store and wiring over a real database and the fake, including the
    0.2.0 import fixture), `src/screens/debug/DebugScreen.test.tsx`. Device: `legacy-import` checks the
    imported cook's alarms are stored on the phone and gone once the database without a cook is back; `alarm`
    opens the debug screen and rings its test alert.

### T-016 Device alarm tests on the Expo build
- **Phone half (2026-11-16, twentieth session):** run with Jason on the OnePlus, dev build; results in
  `docs/alarm-testing.md` ("Results on the Expo dev build, OnePlus"). Pass: test alert on the lock screen,
  a step alert and one repeat in forced Doze, Done and +15 min from the lock screen without unlocking, a
  permission taken away and given back. Fail: the locked reboot (T-072). Fixed: the alert's button labels
  were cut off at 115% font with three buttons; now two, Done and +15 min (no Open: a tap on the alert
  opens the app).
- **Status:** **done**, closed 2026-11-16 on the emulator proof (Jason): a release build passes the locked-reboot test on the PIN emulator, including a step that comes due while still locked (T-072, `docs/alarm-testing.md`). The same check on his phone with the release build is now part of T-038's acceptance. What this line said while it was open: Met on the phone with the dev build: alerts on the lock screen, a step and its repeat in forced Doze, Done and +15 min from the lock screen, a permission taken away. NOT met: "a locked reboot ringing on time" on the phone. The dev build cannot pass it (it crashes at start while locked, dev-only code); a release build passes on the PIN emulator (T-072) but has not been on the phone. It can close at T-038, when a release build is on the phone, or earlier if Jason accepts the emulator proof. Before that: emulator half done (`b9b5d7d`); phone half blocked until Jason says his Saturday cook
  (2026-11-14) is done. Until then nothing runs against the phone: no adb commands, no installs, no reads
  (Jason, 2026-11-13). `tools/device/PHONE-BLOCKED` makes the device tools refuse it; only Jason lifts it.
  A task that needs the phone skips that step and notes it.
- **Goal:** re-run `docs/alarm-testing.md` on the dev build: Doze, screen off, locked reboot, app update, time
  zone change, notification actions with the app dead.
- **Files:** `docs/alarm-testing.md` (Expo results), `tools/device/flows/alarms.yaml`.
- **Depends on:** T-015, T-006.
- **Acceptance:** every row passes, including a locked reboot ringing on time.
- **Tests:** any failure gets a regression test in T-014's files.
- **Real phone:** yes: alarms through Doze and a locked reboot need the real phone and its OEM power management.
- **Device testing (Jason):** unlock after the reboot step when asked; leave the phone idle for the Doze step.
- **Emulator half, done 2026-11-13** (results table in `docs/alarm-testing.md`):
  - Upgrade with a live cook: real 0.2.0, a wings cook started with its Start cook button (six alarms),
    `0.3.0-alpha.3` installed over it. The alarms came back without opening the app, the opened app replaced
    the set with none doubled, and each step that came due rang once, at most 101 ms late.
  - With the app dead: Done and +15 min on the notification; both applied once when the app opened.
  - Time zone change, app update and reboot with alarms pending: all registered again at the same instants.
  - `USE_EXACT_ALARM`: `granted=true` in `dumpsys package` under 0.2.0, after the upgrade and on the dev build.
  - Doze: see "How Doze treats these alarms" in `docs/alarm-testing.md`. Android 16 will not enter deep idle
    within an hour of an alarm clock, so the forced-idle check works on the emulator only (window shortened
    as root). The `alarm` device test now includes it.
  - **Does `adb shell dumpsys deviceidle force-idle` reach deep idle despite the one-hour alarm-clock rule?
    No** (asked by Jason; emulator only, API 36, dev build off the battery allowlist, battery reported
    unplugged, screen off, `min_time_to_alarm=+1h0m0s0ms`, 2026-11-13):
    - No alarm clock pending: "Now forced in to deep idle mode", state `IDLE`, still `IDLE` 10 s later.
    - An alarm clock 65 minutes out (outside the window): forced in, `IDLE`, still `IDLE` 20 s later.
    - An alarm clock 2 minutes out: "Unable to go deep idle; stopped at INACTIVE". The alarm rang on time.
    - Forced idle first, then an alarm clock set 60 s out: the state went from `IDLE` to `INACTIVE` within
      5 s of setting it. The alarm rang on time.
    So inside the hour before an alarm clock the device cannot be put, or kept, in deep idle; the command
    obeys the same rule as the system. A forced-Doze check on the phone with a test alarm a minute out can
    only show "screen off, unplugged, off the allowlist". To have a step come due in deep idle it must be
    set more than an hour ahead and the phone left idle that long: the Saturday cook (T-037) does that.
    Not run on the phone.
  - Tools added: `upgrade020.sh live` and `alarms`; dev route `pitplanner://dev/alarm?cook=3` (a short test
    cook through the store, for the phone, where there is no Start cook screen yet) and `?cook=end`.
  - `tools/device/flows/alarms.yaml` (named in Files) was not written: the checks need adb and `dumpsys`,
    not screen taps, so they live in `upgrade020.sh` and the `alarm` test of `run.sh`.
  - The release test app was uninstalled from the emulator with Jason's yes (2026-11-13).
- **Phone list approved by Jason (2026-11-13), dev copy only:** read-only check that the real app has no
  alarms (it has: stop and ask); back up the dev copy's data; `adb install -r` the dev build twice (second
  time with alarms pending); heads-up off and stay-awake on during the run, the dev copy off the battery
  allowlist for the Doze step, each put back; forced Doze about 3 minutes with a test alarm 60 s out (on
  Android 16 this will not reach deep idle: see `docs/alarm-testing.md`); one `adb reboot` with a step about
  5 minutes out, Jason present and the phone left locked until asked; Jason taps Done and +15 min himself;
  the shade is never read; no time zone or font change; at the end the data restored, test alarms and
  notifications cancelled. The test cook comes from `pitplanner://dev/alarm?cook=3`.
- **Before the real phone is touched (Jason, 2026-11-13):** list exactly what will be done to it (Doze
  forcing, reboots, settings changes, installs) and what will be restored, and wait for his yes. Any reboot
  needs him present to unlock.
- **Added by Jason (2026-11-13):**
  1. **Upgrade with a live cook.** Start a cook in 0.2.0 with alarms pending, install the new build over it,
     and confirm each alarm fires once, on time, with no duplicates from the old alarms plus the rescheduled
     ones. Emulator first (`tools/device/upgrade020.sh`: start a cook and leave it running, read
     `dumpsys alarm` before and after the install, then let the steps ring); the real phone in T-038. What
     to look at: 0.2.0's `pit_alarms` store is read by the same `AlarmStore` (same name, device-protected
     storage); `MY_PACKAGE_REPLACED` reschedules from it; the import (T-012) brings the cook across and T-015
     reschedules from `plan.events` with `replaceAll`, which cancels the stored set first. The alarm ids and
     PendingIntents are the same in both builds, so a second schedule should replace, not add: the test proves it.
  2. **Exact-alarm permission: findings and proposal (no manifest change made).**
     - Now: target SDK 36, min 24. The merged manifest declares `USE_EXACT_ALARM` and `SCHEDULE_EXACT_ALARM`
       with `android:maxSdkVersion="32"`, the same as 0.2.0, so a fresh install and an upgrade from 0.2.0
       hold the same permissions.
     - `SCHEDULE_EXACT_ALARM` on Android 14 and later: "is no longer being pre-granted to most newly installed
       apps targeting Android 13 and higher (will be set to denied by default)"; on a device upgrade "If an
       existing app already has this permission, it'll be pre-granted when the device upgrades to Android
       14."; after backup and restore "the permission will still be denied."
       (https://developer.android.com/about/versions/14/changes/schedule-exact-alarms). The pages read say
       nothing about an in-place app update, and nothing specific to Android 15 or 16.
     - `setAlarmClock` needs it: "apps targeting SDK level 31 or higher need to request the
       `SCHEDULE_EXACT_ALARM` permission to use this API"
       (https://developer.android.com/reference/android/app/AlarmManager); without it a `SecurityException`
       (the scheduler already falls back to `setAndAllowWhileIdle` and reports `exact: false`).
     - `USE_EXACT_ALARM` (API 33+): "will be granted on install" (same Android 14 page); the alarms guide
       lists it as "Granted automatically" and "Cannot be revoked by the user", "Subject to an upcoming
       Google Play policy", "Limited use cases"
       (https://developer.android.com/develop/background-work/services/alarms/schedule). The reference says
       "This is only intended for use by apps that rely on exact alarms for their core functionality", "only
       one of `USE_EXACT_ALARM` or `SCHEDULE_EXACT_ALARM` should be requested on a device", and shows
       `SCHEDULE_EXACT_ALARM` with `android:maxSdkVersion="32"` beside it
       (https://developer.android.com/reference/android/Manifest.permission). Nothing in the docs covers apps
       distributed outside Google Play; the limit named is a Play policy, which does not apply to a sideloaded APK.
     - So on Android 14, 15 and 16, fresh install or upgrade, the app holds `USE_EXACT_ALARM` from install and
       the user cannot turn it off; the denied-by-default rule for `SCHEDULE_EXACT_ALARM` never applies
       because that permission stops at API 32. On Android 12 and 12L the app uses `SCHEDULE_EXACT_ALARM`,
       which the user can revoke (the red banner and the settings link cover that).
     - Seen on the emulator (API 36, fresh install of the dev build): `exact alarms on`, `setAlarmClock`
       accepted. The docs do not say what `canScheduleExactAlarms()` returns with only `USE_EXACT_ALARM`.
     - **Proposal: keep the manifest as it is.** It is the pattern the reference shows, and Pit Planner's
       core function is timed alarms. If it ever goes on Play, `USE_EXACT_ALARM` needs a policy review.
       To check in this task: `dumpsys package` shows `USE_EXACT_ALARM` granted after a fresh install and
       after the upgrade from 0.2.0 (emulator API 36, then the phone).
     - **Approved by Jason (2026-11-13):** keep the manifest; confirm with `dumpsys package` in this task.
       No Android 14 or 15 images for now (see T-037 for the testers' versions).

---

## Phase 5: Plan tab (mockups 04-08)

### T-017 Plan: empty and main (04, 05)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: gate-complete 2026-11-14 (`npm run check` passed with Snyk back up, all six steps; anything below about
  Snyk being down is history). done (see `git log --grep T-017`); Jason's review fixes done 2026-11-13 (notes "Review fixes"
  below), new screenshots approved by Jason 2026-11-14 (the Add food fade at 100% included). 115% fit target set by
  Jason 2026-11-14: two cards whole, the third may end in the fade, Add food by scrolling; met (numbers
  below). Closed on the emulator. His phone check (compare with
  mockups 04-05) waits until the phone is free again (T-016 hold).
- **Goal:** Plan tab as in mockups 04 and 05: Ready by / Start at with date and time pickers, smoker temp field
  with fire time, food cards, Add food, tiles (fire, pellets, conflicts), pinned Start cook, share icon.
- **Files:** `app/(tabs)/plan.tsx`, `src/screens/plan/PlanScreen.tsx`, `src/screens/plan/PlanEmpty.tsx`, tests,
  `docs/fidelity/rn-04-*.png`, `rn-05-*.png`.
- **Depends on:** T-005, T-010.
- **Draft notice (Jason, 2026-11-12):** when `state.draftLost` is true (a saved plan could not be loaded) Plan
  shows the kit `Banner` (warn) "Your saved plan could not be loaded." (`DRAFT_LOST`, today in the T-002
  placeholder with its tests); it goes away when the plan is changed. Keep it and its tests in the real screen;
  it must not sit above a control in a way that breaks PR-3 when it disappears.
- **Acceptance:** at 115% and at 130% two cards fit whole above Start cook and its fade; at 115% the third
  card may end in the fade and Add food is reached by scrolling (Jason, 2026-11-14; it replaces "three cards
  and Add food at 115%", which a real-size display cannot hold now that summaries wrap). These apply on the
  real-size emulator with gesture navigation and with 3-button navigation.
- **Tests:** RNTL: empty state actions; cards show start time and time on heat from `buildPlan`; tile values;
  Start cook disabled with no food.
- **Device testing (Jason):** compare with mockups 04-05 on the phone.
- **Requirements (pass/fail; Jason's T-004 review, 2026-11-12):**
  - **PR-1 Smoker temp is the dropdown.** One field showing the temp and the fire time (mockup 05), opening the
    temp menu (T-018) in the cooker's own steps: 5F on the Sportsman 850 (SPEC section 1 "Smoker temp", section
    3 "Plan"). Fail: any preset temp buttons or chips anywhere on Plan.
  - **PR-2 Every food card has its cooker icon.** The avatar shows the icon (mockup 05: flame on ember for the
    smoker, griddle on blue) at 100%, 115% and 130%. Fail: an empty or missing avatar at any scale.
  - **PR-3 Changing a value never moves what you are tapping.** A stepper tap, temp choice, chip or mode toggle
    leaves the tapped control and everything above it where it was. Computed values (times, durations, temps,
    weights, pellets) use `Num` with tabular digits; rows that show computed values reserve a fixed height per
    font scale; warnings and info appear below the control or in the Conflicts tile, never above it; no
    automatic scrolling after a change. Fail: the T-006 `stable-controls` flow reports a moved bound at 115% or
    130%.
    - Selected chips and toggles reserve their bold width (Jason, 2026-11-12): the T-006 run found the spike's
      temp chips and Ready by / Start at toggle shift 5 to 7 px when selected, because the selected label is
      medium weight and wider. Each chip is as wide as its label in the selected weight whether selected or not
      (for example an invisible medium-weight copy of the label sizing the chip, the visible label over it), so
      selecting one moves nothing.
    - Scrolled to the bottom, content that shrinks below a control (a warning going away) makes the view clamp
      and jump (Jason's T-004 review; T-006 `spike-bottom` reproduces it: 188 px at 130%). Add Plan targets
      with start `bottom` to `tools/device/targets.tsv`; the fix keeps the content from getting shorter while
      the user is changing values (for example reserve the warning's line, or keep a minimum content height).
      Fail: a `bottom` target reports a move.
  - **PR-4 The tiles are equal width.** Fire smoker, Pellets and Conflicts share the row in equal thirds
    (mockup 05) at 100%, 115% and 130%, whatever their values. Try `flex: 1` (with `flex-basis: 0`) on each
    tile before measuring anything. Fail: any two tiles in the row differ in width by more than 1 dp
    (`uiautomator dump` bounds), or a tile value is cut (Jason, 2026-11-12).

- **Notes (2026-11-13):**
  - `src/screens/plan/PlanScreen.tsx` (a port of the 0.2.0 screen), `PlanEmpty.tsx`, route
    `app/(tabs)/plan.tsx`. The T-002 placeholder and its tests are gone; the draft-lost notice and its tests
    moved to the real screen.
  - **What opens from Plan arrives as a handler prop and is not wired yet**, so these controls show and do
    nothing until their task: the smoker temp field, Add food and the Conflicts tile (T-018), a food card
    (T-019), Start cook (T-021), Cook a past plan again (T-028), the share icon (T-029). Working now: Ready by
    / Start at (keeps the schedule), the date and time (system dialogs), everything computed from the plan.
  - Date and time: `@react-native-community/datetimepicker`, used only in `src/platform/dateTime.ts`
    (`PickDateTime` in `types.ts`; the screen gets it as a prop). The dev build must be rebuilt for it.
  - Kit added or changed: `Screen` and `AppBar` (`kit/screen.tsx`), `SelectField`, `FooterScroll fill`
    (a screen body; its footer uses 0.2.0's `.screen-foot` spacing), `Tiles equal`, each `Tile` one
    accessibility element read as "label value", and `Chips` sized by an unseen copy of the label in the
    selected weight.
  - PR-1: the smoker temp is one `SelectField` ("225F", "Fire 6:20 AM", chevron); a test checks the only
    radios on Plan are the mode toggle. PR-2: the cooker avatar is in every card (Jest by test id; seen in
    the screenshots at 100%, 115%, 130%). PR-3: values are `Num`; nothing shows above a control; the
    draft-lost notice keeps its space after it goes away; Plan targets added to `targets.tsv` (`plan`,
    `plan-bottom`). PR-4: `Tiles equal` (`flex: 1`, basis 0); device test `plan` measures the three widths.
  - Draft notice: it can only show on the empty plan (a lost draft starts empty). It sits under the date
    card; when the plan is changed it turns invisible but keeps its height while the tab stays open.
  - Acceptance on the emulator (`npm run device -- --only plan`): at 115% three cards and Add food end above
    Start cook; at 130% two cards do (in fact three: see the next point); tiles equal within 1 dp at 100%,
    115%, 130%; the date dialog and the time dialog open and return to Plan.
  - Font scale: Android scales large text less than small text above 100% (non-linear font scaling, Android
    14 and later), and React Native follows it; 0.2.0's WebView scaled everything by the same factor. So at
    130% the date line stays on one line and more fits than in 0.2.0's 130% screenshots.
  - Emulator: its gesture bar takes 24 dp at the bottom that Jason's phone does not lose (0.2.0 and T-002
    screenshots show the tab bar flush with the bottom). With it, Add food ended 7 dp under Start cook at
    115%, although every block measured the same as in 0.2.0. `avd.sh start` now makes the emulator's
    display taller by exactly that strip (`wm size`), so apps get the phone's 792 dp. **To confirm on the
    phone when it is free.**
  - Found and fixed on the way (each with a test that failed first): the selected tab's pill was a box
    (`rounded-2xl` is not in the theme; gate test `tools/radius-classes.test.mjs`); a saved item whose food
    or method the rules do not have crashed the screen (now its card shows the stored id and "Not in this
    version of Pit Planner", the plan error shows, Start cook is off); Start at with no first step (a smoker
    food, no smoker) set an invalid time.
  - Dev only: `pitplanner://dev/plan?seed=mockup` (mockup 05's menu) and `?seed=empty`; on the emulator the
    dev client's floating tools button is turned off (it covered the share icon).
  - Fidelity: `docs/fidelity/rn-05-plan.png` and `rn-04-plan-empty.png` (emulator, 100%, 115%, 130%).
  - Differences from mockup 05 that come from the rules data and the engine, not the screen: the breasts card
    reads "4, griddle, pounded" (mockup: "4, pounded, griddle") and Pellets reads "~17 lb" (mockup: "~18 lb").
    Cook a past plan again is dimmed while there is no past cook (as in 0.2.0; the mockup shows it lit).
  - Device tests changed for Plan: `stable-controls` targets that start at the bottom scroll up to a control
    that is off screen; the `alarm` test empties the plan before it opens the debug screen (a menu's steps
    pushed its buttons off screen). The whole device suite passes on the taller emulator display.
- **Review fixes (Jason's T-017 review, 2026-11-13):**
  - Approved: the line "Not in this version of Pit Planner" (`UNKNOWN_ITEM`).
  - Not approved: the emulator display made 24 dp taller. Undone: `avd.sh` never sets a display size (it
    resets the override the AVD still held; gate test `tools/device/avd.test.mjs`). The emulator is
    1080x2376 at 480 dpi (360x792 dp) with gesture navigation and its 24 dp bar. The notes above that
    mention the taller display are history.
  - Card summaries wrap to a second line instead of being cut (`Text clamp={2}`; a third line would be cut).
    Times and durations are `Num`, in a fixed column, never wrapped or shrunk. The time stays on the name's
    line and the duration on the summary's first line (the card's two columns start at the top).
  - Nothing half-shows behind the pinned button: the kit footer fade (`FOOT_FADE` in `kit/sheet.tsx`, every
    `Screen` and `Sheet` footer) is 32 dp, fading over its first 24 dp and solid for the last 8 dp before
    the button (it was 14 dp and the tile tops showed in it). Taps in the fade reach what is under it. The
    scroll content ends where the fade starts, so at the end of the list nothing is dimmed (the tiles end 34
    dp above Start cook; before 32). The tiles cannot fit whole above Start cook as in mockup 05: the mockup
    is 844 dp tall with no system bars; the display gives the app 725 dp at 100% (792 less a 43 dp status
    bar and the 24 dp gesture bar) and the content needs about 810 dp.
  - Found on the device: with no footer, the fade at the end of a body (24 dp) was taller than the space
    under the content (16 dp) and dimmed the bottom edge of the last control (Add food on the empty Plan
    once the button below it was hidden). It is 16 dp now.
  - Cook a past plan again: not shown with no past cook; the accent text button of mockup 04 with one. Noted
    in T-028, which wires it. Dev seed `pitplanner://dev/plan?seed=past` (one past cook with a fixed id;
    the other seeds take it away again).
  - Device tests: `plan` reports the room of each card and Add food above Start cook's fade and counts a
    control as fitting only when it ends above the fade; new `plan-3button` runs the same fit check with
    3-button navigation (48 dp bar; emulator only, the mode is put back).
    The whole device suite on the real-size display (2026-11-13): everything passes except `plan` and
    `plan-3button` at 115% (the fit target below).
  - Fidelity (emulator, real size): `docs/fidelity/rn-05-plan.png` (100%, 115%, 130%, tiles at 115%),
    `rn-05-plan-3button.png` (100%, 115%, 130%), `rn-04-plan-empty.png` (no past cook at 100%, 115%, 130%;
    with a past cook at 115%).
  - **Fit on the real-size emulator** (dp from the end of each part to the start of the fade over Start
    cook; minus = that far into the fade or under the button; the fade and its gap are 34 dp):

    | Scale | Navigation | Brisket | Wings | Breasts | Add food | Target | Met |
    |---|---|---|---|---|---|---|---|
    | 100% | gesture | 195 | 111 | 27 | -33 | none | |
    | 100% | 3-button | 171 | 87 | 3 | -57 | none | |
    | 115% | gesture | 175 | 74 | -10 | -70 | two cards (since 2026-11-14) | yes |
    | 115% | 3-button | 151 | 50 | -34 | -94 | two cards (since 2026-11-14) | yes |
    | 130% | gesture | 164 | 57 | -29 | -89 | two cards | yes |
    | 130% | 3-button | 140 | 33 | -53 | -102 | two cards | yes |

    Why the first 115% target (three cards and Add food) could not be met: the brisket and wings summaries wrap there, 17 dp each, so the menu is 33 dp
    taller than in the first build. Before the wrap, on this display, Add food already ended under
    Start cook by about 3 dp (the reason the display had been made taller). Three cards and Add food now need 70 dp more
    than the display has with gesture navigation and 94 dp more with three buttons; every block is the
    mockup's size, so there is nothing to take it from without changing the mockup's spacing. Jason set the
    new target on 2026-11-14 (two cards whole, the third may end in the fade, Add food by scrolling).

### T-018 Smoker temp menu, Add food, Issues sheet (06, 07)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: gate-complete 2026-11-14 (`npm run check` passed with Snyk back up, all six steps; anything below about
  Snyk being down is history). built and tested on the emulator 2026-11-14 (notes below). Jason approved the screenshots and
  answered the three questions on 2026-11-14. Snyk has not run on it (down for maintenance on 2026-11-14,
  delayed to Monday 2026-11-16 by Jason): done once `npm run check` passes.
- **Goal:** temp menu with settable temps and fire times, Show all and the outside-200-300F warning; food
  picker with search and groups; conflicts sheet with fixes (move to griddle, change temp, edit the food).
- **Files:** `src/screens/plan/TempMenu.tsx`, `FoodPick.tsx`, `IssuesSheet.tsx`, tests, fidelity PNGs.
- **Depends on:** T-017.
- **Acceptance:** only settable temps offered (failure mode 12); each fix changes the plan; PR-1 and PR-3 (T-017)
  hold: the temp field stays put after a choice.
- **Tests:** RNTL per sheet (search filters, temps from `settableTemps`, a fix applies).
- **Device testing (Jason):** none beyond the screenshots.
- **Notes (2026-11-14):**
  - `src/screens/plan/TempMenu.tsx`, `FoodPick.tsx`, `IssuesSheet.tsx` (ports of the 0.2.0 files) and
    `PlanTab.tsx`, which holds the Plan screen and whatever is open over it; the route renders `PlanTab`.
    `PlanScreen` gained `tempFieldRef`: `PlanTab` measures the field (`measureInWindow`) to hang the menu.
  - Kit: `Menu` and `MenuRow` (`menu.tsx`; a Modal like the Sheet, the opened field drawn over the real one,
    the list opens with the selected temp as the third row), `SearchField`, `GroupLabel`, `Inset`. Theme:
    `statusColors.scrimMenu` (ui.css `.scrim-menu`). Fixed: an open `SelectField` had no fill (`bg-field-open`
    is not a theme class; it is `bg-field`), so the field under the scrim showed through; regression test in
    `menu.test.tsx`.
  - Item ids: `src/lib/itemId.ts` (from the time, pure; Hermes has no `crypto.randomUUID`).
  - Tests: `TempMenu.test.tsx` (11), `FoodPick.test.tsx` (6), `IssuesSheet.test.tsx` (12), `PlanTab.test.tsx`
    (6), `menu.test.tsx` (6), `itemId.test.ts`. Device test `plan-sheets` (emulator, 115% and 130%): passes.
    PR-3: after a temp choice the field and everything above it are where they were. Dev seed
    `pitplanner://dev/plan?seed=clash` (two batches of wings, 225F and 350F) gives one real conflict.
  - Fidelity: `docs/fidelity/rn-06-temp-menu.png`, `rn-07-add-food.png`, `rn-conflicts.png` (115%, 130%).
  - **Open, Jason decides:**
    1. Decided (Jason, 2026-11-14): a food chosen in Add food opens food details first, since the user
       may need to change it; it goes on the menu on Save (as in 0.2.0). That is T-019. Until T-019 is
       built the chosen food goes straight on the menu with the rules defaults, and the Conflicts sheet's
       "Edit [food]" buttons are left out; T-019 removes both stopgaps (`addFood` in `PlanTab.tsx`).
    2. Decided (Jason, 2026-11-14): "finish earlier" is dropped. SPEC section 3 now lists the fixes as
       they are in 0.2.0: move to griddle, change temp, edit the food.
    3. In Celsius the menu's rows repeat in pairs: `showTemp` (`engine/units.ts`) shows set points to the
       nearest 5C, and the smoker's 5F steps are 2.8C apart, so 220F (104.4C) and 225F (107.2C) both read
       105C, 235F and 240F both 115C, and so on. Same as 0.2.0. (An earlier note here said 230F also reads 105C:
       wrong, it is 110C.) Decided (Jason, 2026-11-14): Celsius set points show in 2C increments, Fahrenheit
       in the cooker's 5F steps. `showTemp` now rounds set points to the nearest 2C, so every 5F step is
       its own row (104C, 108C, 110C). The rows are 2C or 4C apart, because the smoker's real steps are
       2.8C; a menu in even 2C steps would need the smoker's Celsius steps from a source.
  - Not the mockup: the last row showing is cut by the menu's footer when the list is longer than the
    display (the list scrolls; mockup 06 is drawn on a taller canvas). The fire times differ from mockup 06
    by 5 minutes on some rows (215F: 5:40 AM, not 5:45); they are the engine's.

### T-019 Food details (08, 09, 10)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: gate-complete 2026-11-14 (`npm run check` passed with Snyk back up, all six steps; anything below about
  Snyk being down is history). built 2026-11-14, emulator only; Jason approved the screenshots (115% and 130%) the same day:
  "look good. I like the results bar", "T-019 is good to go". Snyk (gate step 6) not run: Snyk was down
  (`SNYK-0099`), steps 1 to 5 pass. Not gate-complete until `npm run check` passes with Snyk. His thumb test
  on the weight stepper still needs the phone (hold on).
- **Notes (2026-11-14):**
  - Jason's three rulings: the sheet is always full height (kit `Sheet tall`; a content-tall sheet moves
    every control when its content's height changes), the result bar sits in the sheet footer above Save /
    Add to plan (a sheet has no tab bar under it), and the regression test was seen failing against a
    temporary copy of the 0.2.0 behavior (an effect revealing the card on every item change: `scrollTo` was
    called on each weight tap), which was then removed and never committed.
  - The form's content never gets shorter while the sheet is open (`useNeverShorter` in `FoodEdit.tsx`):
    scrolled to the end, shrinking content would make the view clamp and move the tapped control.
  - Bar cells: Fire (smoker or griddle; "On" when the cooker is not lit ahead), Off heat, Serve.
  - "Use for future" is the kit `CheckRow`, full width. Remove is a text button left of Save, as in 0.2.0,
    with no confirmation (also as in 0.2.0).
  - Dev seed: `pitplanner://dev/plan?seed=mockup&edit=b` opens an item, `?seed=empty&add=brisket` a new food.
  - Device: `food-details` (new) and the `food` / `food-bottom` targets of `stable-controls` pass at 115% and
    130%. Hours per pound is only in `food-bottom`: opened at the top it is behind the pinned bar, and the
    rig's `on_screen` does not know about a pinned footer (a tap there lands on the bar).
- **From T-018 (Jason, 2026-11-14):** choosing a food in Add food opens this screen for the new food; it
  goes on the menu on Save, not before. Take out the T-018 stopgap (`addFood` in `PlanTab.tsx` adds it at
  once) and pass `onEdit` to the Conflicts sheet so its "Edit [food]" buttons show.
- **Goal:** quantity, cooker chips (missing cookers disabled with "Add in Gear"), method, options, rest, Timing
  (three models for by-weight foods, Standard/Total hours otherwise, "Use for future"), live result card.
  PR-3 (T-017) applies to every stepper (quantity, hr/lb, total hours) and chip: no automatic scrolling after a
  change. Result (Jason, 2026-11-12): a fixed-height summary bar pinned at the bottom, above the tab bar, showing
  fire, off heat and serve; the full result card stays in the scroll; tapping the bar scrolls to the full card
  (the only scroll, and the user starts it). The bar meets PR-3: fixed height at each font scale, tabular
  digits, no layout shift when its values change.
- **0.2.0 bug to leave behind (Jason, 2026-11-14, seen on his phone during a real cook):** on Food details,
  tapping + or - on the weight makes the screen scroll by itself: the result text at the bottom is brought
  into view, the stepper moves away from the finger, and he has to scroll back and tap again. Cause in
  0.2.0: the result card is wrapped in `KeepVisible deps={[it]}` (`legacy/src/screens/plan/FoodEdit.tsx`
  line 286), which scrolls the card into view after every change to the item. Requirement (pass/fail): do
  not port `KeepVisible`; nothing on Food details scrolls, takes focus or moves on a value change. After
  any number of + or - taps on the weight (and on every other stepper and chip) the tapped control is at
  the same place on screen and the next tap lands on it. Fail: any tap after which the stepper's bounds
  have moved.
- **Files:** `src/screens/plan/FoodEdit.tsx`, `src/components/kit/ResultBar.tsx`, tests, fidelity PNGs 08-10,
  SPEC.md section 3 "Food details" (add the summary bar).
- **Depends on:** T-017.
- **Acceptance:** the T-001 checklist (HANDOFF) holds on the new UI; 12 lb brisket at 0.75 hr/lb shows 9 hr
  and fire 6:20 AM for a 5:00 PM serve; the T-006 `stable-controls` flow passes on Food details at 115% and
  130% (hr/lb + five times, - five times; weight + five times, - five times, from the top and scrolled so the
  weight stepper is the lowest thing showing: targets in `tools/device/targets.tsv`). The summary bar keeps its height and position while hr/lb changes, and tapping it brings
  the full result card into view.
- **Tests:** RNTL versions of the nine legacy FoodEdit cases (three/two models, source line, saves, hint once,
  result card text). Regression test for the 0.2.0 scroll bug, written failing first: a weight + tap calls no
  `scrollTo` or `scrollToEnd` on the screen's scroll view and moves focus nowhere.
- **Device testing (Jason):** add brisket, set 0.75, read the result card at his usual font size. Tap weight
  + and - several times in a row without lifting his thumb's position: judge that the stepper stays under
  the thumb and the screen does not scroll, compared with 0.2.0 on his phone, where it jumps.

### T-059 Whole turkey in `data/foods.json`
- **Size note (Jason, 2026-11-16; replaces "no size warning"):** above 16 lb the plan adds an info line, a
  warning and not a block: "Whole turkey is 16.5 lb. USDA recommends 16 lb or less for safe smoking." It
  shows in Conflicts like the hold note and under the food in Food details. Data: `sizeNote` on the method
  in `data/foods.json` with its own source (USDA FSIS, quoted by Jason: "Turkeys 16 pounds or less are the
  recommended size for safe smoking"); `engine/plan.ts` code `SIZE_OVER_RECOMMENDED`; the sources check in
  `engine/rules.test.ts` now also asks for a `size` source. Tests at 16 lb (none) and 16.5 lb (one).
- **Rate at 275F (Jason, 2026-11-16):** 18 min per lb, his measured value (the shared curve gave 21.7). In
  `data/foods.json` as a measured point, `timing.tempPoints` (`engine/plan.ts` `tempFactorFor`): 30 min per
  lb at 225F, 23.2 at 250F, 18 at 275F, then the shared curve from that point, 15.3 at 300F. He agreed to the
  250F and 300F numbers. Logged cooks are read back with the same curve. No other food changes.
- **Jason (2026-11-15, 5:10 PM): whole turkey goes into 0.3.0**, with a note that the cook is responsible for
  cooking food to a safe temperature (wording and where it shows need his OK: it is new UI). He pasted two
  sets of numbers, neither with a link, so nothing goes into `data/foods.json` until each has its source
  (CLAUDE.md: no numbers without a source). Ask him for the two links, or read the pages in a browser:
  - Set 1 (source not given): at 275F to 325F a whole turkey takes 15 to 20 min per lb (0.25 to 0.33 hr/lb),
    spatchcocked 10 to 12 min per lb (0.17 to 0.20 hr/lb); at 225F to 250F closer to 30 min per lb (0.50
    hr/lb). Pull the breast at 160F (carries over to 165F in the rest), thigh and leg 175F to 180F. Cook to
    internal temperature, not time.
  - Set 2 (reads like the USDA page on smoking; source not given): smoker air 225F to 300F, checked with its
    own thermometer; 20 to 30 min per lb; safe at 165F in the innermost thigh, the innermost wing and the
    thickest part of the breast; pink smoked meat is safe at 165F.
  - They differ on the pull temperature (160F with carryover, or 165F in three spots). Use the 165F rule
    unless he says otherwise, and say so in the step text.
- **Jason (2026-11-15, 5:30 PM): unblocked, build it.** He went to the USDA FSIS site named in this task and
  got set 2 below from it himself, so cite it as "USDA FSIS (fsis.usda.gov), read by Jason 2026-11-15"; set 1
  is his own numbers for hotter smoker temps, cite it as "Jason, 2026-11-15". No more source links are needed
  and no food-safety note is wanted ("you're being very risk averse on this, and I'm okay with this"). Done
  temperature in the step text: 165F in the thigh, the wing and the thickest part of the breast (the FSIS
  rule), since he did not pick between the two.
- **Jason (2026-11-15, later the same session), two answers:**
  - **Size warning: left out of 0.3.0 (changed 2026-11-16, see "Size note" at the top of this entry).** He gave no size limit and none may be invented. Not built: no limit in
    `foods.json`, no warning in Food details. The "Size warning" requirement and its engine test below do not
    apply to 0.3.0.
  - **Rest: 30 minutes default, 20 minutes minimum.**
  - Sources are cited as "USDA FSIS (fsis.usda.gov), read by Jason 2026-11-15" and "Jason, 2026-11-15"; no URL
    or quote is needed (this replaces the "Sources" requirement's URL, page title, date and quoted sentence).
- **Status:** **done**, closed 2026-11-16 (Jason: closes once the size note is in). The size note and the 275F rate point are on `main` and gated. Before that: built 2026-11-15, on `main` and gate-complete; device test `turkey` passes on the emulator at 115%
  (2026-11-15, nineteenth session; pictures in `tools/device/out/turkey-115.png` for Jason)
- **Built (2026-11-15):**
  - `data/foods.json`: food `turkey` ("Whole turkey", group "Turkey"), one method `smoked`, `perWeight`
    0.50 hr/lb at 225F, `rangeAt225` [0.33, 0.5], one smoke phase, pull check at 165F in the innermost thigh,
    the innermost wing and the thickest part of the breast, rest 30 / 20 min, `minPitTempF` 225, and a
    `sources` list. No options: no stuffed, no spatchcock. No turkey-specific code for timing.
  - `engine/rules.ts`: `minPitTempF` on a method, `sources` on a food (`RuleSource`: cite, covers, says).
  - `engine/plan.ts`: warning `TEMP_BELOW_FOOD_MIN` (level warn, the item's id) when a smoker phase of a food
    runs under its `minPitTempF`. The temp is left as chosen. `IssuesSheet` offers Change smoker temp for it;
    the Conflicts tile counts it like any warn.
  - Tests: `engine/plan.test.ts` (12 lb at 225F: 6 hr on heat, rest, fire time, pull at 165F; below 225F and
    at 225F; the shared temp model against the cited rates), `engine/rules.test.ts` (sources check, fails
    when a number loses its source), `IssuesSheet.test.tsx`, `FoodPick.test.tsx`, `surfaces.test.tsx`.
  - The shared temp model gives 30 min per lb at 225F, 25.5 at 250F, 21.7 at 275F, 18.4 at 300F, 15.7 at
    325F. Against Jason's 15 to 20 at 275F to 325F it is 1.7 min per lb slow at 275F; against FSIS 20 to 30
    at 225F to 300F it is 1.6 fast at 300F. No turkey temp model was added.
  - **Jason's answers on the build (2026-11-15, eighteenth session):**
    - Icon: turkey shows the smoker flame like every other food (he weighed a drumstick, a chicken, a cow,
      then "maybe we just show the smoker flame"). The drawn `TurkeyIcon` was taken out again.
    - Prep: "We're not really telling them how to prep their turkey or prep their ribs ... we're just doing
      anything that relates to the actual smoking process." Then (same session): "Take the how-tos out. Just
      say prep brisket, prep breasts." Every food's prep step is now a plain reminder at the same time as
      before: "Prep the brisket.", "Prep the tri-tip.", "Prep the ribs.", "Prep the pork butt.", "Prep the
      chicken breasts.", "Prep the turkey." (30 min ahead, not sourced); the two that come with a chosen option
      read "Brine the chicken breasts." and "Dry brine the wings." He also said "C" (take the prep steps out
      of every food), which did not match his words; built to the words. Confirmed by him afterwards: "just
      say prep that ... prep brisket, prep chicken, prep turkey, prep ribs." The reminders stay.
      `engine/plan.test.ts` checks every prep label has that form.
    - The numbers that relate to the smoking stay as built, not sourced: weight default 12 lb, min 8, max 24,
      step 0.5, reference weight 12 lb; carve time 15 min; hold limit 60 min; grate space 12 sq in per lb;
      group "Turkey"; smoke step "Turkey on the smoker. Probe in the thickest part of the breast."
    - "Unusual rate" note: turkey gets its own usual range starting at 0.33 hr/lb (`rateHint` on the food in
      `foods.json`, `rateHintFor` in `engine/plan.ts`, used by Food details and Cook rates), so a rate for a
      hotter smoker is not flagged. Other foods keep 0.5 to 1.6.
- **Gate (2026-11-15):** merged onto `main` with the changes above; `npm run check` passed all six steps. No
  device test yet (Food details with turkey, the issue below 225F, at 100/115/130%).
- **Goal:** whole turkey on the smoker, planned and learned like every other food (Jason, 2026-11-12).
- **Files:** `data/foods.json`, `engine/rules.ts` (schema: sources, a minimum smoker temp per method, a size
  warning), `engine/plan.ts` (issues), `engine/rules.test.ts`, `engine/plan.test.ts`, kit icon in
  `src/components/kit/icons.tsx` (or the food-icon set PR-2 uses), SPEC.md section 3 if behavior is added.
- **Depends on:** T-019 (Food details shows the rate, warnings and the icon).
- **Requirements (pass/fail):**
  - **Sources.** Every food-safety number (done temp, smoker temp floor, size limit, any time or rate)
    cites a primary source: the current USDA FSIS page, by URL, page title and its "last updated" date, with
    the sentence quoted, in a `sources` entry on the food in `foods.json`. No blogs. `rules.test.ts` fails if
    turkey has a food-safety number without a source. The starting rate also cites its source; if FSIS gives
    no smoking rate, ask Jason which source to use before picking one.
  - **Smoker temp no lower than 225F** for turkey. A plan with turkey on the smoker below 225F reports an
    issue (Conflicts tile and Issues sheet, as other conflicts do); the temp is never changed silently.
  - **Done at 165F.** No stuffed option (no choice for it anywhere).
  - **Size warning, not a block.** Above the FSIS size limit for smoking a whole turkey, Food details shows a
    warning and the plan still builds. Sources conflict (12 or 16 lb), so the limit comes from the FSIS page
    itself, quoted and cited in `sources`; the warning text names the limit.
  - **Rate.** A starting hr/lb at 225F with its cited source; adjustable in Food details like every other food
    (stepper, total hours, "Use for future") and learned from logged cooks the same way (`learning` in
    `foods.json`). No turkey-specific code paths for timing.
  - **Icon** in the 0.2.0 style (PR-2): line icon, 24 dp grid, 2 dp stroke, on the food avatar; checked on the
    phone at 100%, 115% and 130%.
  - **Engine tests:** turkey on the smoker below 225F gives the issue and at 225F does not; above the size
    limit gives the warning and still builds a plan; a 12 lb turkey plan at 225F has the expected time on heat
    (rate x 12, plus rest), fire time and pull at 165F.
  - Any UI element not in the mockups (for example a new kind of warning row) needs Jason's yes first. The
    existing patterns to reuse: the warn-tone caption under a control (0.2.0 "Unusual rate") and the Issues
    sheet.
- **Note (2026-11-12):** fsis.usda.gov refuses automated fetches (HTTP 403 for "Turkey: Alternate Routes to
  the Table", "Smoking Meat and Poultry" and "Let's Talk Turkey"). Open the pages in a browser (Claude in
  Chrome or Jason pastes them) and quote from there. No turkey numbers are in this plan on purpose: none could
  be cited yet.
- **Tests:** engine (above), `rules.test.ts` sources check, RNTL for the warning and the icon.
- **Device testing (Jason):** add a 12 lb turkey and an 18 lb turkey at 225F; read the warning wording and
  the icon at 100/115/130%; compare with the FSIS quote in `foods.json`.

### T-061 Tell two of the same food apart (labels on the menu and in the steps)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-14 (engine, Plan cards, Conflicts buttons). Gate: `npm run check` passes, all six
  steps. Device run (emulator, 2026-11-14): `plan` and `plan-sheets` pass at 115% and 130%; `plan-sheets`
  reads the labelled Conflicts message and buttons on its two-wings seed (run before the summary and
  alarm-title changes, which no device test reads). Not run on the phone (hold). Waits for Jason's read
  of a two-brisket plan, set for Sunday 2026-11-15 (below). The Cook screen's cards and step list take the
  label when T-021 builds them.
- **Built (2026-11-14):**
  - `engine/labels.ts`, `itemLabels(rules, items)`: a label for each item that shares its food with another
    on the menu, nothing for the rest. Weight foods "11.5 lb brisket"; count foods "3 racks St. Louis ribs",
    "4 chicken breasts" (the unit is left out when the food's name already ends with it). Labels that would
    still match are numbered in menu order ("6 lb brisket 1", "6 lb brisket 2"). Written in lb;
    `localizeText` turns it into kg for display like any engine text. Not stored: it is worked out from the
    menu each time, so a changed weight changes the label.
  - `engine/plan.ts` `derive`: every event of a labelled item starts with "<label>: " (prep, each phase, the
    pull, the slice), so alarm bodies carry it with no change to `engine/alarms.ts`; step keys are
    unchanged (kind, item, phase), so Done, +15 and reminders are not affected. Warnings use the label in
    place of the food name ("11.5 lb brisket: total hours fixed..."). `PlannedItem.label` is set for
    labelled items (for the Cook screen, T-021). Live changes keep it, since they run `derive` again.
    `data/foods.json` is unchanged: no step wording was rewritten.
  - Plan (`PlanScreen.tsx`): a labelled food's card is titled with its label, and its summary line leaves
    the amount out ("11.5 lb brisket" over "Smoker, paper wrap"; Jason, 2026-11-14: the summary does not
    have to say it too). A food that is alone keeps "Brisket" over "12 lb, smoker, paper wrap". Conflicts (`IssuesSheet.tsx`): the fix buttons name each food by its label ("Edit 11.5 lb
    brisket", "Move 2 lb chicken wings 1 to the griddle"); before, two of the same food gave two buttons
    with the same text.
  - Tests: `engine/labels.test.ts` (11), `PlanScreen.test.tsx` (2 new), `IssuesSheet.test.tsx` (2 new, 5
    reworded for the labels), `PlanTab.test.tsx` (2 reworded). The device test `plan-sheets` reads the new
    button and message text on its two-wings seed.
  - SPEC: section 4 "Two of the same food", section 3 Plan.
- **Jason's answers (2026-11-14, while building):** same food at the same weight: number them, in menu
  order. Count foods: count, unit and food ("3 racks St. Louis ribs"). Step text: the label in front, then
  the step as written ("11.5 lb brisket: Check tenderness: pull at 200-205F when the probe slides in like
  butter."); the wording in `data/foods.json` stays.
- **Alarm title (Jason, 2026-11-14: "it has to have the title of it, the 11.5 pound brisket"):** a labelled
  food's alarm is titled with its label, in the user's units (`alarmsFromPlan` in `engine/alarms.ts`); the
  body lines keep the label in front, since one alarm can list steps of several foods.
- **Not done here:** the Cook screen and Full timeline (T-021, T-023) are not built yet; history and Cook finished rows
  (`src/lib/finish.ts`, `historyView.ts`) still say the food's name, as 0.2.0 did.
- **Why (Jason, 2026-11-14, from his cook with two briskets):** "in the plan there isn't a pull 11.5 lb off
  of the smoker in the tasks. need to name the briskets by either user name or name/weight."
- **What the app does today** (checked with the engine: an 11.5 lb and a 6 lb brisket plus tri-tip): both
  briskets give the same lines ("Brisket on the smoker, unwrapped...", "Check the brisket: wrap once the
  bark is set...", "Slice or plate the brisket."), and the pull step names no food at all ("Check
  tenderness: pull at 200-205F when the probe slides in like butter."). Nothing says which brisket a step
  is for. The menu cards do show the weight.
- **Decided (Jason, 2026-11-14):**
  - The label defaults to the weight and the food: "11.5 lb brisket".
  - It shows only when the menu has two or more of the same food. One brisket reads as today.
  - The user will be able to type a name of their own, but not in 0.3.0: that is T-062 (next version,
    `docs/design/BACKLOG.md`).
  - This is a new behavior during the port (WBS rule R-5 says none until 0.3.0): his call, from a real cook.
- **Goal:** with two or more of the same food on the menu, every step, alarm and card says which one it is
  for by its label, and the pull step names its food.
- **Files (expected):** `engine/plan.ts` (the label and the event text), `data/foods.json` (step wording
  that takes the label, if the wording is data), `engine/plan.test.ts`, Plan cards, SPEC sections 3 and 4.
  Cook steps and alarm text come from the same events (T-021, T-023).
- **Depends on:** T-019.
- **Tests:** engine: two briskets give steps that differ by their labels, and each pull step names its
  food; one brisket reads as today. Weights in kg when the user's unit is kg.
- **Device testing (Jason):** a plan with two briskets: read the steps and say which brisket each is for.
  Shown to him on 2026-11-15 from the emulator at 115% (dev seeds `pitplanner://dev/plan?seed=briskets`
  and `?seed=twins`, added for this; the Conflicts sheet from `?seed=clash`; the step text printed from the
  engine, since no screen lists the steps before T-021). Passed (Jason, 2026-11-15): the names, the 1 and 2
  and the Conflicts buttons are fine.
  Until the Cook screen exists (T-021) the steps show nowhere in 0.3.0, so for now: on Plan, add two
  briskets of different weights and judge the two card titles against the answers above ("11.5 lb brisket",
  "6 lb brisket") and the line under each, which should not repeat the weight; make them the same weight
  and look for "1" and "2"; open Conflicts with two of one food
  and read the buttons. Emulator or phone; no mockup shows this, the reference is this entry.

### T-058 Survive font-size changes and process death
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-14 (emulator: `survive` passes at 115% and 130%). The mid-cook half of the
  acceptance (on Cook: same Next up and countdown) passes in `survive` at 115% on the emulator (2026-11-15, with T-021). Not run
  on the phone (hold). Gate: `npm run check` passes, all six steps (2026-11-14, Snyk back up).
- **Built (2026-11-14):**
  - Font size. `plugins/fontScaleConfigChange.ts` (pure, tested) through `plugins/withFontScaleConfigChange.ts`
    in `app.config.ts`: `fontScale` in the main activity's `configChanges`, and an `onConfigurationChanged`
    in `MainActivity.kt` that has React Native's DeviceInfo module run its font-scale check at once. Found on
    the emulator: with the activity kept, React Native 0.88 neither measures text already on screen again
    (the Plan tab label stayed 52 px for 5 s after 115% -> 130%, and became 59 px only when re-rendered) nor
    tells JavaScript the new scale before the next resume. So `Text` (`src/components/ui/text.tsx`) takes
    `useWindowDimensions().fontScale` as its key: each piece of text gets a new native view at the new size
    and nothing above it is rebuilt (regression test in `text.test.tsx`, seen red without the key).
    `TextInput` is not re-keyed (it would drop the keyboard); it takes the new size on its next render.
  - UI state. `src/lib/uiState.ts` (`UiState {tab, food}`; `parseUiState`, `restorableFood`), stored under kv
    key `ui` by `settings.ui()` / `setUi()` (no migration), reached through `store.ui.read()` / `.write()`
    (not React state: writing it re-renders nothing). `app/index.tsx` opens the saved tab; the tab bar saves
    the open tab. `PlanTab` writes the food being edited on every change (`FoodEdit` `onChange`) and opens
    Food details again from it; a saved food that is no longer on the menu (and is not new) is dropped.
    The Plan draft itself was already stored by the store and the cook is in `active_cook` (T-008).
  - Not built from the approach above: "the open route" beyond the tab and Food details (the other sheets,
    the temp menu, Add food and Conflicts, come back closed: they hold no unsaved input), and no splash hold
    (the saved state is read with the settings the app already waits for).
  - Rig: `survive` in `tools/device/run.sh`, emulator only. The "same activity" check compares the
    activity's window (`DecorView{...}` in `dumpsys activity <package>`), not `Running "main"` lines (the
    dev build's log had none to count). Alarms are compared by their clock time (`origWhen`): Android's
    `whenElapsed` moved by 1 ms when the app set the same alarms again. As the app now comes back where it
    was left, `launch` with no route closes a food sheet that an earlier test left open, and `wait_for_app`
    knows the sheet as the app being up.
- **Goal:** changing the system font size never rebuilds the screen, and the active cook, the selected tab and
  unsaved edits survive the app being killed in the background (Jason, 2026-11-12, after the T-004 finding: a
  font-size change recreated the activity and the app came back on Plan with its UI state lost).
- **Files:** `plugins/withFontScaleConfigChange.js` (+ test), `app.config.ts`, `src/lib/uiState.ts` (+ tests),
  `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, the Food details and Plan draft screens, `tools/device/flows/
  survive.yaml`, `docs/HANDOFF.md`.
- **Depends on:** T-006, T-010, T-019. **Before:** T-021 (the Cook screen).
- **Approach:**
  - (a) A config plugin adds `fontScale` to the main activity's `android:configChanges`, so Android hands the
    change to the running activity instead of recreating it. Text must still resize live: confirm React Native
    picks up the new scale (`useWindowDimensions().fontScale`); if it does not, re-render the root on a
    fontScale change, never recreate the activity.
  - (b) The active cook is already in SQLite (`active_cook`, T-008). The selected tab, the open route (including
    which food Food details is editing) and unsaved edit drafts (Food details form, Plan draft) are written to
    `kv` on every change and restored before the first render (splash held until loaded). A draft whose food
    no longer exists is dropped.
- **Acceptance (pass/fail):**
  - Font size changed in Settings with the app open on Gear, and mid-cook on Cook: same activity (no new
    `Running "main"` in logcat), same tab and screen, Next up and countdown unchanged, text visibly resized
    within 1 s; nothing truncated at 130%.
  - "Don't keep activities" on (Developer options): leave Food details with an unsaved hr/lb change, open
    another app, come back: same tab, same screen, the unsaved value still there.
  - Process killed in the background (`adb shell am kill`): the active cook comes back with the same Next up;
    `dumpsys alarm` for the app is the same before and after; the selected tab is restored.
- **Tests:** Jest: `uiState` save/restore round trip against `better-sqlite3`; a draft for a deleted food is
  dropped; the config plugin adds `fontScale` (manifest fixture). Device flow `survive.yaml` runs the three
  acceptance checks at 115% and 130% and turns "Don't keep activities" back off at the end.
- **Device testing (Jason):** (1) With Developer options > "Don't keep activities" on, change hr/lb on Food
  details, switch to another app and back. Judge: same screen, same tab, the changed value still shown, compared
  with what was on screen before switching. Turn the option off afterwards. (2) During a test cook on Cook,
  change Settings > Display > Font size to the largest and back. Judge: the app stays on Cook with the same Next
  up and countdown and the text resizes, compared with a screenshot taken before the change.

---

## Phase 6: Cook tab (mockups 12-15)

### T-020 `engine/cookState.ts`
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: gate-complete 2026-11-14 (`npm run check` passed with Snyk back up, all six steps; anything below about
  Snyk being down is history). built 2026-11-14 (13 tests); Snyk (gate step 6) not run, Snyk was down; steps 1 to 5 pass.
- **Decided (Jason, 2026-11-14):** entering Finishing cancels all alarms, as the table says ("follow the table
  for now"). No longer a question for T-023.
- **Notes (2026-11-14):**
  - `cookState(facts, now)` takes four facts (`pitDownAt`, `quietUntil`, `nextDueAt`, `finishing`; `null`
    for no cook) and returns the phase, `quiet`, `overdue`, the allowed actions, the alarm set (`none`,
    `full`, `pitCheck`, `cancelAll`), `heldUntil` and `nagEveryMin`. `can(state, action)`;
    `doneOffBy(dueAt, doneAt)` for the keep-or-move-serve question (5 min). The engine cannot import
    `ActiveCook` from `src/lib`, so the caller passes the facts (`nextDueAt` is `dueAt` of `pending()[0]`).
  - Read of the table, to confirm when the Cook UI is built: the overdue row lists only Done; it is taken
    as "Done is what clears it", with the other cooking actions still allowed (as in 0.2.0). With the pit
    out nothing counts as overdue (the clock is stopped).
  - For T-023: the table says Finishing cancels every alarm. 0.2.0 cancelled them only on Save or Discard,
    so alerts could still ring over the summary. `cookState` follows the table; ask Jason which he wants
    before wiring it.
- **Goal:** the live-cook states (TECH-DESIGN section 7) as one pure function the new Cook UI is built on.
- **Files:** `engine/cookState.ts`, `engine/cookState.test.ts` (new files; existing engine files unchanged).
- **Depends on:** none.
- **Acceptance:** every row of the state table has a test, including allowed actions per state.
- **Tests:** as above.
- **Device testing (Jason):** none.

### T-021 Start cook and Live cook (12)
- **Status:** done 2026-11-15. Gate: `npm run check` passes, all six steps (2026-11-15, on `main` with T-022
  and T-024 merged). Emulator at 115% only (Jason, 2026-11-15): `cook` and `survive` pass, including the
  mid-cook half of T-058 (font-size change and process kill on Cook: same Next up). Not run at 130% and not
  on the phone. Fidelity: `docs/fidelity/rn-12-live-cook.png` (live, scrolled to the end, no cook).
- **Jason (2026-11-15):** the Live cook screenshot is approved ("looks fine").
- **Built (2026-11-15):**
  - `src/screens/cook/CookScreen.tsx`: no cook: "No cook running" and Go to Plan, never starts one (T-064).
    Live cook: header with the smoker temp and serve time, status chip, Next up card (overline "Check at" for
    a check step, title, detail with "Not ready? Tap Adjust." on check steps, countdown, Done, Adjust), lane
    chart with the now line, the shared-smoker band and its note, After that (three steps), Full timeline.
    The clock is read every 30 s and when the app comes back to the front. Red banner "Alerts are off. Steps
    may not ring." with Fix (a sheet with the permission rows), re-checked on resume. The notice of what an
    alert changed (`cook.notice`) shows with OK.
  - Start cook: `PlanTab` checks the permissions (`StartCheckSheet`: "Alerts may not ring", Start anyway or
    Start cook once all are on), saves the cook through `setCook` (one alarm set) and opens the Cook tab. A
    status that cannot be read counts as missing. One tap starts one cook.
  - T-064 rules: Start cook is disabled while `state.cook` is set (`PlanScreen`, regression test written
    failing first) and `PlanTab` never replaces a running cook; the Cook tab never starts a cook.
  - Kit: `Lanes` (`src/components/kit/Lanes.tsx`; lane, track and tick heights grow with the font size),
    `StatusChip`, `BandNote`, `Button kind="small"` (40 dp pill, 48 dp target: Fix, OK, Allow), `Screen` and
    `AppBar` `subtitle`. Tokens `laneSmoke2`, `laneHot`. `src/screens/shared/AlertChecks.tsx` (the permission
    rows and `useAlarmStatus`; Setup's alerts step reuses it).
  - Dev seeds: `pitplanner://dev/plan?seed=tomorrow` (mockup menu for 5:00 PM tomorrow) and `?seed=cooking`
    (mockup 12 as a running cook, 6 hr 37 min before serve). Test fixture `src/test/cook.ts`.
- **Left for T-022 and T-023, on purpose:** the Cook options button, Adjust and Full timeline are drawn and
  do nothing (handler props `onOptions`, `onTimeline`, not passed by the route). A Done that is 5 min or
  more early or late keeps serve when the holds cover it, else moves serve (as a Done from an alert does),
  until the keep or move sheet. After the last step (Serve) the card goes away and the cook stays until Cook
  finished exists; `pitplanner://dev/alarm?cook=end` ends it in a dev build. No pit-out banner yet (pit out
  is set from Cook options).
- **Decided by Jason (2026-11-15, built the same day):**
  1. Next up title: one sentence with the countdown that wraps where it fits ("Fire the smoker to 225F in
     1 day 22 hr"), not mockup 12's countdown on its own line and never broken step / temp / countdown on
     three lines. SPEC "Cook tab".
  2. A countdown a day or more away reads in days and whole hours, to the nearest hour ("in 1 day 22 hr",
     "in 3 days"); under a day it is unchanged (`countdown` in `src/lib/cookView.ts`).
  3. The phone refuses the alarm set (`state.alarmSync === 'failed'`): banner "Alarms could not be set.
     Steps will not ring." with Try again, which sets the whole list again. `inexact` is covered by the red
     banner (exact alarms are off).

### T-064 A cook is never lost without the user choosing it
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** Save and Discard on Cook finished came with T-023, with their own regression tests.
- **Status line settled 2026-11-19 (the release notes' check list asked for it): built.** Save and Discard
  on Cook finished came with T-023 and have their own regression tests (`FinishScreen.test.tsx`: a saved
  cook is only removed or changed by Remove on Cook history; after Discard the history is exactly what it
  was). The line below is as first written.
- **Status:** partly built. Done with T-021 (2026-11-15): Start cook greyed out while a cook runs and never
  replacing it; the Cook tab never starts a cook (regression tests in `PlanScreen.test.tsx`,
  `StartCook.test.tsx`, `CookScreen.test.tsx`). Done with T-022 (2026-11-15): Start over asks first and
  never changes `cook_history` (`CookOptions.test.tsx`). Left: Save and Discard on Cook finished never
  change other records (T-023).
- **Why (Jason, 2026-11-15):** his cook of 2026-11-14 is not in 0.2.0's history, and he sees no earlier
  cooks either. He believes he saved it. Afterwards he started a cook for 2026-11-21 and ended it with
  Start over. The phone's copy of `history.json` cannot be read over adb (release build), so what happened
  is not proven.
- **Read of the 0.2.0 code (`legacy/`, 2026-11-15):**
  1. Nothing in Start over, End cook or Discard removes a saved record. Records are removed only by Remove
     on the Cook history screen (`removeRecord`).
  2. A cook is written to history in one place only: End cook, then Save to history on Cook finished
     (`FinishScreen.finish`). Until that tap nothing is saved.
  3. Start over (`CookScreen.endCook`) drops the running cook at once: no save, no question.
  4. Start cook on Plan with a cook already running (`app.tsx beginCook`) replaces the running cook: no
     save, no question. Plan shows Start cook whenever the menu plans. So a finished cook that was never
     ended through End cook is lost when the next one is started. This fits what he did.
  5. `loadHistory` returns an empty list on any read or parse error, and `addRecord` / `removeRecord` write
     back what it returned. One failed read followed by a save leaves only the new record. This is the
     only path found that could remove older cooks. The 0.3.0 history is rows in SQLite (insert one row,
     never rewrite the list), so this path does not exist there.
- **Result from the phone (2026-11-15, Jason's yes to the five listed actions; files in the git-ignored
  `tools/device/out/t064-2026-11-15/`):** the cook was saved. `history.json` (written 2026-11-14 5:18 PM)
  holds one record: served 5:17 PM, 18 min late, 250F, five foods (chicken breasts 12 planned / 0 actual,
  wings 95 / 116, 11.5 lb brisket 530 / 532, tri-tip 85 / 178, 3 lb brisket 140 / 245 minutes). Nothing was
  deleted, and no older record exists. The normal 0.2.0 APK is back on the phone (versionCode 200, not
  debuggable).
  - Why he could not find it: in 0.2.0 the history is under Gear, Cook rates, below the rate cards
    ("Cooks"). On Plan, "Cook a past plan again" has no action in 0.2.0 (a TODO in
    `legacy/src/screens/plan/PlanScreen.tsx`): it lights up once a cook is saved and does nothing when
    tapped. 0.3.0 wires it to history (T-028); check the way to history is plain there.
  - What the record shows for learning: the 11.5 lb brisket reads 532 minutes, "on plan", because Done was
    tapped by mistake at 3:30 PM while it stayed on (T-063); the chicken breasts logged 0 minutes on heat.
    Both go into the rates as real cooks. For T-023 and T-063: a wrong Done should not teach a rate.
  - Paths 3, 4 and 5 above are still real ways to lose a cook, though none of them happened here.
  - Also in the copied prefs: a cook for Sat 2026-11-21 5:00 PM is running in 0.2.0, started Sun
    2026-11-15 10:49 AM, after Jason had ended the one before. Likely cause, not proven: in 0.2.0 tapping
    the Cook tab with food on the plan and no cook running starts a cook (SPEC "Cook tab", T-021 goal), so
    looking at the Cook tab started it again. That is why "there is no way to remove a planned cook".
    Asked Jason on 2026-11-15 whether 0.3.0 keeps that rule; it gates the Start cook half of T-021. The two
    installs of this task may have cleared that cook's alarms on the phone; not checked (needs a phone read).
- **Goal (0.3.0):** a running cook cannot be replaced or dropped without the user saying so; a saved cook
  is only removed by Remove.
- **Decided (Jason, 2026-11-15):**
  - While a cook is running, Start cook on Plan is greyed out (disabled): "once you do one cook, you can't
    start another until it's ended". Applies at T-021.
  - Start over asks before it drops the cook. Applies at T-022; the wording of the question needs his OK.
  - He does not know whether older cooks were in the history before 2026-11-14; he thinks a save was missed.
  - Proof from the phone: a release-signed debuggable 0.2.0 (built from tag `v0.2.0` in a scratch worktree,
    not from `legacy/`) installed over the release app to copy `history.json` out, then the normal APK back.
    Phone actions listed for his yes first.
  - Debug switch and send to developer: in 0.3.0, since he will hand 0.3.0 to a tester (T-065).
  - The Cook tab no longer starts a cook: "you actually have to physically hit start cook", then the app
    jumps to the Cook tab; ending the cook there erases it and goes back to Plan (SPEC "Cook tab", T-021).
    Taken to mean the cook is erased and the menu stays on Plan, as in 0.2.0.
  - **Jason (2026-11-17):** ending a cook leaves the menu on Plan, as built. Closed.
  - Checked on the phone after his End cook, Discard (2026-11-15, read-only `dumpsys alarm`): 0.2.0 has no
    alarms pending.
- **Tests:** regression tests, written failing first: Start cook with a cook running does not replace it;
  ending or starting over never changes `cook_history`; a history read error never leads to a write that
  drops rows.

### T-065 Debug switch and send to developer
- **Phone (2026-11-16, Jason's phone, dev build):** Send to developer with Gmail. The file was shown to
  Jason line by line before he sent it; the attachment that arrived is byte for byte the same (2,698
  bytes); the recipient was filled in. The address is pitplanapp@gmail.com from this day on.
- **Tap to copy, gate and device test (2026-11-15, eighteenth session):** merged onto `main`; prebuild and a
  dev build rebuild with `expo-clipboard` 58.0.4; `npm run check` passed all six steps; device test
  `followups` passes on the emulator at 115%: the address is tapped and the screen says "Address copied."
  (`docs/fidelity/rn-debug-copied.png`, for Jason to judge: the address is now on its own line as a text
  button; "Address copied." stays until the screen closes, his choice 4A). The clipboard's contents are not
  read by the test. Not checked on a phone.
- **Jason's look (2026-11-15, eighteenth session):** `rn-debug-copied.png` approved ("I think that looks fine").
- **Jason's answers to the build's questions (2026-11-15, 4:15 PM):** (1) Fill in his address: a few lines
  of Kotlin in one of our own modules so the email app opens with the address as the recipient (no new
  dependency; needs a dev build rebuild and a device test). **To build.** SPEC section 6 already says so.
  (2) Rings while the app is closed: a later task for a native ring log (T-068). (3) Cook history notes stay
  in the file. (4) The section stays under the test alert button.
- **Built (follow-up, 2026-11-15):** the recipient is filled in. Jest, ESLint and typecheck pass in the
  task's worktree. The Kotlin was NOT compiled or run there (no Gradle): `npm run check` (JUnit) and a device
  test are still to do.
  - `modules/pit-share`: `sendFile(fileUri, mimeType, recipient, subject, title)`. Kotlin `SendFile.kt`
    (path check, fields, the `ACTION_SEND` intent with `EXTRA_STREAM`, `EXTRA_EMAIL`, `EXTRA_SUBJECT`, a read
    grant, wrapped in the system chooser) with `SendFileTest.kt`; `PitShareModule.kt` starts it. Only a
    `file://` URL inside the app's cache or files folder is taken (`..` and symlinks out are refused).
  - No new provider, plugin or dependency: the `content://` URI comes from expo-file-system's
    `<applicationId>.FileSystemFileProvider`, already in the manifest (not exported, files and cache folders
    only, one read grant for the one file).
  - `src/platform/shareFile.ts`: `reportSharer` writes the file once and calls `sendFile`; if the native
    function is missing or throws, the same file goes through expo-sharing as before (address in the sheet's
    title). Subject: "Pit Planner debug file" (`REPORT_SUBJECT`).
  - Debug screen: "Tap Send and pick your email app. The file goes to <address>" and "If the address isn't
    filled in, type it."
  - Needs a device (after a rebuild): Send, pick Gmail: To holds the address, the subject is set, the JSON is
    attached and opens. Pick a non-email app (Drive): the file still arrives.
- **Jason's answers (2026-11-15, 5:00 PM):** the subject "Pit Planner debug file" stays; the line "If the address isn't filled in, type it." stays. He asked whether the file could go to GitHub instead of his email: not built (the repo is public and the file holds a tester's cooks and notes; it would also need a token in the app). "Things we can always upgrade later."
- **Gate, follow-up (2026-11-15):** the recipient code is on `main`; `npm run check` passed (the Kotlin compiles, 13 new JUnit tests pass). Not on a device: needs a dev build rebuild and an email app with an account to judge the To field.
- **Gate (2026-11-15):** merged onto `main` and `npm run check` passed all six steps. No device test yet.
- **Jason's look (2026-11-15, 5:20 PM):** `rn-debug-send.png` approved. **To build:** tapping the address copies
  it, and the screen says so ("Tap the address to copy it."), so a tester can paste it into the email when it
  is not filled in. Use `expo-clipboard` (Jason, 2026-11-15: the app will be on iPhone too, so no
  Android-only module; `expo-clipboard` works on Android and iOS), behind an interface in `src/platform/` with
  a fake for tests. It is a new native dependency: prebuild, dev build rebuild, gate (Snyk reads the new
  package).
- **Built (tap to copy, 2026-11-15):** `expo-clipboard` ~58.0.4 behind `CopyText` (`src/platform/types.ts`),
  `copyText` in `src/platform/clipboard.ts` (its only import), fake `fakeClipboard`. On the debug screen the
  address is its own line, a text button (label "Copy <address>", 48 dp tall, wraps, never cut), so the line
  above it now ends "The file goes to". Under it: "Tap the address to copy it." and, after a tap that worked,
  "Address copied."; a clipboard that fails shows nothing. `followups` checks the new line, taps the address
  and looks for "Address copied." (written, not run). Jest, ESLint, Prettier and typecheck pass in the task's
  worktree. Still to do: prebuild, a dev build rebuild, `npm run check` (the gate) and the device test.
- **Device test (2026-11-15):** in `followups` the debug screen shows Send to developer, where the file goes and
  what it holds (emulator, 115%; `docs/fidelity/rn-debug-send.png`). Send is not tapped by the test. Not
  checked anywhere: the share sheet, the To field in an email app, the file's contents from a real phone.
- **Status:** **done**, closed 2026-11-16 (Jason). On his phone with Gmail: the file was shown to him before sending, arrived byte for byte the same, the recipient was filled in; the file's phone facts read right (model CPH2583, Android 16, build 200999), which settles the "not checked on a phone" item below. The address is pitplanapp@gmail.com. Before that: built 2026-11-15, unit-tested on a worktree branch; `npm run check` and device test not run.
  0.3.0 (Jason, 2026-11-15: "since I'm going to send 0.3.0 to somebody, I'm going to need
  that debug switch and the send to developer thing").
- **Built:**
  - `src/lib/debugReport.ts` (pure): `buildDebugReport` makes the file (`pitplanner-debug-<date>-<time>.json`):
    `app`, `phone`, `permissions`, `alarms` (alarms and repeats), `data` (the tables `active_cook`,
    `cook_history`, `cook_history_items`, `cookers`, `kv`, `rate_overrides`), `log`, `leftOut`, `problems`.
    Every field is copied by name. Any other table is left out by name. `DEVELOPER_EMAIL` is the one constant.
  - Secrets: the app stores none today (no secure store yet, nothing secret in kv or settings). As a guard,
    a kv row, column or JSON field whose name says token, secret, password, credential, api key or
    authorization is left out and named in `leftOut`. Bytes columns are left out too.
  - `src/lib/eventLog.ts` (pure) and the store: the event log is one kv row, `eventLog`, the last 300 events
    (`at`, `kind`, `text`; text cut at 400 characters). No migration. The store notes: each change to the
    running cook (started, ended, done, not done, reminder, pit out or back, quiet, plan changed), each alarm
    set given to the phone (count, exact or not) or cancelled, Done / +15 taps read from alerts, and alarm
    errors. `src/lib/eventLogWiring.ts` (root layout) notes each alarm that rings while the app is open and
    errors nothing caught (`src/platform/errors.ts`). A failed log write never stops a cook change.
  - Platform: `DeviceFacts`, `ShareReport`, `OnUncaughtError` in `src/platform/types.ts`;
    `src/platform/device.ts` (expo-constants and React Native only: no serial, fingerprint or device name);
    `shareReport` in `src/platform/shareFile.ts`; fakes `fakeDevice`, `fakeReportShare`.
  - Debug screen: a "Send to developer" section under the test alert button: where to send it, what the
    file holds, the Send button, and a line when sharing fails. Store: `logEvent`, `debugData`;
    `repos.dump`.
  - SPEC section 6 has the approved line.
- **Open:**
  - Recipient: built, see "Built (follow-up)" above. (Was: expo-sharing cannot hand an email app a
    recipient, it has no EXTRA_EMAIL.)
  - Alarms that ring while the app is closed are not in the log (the native side keeps no log); Done / +15
    taps made then are logged when the app next reads them. A native ring log would be a new task.
  - The event log is a kv row, so Export my data includes it too.
  - Not checked on a phone: `build` (versionCode from the embedded config), `Platform.constants` Release and
    Model, the share sheet title, and the look at 100/115/130% font size.
- **Jason's answers (2026-11-15):** it stays hidden: the existing 5 taps on the version line on Gear open the
  debug screen, and he tells testers to do that (no visible switch; "keep it as is", not the tab's icon). Send opens the phone's share sheet with
  one file; the tester picks Gmail or whatever they use. The address is
  jason@medtechcto.com (his decision, knowing the repo is public and the address ships in the app; the name
  he wanted for a dedicated one was taken, he may change it later): the debug screen shows it as where to
  send the file, and it is offered as the recipient when the tester picks an email app. Keep it in one
  constant so it is one line to change.
  **Changed 2026-11-16 (Jason):** the address is now pitplanapp@gmail.com, a new one made for the app, in
  place of jason@medtechcto.com: `DEVELOPER_EMAIL` and the contact line in `docs/INSTALL.md`.
  The file holds what is needed to see what went wrong, nothing from other apps, nothing sent until the
  tester taps send: app version and build, Android version, phone model, font size, time zone; the alert
  permissions as the phone reports them; the alarms the app has stored and their repeats; the app's data
  (cookers, plan, running cook, cook history, rates, settings and flags); and the app's own log of recent
  events (alarms set and fired, changes to a cook, errors). No location, no accounts, no contacts.
  This is the approved SPEC line for the UI; write it into SPEC with the task.
- **Why:** on 2026-11-15 nothing on his phone could show what 0.2.0 had saved without installing a
  debuggable build over it (T-064). A tester's phone cannot be reached that way at all.
- **What exists:** the hidden debug screen (`/debug`, 5 taps on the Gear version, T-015 and T-026); Export
  my data on the migration error screen (`src/db/export.ts`, `src/platform/shareFile.ts`).
- **Goal (to settle with him):** a way to turn debugging on that a tester can be told about, and one action
  that sends the app's data and its own log to the developer through the share sheet or email. No personal
  data beyond what the app stores; nothing sent without the user tapping send; the address is not a secret
  but comes from him.
- **Depends on:** T-026.
- **Tests:** unit tests for what goes into the file; RNTL for the action.

### T-068 A log of every alarm ring, kept on the Android side
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** The one ring owed on a real phone is done: the ring log was read from his phone on 2026-11-18 (14 rings) and 2026-11-19 (10 records).
- **Version (Jason, 2026-11-16, later the same day):** moved into 0.3.0, before the beta.1 build (it is the
  record the staged Saturday cook, T-037, is read from). Was 0.5.0. Failing tests first; JUnit/Robolectric
  for the store and its cap, Jest for the report.
- **Status:** merged onto `main` 2026-11-16 and gated (the Kotlin tests ran in Gradle at the merge). Needs
  one ring on the real phone with the app closed (Friday).
- **Built:** `RingLog.kt` (the record, the store, cap 500, one lock, `commit()`), logged from `Receivers.kt`
  for the first ring, each repeat and the last one; `getRings` / `clearRings` in the module; `PhoneAlarms`
  gains `rings()`; `src/lib/debugReport.ts` adds the `rings` section; the debug screen reads it when the
  file is built. Tests: `RingLogTest.kt` (17), `debugReport.test.ts`, `fakes.test.ts`, `DebugScreen.test.tsx`.
- **Choices made in the build (not decided by Jason):** the debug screen's line "Alarm rings: when each
  alert was due and when it rang" (approved by Jason as written, 2026-11-16); ending or discarding a cook does not clear the log;
  `clearRings` exists but nothing in the app calls it; for a repeat, planned is that repeat's own due time;
  `snooze` marks any ring of a +15 alarm, `restore` only the first ring fired by the restore path; a field
  `posted`; a repeat held back by Quiet is not logged; `idle` at the ring is weak evidence (the phone leaves
  Doze just before an alarm-clock alarm).
- **Why:** the app's event log (T-065) only has rings seen while the app is open, plus Done and +15 taps read
  afterwards. A missed or late alarm with the app closed is the case the debug file is most wanted for.
- **Goal:** `pit-alarms` records each ring (step key, planned time, actual time, repeat number) in a small
  capped store of its own; the debug file includes it.
- **Files:** `modules/pit-alarms` (Kotlin, JUnit), `src/platform/alarms.ts`, `src/lib/debugReport.ts`.
- **Depends on:** T-065.
- **Acceptance:** a ring with the app killed shows in the next debug file with its times.
- **Tests:** JUnit (Robolectric) for the store and its cap; Jest for the report section.
- **Real phone:** yes, one ring with the app closed.

### T-066 User README with screenshots
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** All 22 guide pictures and the README's four are in. The guide's open wording and the ring log sentence for section 11 are T-099 (0.3.1).
- **Jason (2026-11-17):** 0.3.0. The text is merged (`docs/USER-GUIDE.md`, 22 screenshot slots). The
  screenshots come from the fidelity PNGs after the device checks; if they are not ready for Monday's
  release (2026-11-23) they go to 0.3.1.
- **Status:** todo; after the screens are built (Jason, 2026-11-15: "we're definitely going to have to
  create a README once we get done with everything and create screenshots for everything").
- **Goal:** how to use the app, screen by screen, with screenshots (status bar cropped), including where the
  cook history is and how to reach the debug screen.
- **Text audit against `main`, Wed 2026-11-18 (Opus agent, read-only; Jason asked for a start and a plan).**
  Fixed in the guide the same day, each checked in the code by the main session: the chart has one lane
  per food, not per cooker (`cookView.ts:107`); no note shows after Apply on Keep or Move (the notice is set
  only for taps on an alert, `cook.ts:282`); Done on the alert never asks about serve (keeps it if it can,
  else moves it later, never earlier) and the Live cook banner says what the tap did; the Conflicts sheet
  on a shared plan opens only when a food that changed cooker causes one (`sharedPlan.ts:228`).
  **Still open, the agent's findings, not checked by the main session, wording for Jason:**
  1. End cook "turns off all the alerts" (the app's own words, `CookOptions.tsx:226`): the alarms are
     cleared at Save to history or Discard, not at End cook (`CookFlow.tsx`).
  2. "Done ... five minutes or more early or late, a sheet asks": only for a food going on and steps like
     the wrap, not for pull, fire or serve, and not when early and serve cannot move sooner (`cook.ts:124-141`).
  3. Missing: Plan edits do not change a running cook (T-084); Done takes the tap time and the rates learn
     from it (T-085); brine choices add no step and no alert (the guide promises none, but says nothing).
  4. Section 11: no warning that the debug screen's Cancel all alarms silences a running cook and Read and
     clear drops queued alert taps (`DebugScreen.tsx:256-289`); the file also holds when each alert rang.
  5. Smaller: the four other "cannot open this plan" messages (`sharedPlan.ts:85-119`); temp menu rows show
     "ready {time}" in Start at mode (`TempMenu.tsx:107`); Restore also replaces units and settings
     (`restore.ts:30`); the rate hint reads "Published estimate...", not "a guess" (`FoodEdit.tsx:559`); chip
     order; Oven for holding starts on; when Remove griddle and Remove oven show (`CookerSheets.tsx:45,54`);
     at 130% "scroll down for Use and Keep"; INSTALL: the "Oven hold raised to 140F" import line.
  6. Share double tap: no guide line if the share guard ships in 0.3.0.
- **Picture plan, same agent (22 slots; 5 filled on `worktree-agent-af96b15db6f617be3`: setup-alerts,
  cook-banner, cook-options, cook-finished, gear-griddle).** The rig (`tools/device/run.sh`) already takes
  16 of the other 17 at 115% from seeds: setup-welcome, setup-cookers, setup-picker (`setup` test, empty
  database); plan-empty (seed=empty); plan-food-details (seed=empty&add=brisket); plan-main, plan-add-food,
  plan-temp-menu (seed=mockup); plan-conflicts (seed=clash); gear-main; history-main, history-cook
  (seed=history); shared-plan (`shared` test); start-check (seed=tomorrow, one permission off); cook-live
  (seed=cooking; grant every alert permission first or the red banner shows); debug-send (`followups`
  test; shows the app's address). Not possible today: lock-screen-alert (the rig refuses non-app windows;
  needs a new step: lock, wait for a step, screencap, crop the status bar; a release build, since the dev
  build's alert says "Pit Planner dev"). Do not reuse the 2026-11-15 fidelity PNGs: they show "Pit Boss
  820", the seed is now the Sportsman 850, and most are labelled composites. Gear's version line: build with
  the release version or crop it. The README's 4 (branch `worktree-agent-a6d5ad9a3b663d00e`): plan (same as
  plan-main), live cook (same as cook-live), lock-screen alert (same slot), Cook finished rate card
  (seed=finished-blend, or reuse the parked one). Order: setup; empty; mockup, clash; gear; history; shared;
  tomorrow; cooking, followups; finished-blend; the lock-screen step last.
- **16 pictures shot and in the guide, Wed 2026-11-18 (Jason: "shoot the 16 today between rings").** In
  `docs/guide/`, named by slot, shown 320 px wide. Emulator, dev build, 115%, seeded data only, status bar
  cropped, each looked at before the commit. From the rig run (`setup,plan,plan-sheets,food-details,cook,
  gear,history,shared,followups`, all PASS at 115%): setup-welcome, setup-cookers, setup-picker, plan-empty,
  plan-add-food, plan-food-details, plan-temp-menu, plan-conflicts, history-main, history-cook, shared-plan,
  debug-send. Retaken by hand with the rig's helpers: plan-main (seed=tomorrow, so Start cook is live; the
  mockup seed's Sat Nov 14 is past and greys it out), start-check, cook-live (every alert permission on, no
  red banner), gear-main as two pictures (top, and the end with the version line). **The version line reads
  0.3.0 because Metro was started with `APP_VERSION=0.3.0` for these pictures; the build is the dev build.**
  The battery allowlist entry was taken off the emulator again afterwards. `docs/fidelity/rn-debug-send.png`
  is replaced with the same new picture (the app's address). **Left:** lock-screen-alert (needs the new
  rig step and a release build); the 5 slots on `worktree-agent-af96b15db6f617be3` (they point at the
  2026-11-15/16 fidelity PNGs; today's run also made fresh `setup-alerts`, `cook-options`,
  `cook-finished-rate` and `gear-griddle`, cook-banner needs the `live-warnings` test); the README's 4.
  **Seen in the pictures, for Jason (not fixed, the freeze holds):** (1) in the smoker picker at 115% the
  chip reads "Kamad", the last letter of Kamado is cut off (**fixed on `beta3` Thu 2026-11-19, `a3313b9`;
  Jason's decision: no type chip label is ever cut off at any font scale.** Cause: the chip was sized by an
  unseen medium-weight copy of its label, and in Roboto the regular "Kamado" is 1 px wider than the medium
  one at 115% and at 130%, so the label that shows broke onto a second, hidden line. Chips are now sized by
  unseen copies in both weights (`src/components/kit/controls.tsx`, every `Chips` row); regression test in
  `controls.test.tsx`; seen on the test emulator at 115% and 130%, all seven labels whole. The row still
  scrolls sideways, so a chip can be part way off the screen's edge until it is scrolled to); (2) with the Alerts may not ring sheet open, a
  24 px sliver of Plan's Start cook button shows at the right edge of the screen beside Start anyway, and
  it is tappable (`cook-start.xml`: "Start cook" at x 1056 to 1080).
  **Correction, same day:** (2) is not new. It is the sheet's own second button pushed off the right edge
  at 115%, already fixed on parked branch `a8c0f87e3e0ab96ed` (HANDOFF, parked branches, row 2). Retake
  `docs/guide/start-check.png` after that branch is merged.
- **The lock-screen alert picture, Wed 2026-11-18, 2:20 PM:** `docs/guide/lock-screen-alert.png`, in the
  guide. Emulator, the 0.3.0-beta.2 release app, a real cook started at 2:17 PM (wings, Start at): the
  alerts for Fire the smoker and Wings on, opened in the notification panel of the locked emulator, the
  smoker alert expanded to show Done and +15 min; cropped to the alert card. The test emulator has its lock
  screen switched off, so it was switched on for the picture and off again; the cook was discarded
  (no alarm of the app left pending). Left for the guide: the branch's 5 slots, the README's 4.
- **Depends on:** the 0.3.0 screens, T-065.

### T-022 Cook options (13) and keep or move serve
- **Jason (2026-11-15, 5:05 PM):** the 15 min stepper stays as built ("I've already approved that one"). Closed.
- **Jason (2026-11-17):** the built stepper is kept (option A on the questions page). Closed; mockup 13's two
  buttons are not built. The line under "Jason's answers (2026-11-15)" saying the question was asked again is
  answered by this.
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-15, unit-tested (Prettier, ESLint, typecheck, Jest and the engine tests pass in
  the task's worktree). `npm run check` and the device run were NOT run (another session had the emulator):
  run `npm run check`, then look at Cook options on the device and save fidelity PNG 13
  (`docs/fidelity/rn-13-cook-options.png`). Not done until that passes.
- **Goal:** Running behind/ahead (+-15, keep/move with the hold impact), Quiet 30 min, Pit went out / Back up to
  temp, Not yet, Start over, End cook; the keep/move sheet with "X: off heat N min after serve." and Move
  preselected when keep leaves a food late.
- **Built (2026-11-15):**
  - `src/screens/cook/CookOptions.tsx` (a port of the legacy sheet): Running behind or ahead (stepper in
    15 min steps to 3 hr either way; once a shift is picked, Keep serve at / Move serve to with the hold
    impact line, and Apply), Not yet (only when the next step is a check: that food 30 min; serve stays
    while every food keeps its minimum rest, else moves, and the row says which), Quiet alerts for 30 min
    (while quiet: Alerts back on), Pit went out, Start over, End cook. Each row closes the sheet, then acts.
  - `src/screens/cook/KeepMoveSheet.tsx` (the legacy `AskSheet`): Keep serve / Move serve with what each
    does to the hold or to serve; "Brisket: off heat 1 hr after serve." when keeping would leave the food
    on past serve, and Move serve selected whenever the holds do not cover the change (`holdsCover`).
    Used by a Done 5 min or more early or late (nothing is saved until Apply; closing leaves the step not
    done) and by Back up to temp. The interim `keepServeIfCovered` in the screen's Done is gone.
  - `CookScreen.tsx`: the Cook options button and Adjust open the sheet (state in the screen; `onOptions`
    is gone). Warn banner "Pit out since 10:23 AM. Steps are on hold." with Back up to temp.
    Start over asks first (`StartOverSheet`: "Start over?", "This cook won't be saved.", Keep cooking /
    Start over), then `setCook(null)` and `onGoPlan`; the draft and `cook_history` are not touched
    (regression test, T-064). End cook closes the sheet and calls `onEnd`, which the route does not pass
    yet (Cook finished is T-023).
  - Every change goes through the store's `setCook`: one save and one alarm set per action (asserted per
    action with `fakeAlarms`); Quiet reaches the phone as `setQuiet`.
  - Kit: `ChoiceCards`, `ActionRow`, `Nums` (the times and durations inside a sentence as `Num`s), with
    tests in the kit's test files.
  - Regression tests for the 2026-11-11 live-test fixes that touch this screen: Not yet moves serve when
    the hold no longer covers it; the keep or move sheet says "off heat N after serve" and selects Move.
- **Left, on purpose:** End cook does nothing visible until T-023 passes `onEnd`. Done on the last step
  (Serve) still only marks it done (the legacy went on to Cook finished: T-023). No device test added.
- **Questions for Jason:**
  1. Running behind with Keep serve: the impact line names only the food whose hold changes most
     ("Brisket hold drops from 1 hr to 45 min. Still OK.") and Keep serve stays selected, even when another
     food would then come off after serve (+15 on the mockup-12 cook: wings 10 min and breasts 7 min after
     serve). Same as 0.2.0. Should it select Move serve and name the late food, as the keep or move sheet does?
  2. Mockup 13 shows the stepper buttons as "-15" and "+15" and the serve choice at once; built as 0.2.0:
     minus and plus icons, and the choice appears once a shift is picked. Keep that?
  3. SPEC section 5 says Not yet "suggests raising the smoker 25F to make up time"; 0.2.0 never did and
     this does not either. Drop it from SPEC or build it?
  4. The Start over question is a sheet with Keep cooking (text button) left of Start over (primary). OK?
- **Files:** `src/screens/cook/CookOptions.tsx`, `KeepMoveSheet.tsx`, tests, fidelity PNG 13.
- **Depends on:** T-021.
- **Acceptance:** each action re-plans and replaces alarms once; Quiet calls `setQuiet`.
- **Tests:** RNTL per action with fakes; regression cases from the 2026-11-11 live test (HANDOFF list).
- **Device testing (Jason):** none.
- **Jason's answers (2026-11-15):** (1) Running behind with Keep serve naming only the most-changed food:
  leave as 0.2.0 for now; backlog a clearer version (`docs/design/BACKLOG.md`). (3) The "raise the smoker
  25F" suggestion on Not yet is dropped from SPEC section 5. (4) Start over sheet (Keep cooking left as text,
  Start over right, filled): OK. (2) The -15/+15 control: "keep it for now"; asked again whether he means
  the built stepper or mockup 13's two buttons.
- **Device (2026-11-15):** `cook-options` on the emulator at 115%: see the status line.

### T-023 Notification actions, lock-screen alert, Cook finished (14, 15)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-15, unit-tested (Prettier, ESLint, typecheck, Jest, the engine tests and the gate
  tests pass in the task's worktree). `npm run check` (Semgrep, Snyk, Android tests) and the device run were
  NOT run (other sessions had the main checkout and the emulator): run `npm run check`, then look at Cook
  finished on the device against mockup 15 and save fidelity PNG 15. No device flow was added
  (`tools/device/flows/live.yaml` is still to write). Not done until that passes.
- **Device test (2026-11-15):** `cook-finished` passes on the emulator at 115% (Full timeline, Cook finished,
  the Use / Keep rate card, Save, Remove, Discard). It found one app bug, fixed: Save to history was narrow on
  every cook after the first (`FinishScreen.tsx`; the check is in the device test). Fidelity PNGs
  `docs/fidelity/rn-15-cook-finished.png` and `rn-15-cook-finished-rate.png`. Jason approved both on 2026-11-15 ("I like the wording, use 0.74 or keep 0.75").
- **Built (2026-11-15):**
  - `src/screens/cook/FinishScreen.tsx` (a port of the legacy screen, mockup 15): the day as an overline,
    "Cook finished", "Served at 5:00 PM, on time." (or "Ended at 10:23 AM, before serve."), one row per food
    with planned vs actual and On plan / N ahead / N behind / Not logged, a card per food whose rate this cook
    moves ("Your brisket rate updates"), Notes for next time, Save to history, Discard this cook and, the
    first time the screen is ever reached, Buy me a bag of pellets (opens the browser; `flags.supportShown`
    is set by Save or Discard).
  - `src/screens/cook/CookFlow.tsx`: what the Cook tab route renders. Live cook, then Cook finished after
    End cook in Cook options or Done on the Serve step. Save writes one history record (`addRecord`), then
    both Save and Discard end the cook with `setCook(null)` (one `cancelAll`) and go to Plan. Until one of
    them is tapped the cook and its alarms stay. Leaving the app on Cook finished keeps the cook; it comes
    back as Live cook.
  - `CookScreen.tsx`: Full timeline opens a sheet with every step, done ones dimmed with the time they were
    done (`onTimeline` is gone; the sheet lives in the screen). Done on Serve marks it done and calls `onEnd`.
  - Kit, additive: `InfoRow`, `LinkButton` (rows), `TextArea` (input), `Screen` / `AppBar` `overline`.
  - Notification actions: nothing rebuilt. `src/screens/cook/alertActions.test.tsx` runs `useAlarmWiring`
    and Live cook over one store: Done and +15 min queued while the app was closed are applied at start, and
    on resume when it was in the background; the notice shows on Live cook until OK; one alarm set per
    change; +15 then Done on one step apply in tap order; Open and an empty queue change nothing.
  - Overdue counting: nothing was missing against the legacy screen ("Overdue since 11:35 AM", "Check the
    brisket, 12 min overdue" in the warn color, Behind; counted on by the 30 s clock, tested). "N min past
    the step." is the text of the repeat notification (native, `Notifications.kt`, already built and tested);
    neither 0.2.0 nor SPEC puts it on Live cook, so it is not on the screen.
  - T-064 regression tests: Save adds one row and leaves the earlier row as it was; Discard leaves the
    history exactly as it was (`FinishScreen.test.tsx`).
- **What a saved record does today (for T-063, no UI built):** a food counts as logged as soon as its pull
  step is marked Done, from the app or from an alert, and its minutes on heat are that Done minus the Done of
  its first step (the planned start when that one was never tapped). There is no check on the number: a pull
  marked Done by mistake, or on and off marked together (0 min), is saved as a real cook and goes into the
  rate. Only a food whose pull was never marked Done is saved as not logged and teaches nothing.
- **Questions for Jason:**
  1. Rate card wording. Mockup 15: "0.75 to 0.73 hr/lb at 225F. 1 of 3 cooks toward size-adjusted timing."
     Built as 0.2.0: "0.75 to 0.73 hr/lb at 225F, from 1 cook.", and with a saved rate "Plans keep your
     0.75 hr/lb. 1 of 3 logged cooks before it adjusts. Lock it in Gear, Cook rates." Keep the 0.2.0 wording?
  2. Mockup 15 has no tab bar. Built as 0.2.0: Cook finished takes the place of Live cook inside the Cook
     tab, so the tab bar stays. Hide it?
  3. Ending early with nothing off the heat still offers Save to history and saves a record with every food
     not logged (as 0.2.0). Keep?
  4. Leaving Cook finished for another tab or app and coming back shows Live cook again, notes gone (as
     0.2.0). Should it come back to Cook finished?
- **Goal:** Done and +15 from the notification applied on resume; overdue counting; Cook finished with planned
  vs actual, rate update, notes, Save/Discard and the one-time support link.
- **Files:** `src/screens/cook/FinishScreen.tsx`, `src/lib/cook.ts`, tests, fidelity PNGs 14-15,
  `tools/device/flows/live.yaml`.
- **Depends on:** T-022.
- **Acceptance:** a short live cook on the dev build: alert Done and +15 from the shade; End cook > Save writes
  history and cancels all alarms.
- **Tests:** RNTL finish screen; Jest drain-and-apply.
- **Real phone:** yes: the alert on the real lock screen and its notification actions.
- **Device testing (Jason):** optional: handle one alert from the lock screen.

---

## Phase 7: Setup (mockups 01-03, 17)
- **Jason's answers (2026-11-15):** coming back to the app mid-cook shows Live cook (as built). Ending a
  cook with nothing off the heat still offers Save to history: keep (the record holds what was cooked, to
  reuse later). The rate card wording question was asked again in plainer words.
- **Rate card (Jason, 2026-11-15):** plain words and a choice. "Brisket finished early" (or late), "Next time
  the plan uses 0.73 hr/lb instead of 0.75.", then Use 0.73 / Keep 0.75. Keep saves the cook with that food
  left out of rates (`toRecord(..., keepRate)`). No change: "Brisket finished on time" / "Your rate stays
  0.75 hr/lb." A saved rate still held reads "Your brisket rate stays". Built to his words; he has not seen
  the screen yet.
- **Jason (2026-11-17):** the Cook finished rate card wording was approved on 2026-11-15 (confirmed). His look
  at the screen itself is part of the one stacked review after the re-shoots. The "Questions for Jason" list
  above is answered by the lines below it.

### T-024 Setup steps and smoker picker
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-15 on branch `t024`, unit-tested (Jest). NOT run on a device or emulator, and
  `npm run check` was NOT run (the session that built it was not allowed to): prettier, ESLint, typecheck,
  Jest, engine and gate tests pass; Android tests, Semgrep and Snyk are still to run. No fidelity PNGs yet
  (01, 02, 17 need the emulator). Not done until the gate passes and Jason has seen the screens.
- **Device test (2026-11-15):** `setup` passes on the emulator at 115% (on `main`, on an empty database).
  Fidelity PNGs `docs/fidelity/rn-01-setup-cookers.png`, `rn-02-smoker-picker.png`, `rn-17-add-cooker.png`.
  Noted: at 115% Add another cooker is half behind Back and Continue until scrolled. Jason approved 01 to 03 on
  2026-11-15. On 17 he asked what Add a cooker adds when it only says Oven: someone may have two smokers or
  two griddles. More than one of a kind is for the next version (BACKLOG.md).
- **Built (2026-11-15):**
  - Kit (`src/components/kit/setup.tsx`, tests in `setup.test.tsx`): `SetupPage` (step bar, title, intro,
    pinned actions), `SetupActions` (Back 1 : main 2), `OptionCard`, `DashedButton`, `PickRow`; `GroupLabel`
    takes a `note` (`rows.tsx`). Chips `scroll`, the oven avatar, `CheckRow` and `InputField` were there already.
  - `src/screens/setup/Setup.tsx`: step 1 Welcome and units, step 2 cookers (smoker card with Model, Hopper,
    Main grate; Griddle and Oven for holding; Add another cooker). Nothing is saved until the end
    (`finishSetup`). The step bar shows 3 steps. The alerts step is a slot: `Setup` takes `alertsStep`
    (`({ onBack, onFinish }) => node`, a `SetupPage` with step 3 of `SETUP_STEPS`); without it Continue on step 2
    finishes Setup. T-025 passes it from `app/setup.tsx`. The phone's back button goes one step back
    (`onBackPress`, wired to BackHandler in the route); on step 1 it is the system's.
  - `src/screens/setup/SmokerPicker.tsx`: search, type chips (All and each type that has a model), groups and
    notes from `data/cookers.json`. A verified model returns its catalog specs. An unverified model, or
    "Not listed? Enter it yourself", opens the manual form with every spec blank (name, type, lowest and
    highest temp, temp step or dial settings, main grate, hopper); temps typed in the user's unit, stored in F,
    hopper stored in lb.
  - `src/screens/shared/AddCooker.tsx` (mockup 17): Smoker, Griddle, Oven; `hide` leaves kinds out; the caller
    decides what each opens, so Gear can reuse it (T-026).
  - Routing: `app/setup.tsx` (Setup behind `SetupGate`: shown while `state.firstRun`, else redirects to `/`);
    `app/index.tsx` and `app/(tabs)/_layout.tsx` redirect to `/setup` on a first run. A 0.2.0 import that
    saved cookers ends the first run, so Setup does not show after it. The `app/dev/*` routes are outside the
    tabs and still open on a first run (the plan seeds save cookers).
- **Differs from 0.2.0, for "nothing moves when a value changes" (Jason to confirm):**
  - The smoker card keeps its Model, Hopper and Main grate fields when the smoker is switched off (0.2.0
    collapsed the card, which moved the rows under it).
  - The picker and the manual form are full-height sheets. In the form, Main grate is left and Hopper right
    (the grate keeps its half when the type has no hopper), and Dial settings is the last field (it shows only
    while Temp step is blank).
- **Left:** run `npm run check` in a checkout that may; a device check of a fresh install (keyboard over the
  hopper and grate fields on step 2, system back, font sizes 100/115/130%); fidelity PNGs 01, 02, 17; any
  device test that opens a tab on a fresh install without a seed now lands on Setup (check `tools/device`).
- **Questions for Jason:** see "Differs from 0.2.0" above; step 1 (Welcome and units) has no mockup and is
  built from the 0.2.0 screen; Continue stays off until there is a smoker or a griddle (0.2.0 rule: an oven
  alone is not enough), with no line saying why.
- **Goal:** first run: Welcome + units, cookers (picker with search and type chips; verified models fill specs,
  unverified stay blank; manual form), Add a cooker (17).
- **Files:** `app/setup/*`, `src/screens/setup/*`, `src/screens/shared/AddCooker.tsx`, tests, fidelity PNGs.
- **Depends on:** T-005, T-010.
- **Acceptance:** shown when no cookers are saved (not after a successful import); unverified catalog entries
  never prefill specs (CLAUDE.md).
- **Tests:** RNTL per step; picker groups from `data/cookers.json`.
- **Device testing (Jason):** none (dev build fresh install).
- **Jason's answers (2026-11-15):** the smoker card keeping its fields when switched off: OK. The manual
  form's field order: OK. Step 1 built from 0.2.0: OK. Continue on step 2 now says why it is off: "Add a
  smoker or a griddle to continue" above the buttons (its line keeps its space when hidden); built the same
  day.

### T-025 Alerts step, test alert, battery help
- **Phone (2026-11-16):** a test alert rang on the locked phone; the lock-screen alert's picture is
  `tools/device/out/phone/lock-alert-expanded.png` (git-ignored; cropped to the alert). Mockup 14 shows the
  words Done and +15 min; the alert now has those two buttons and no Open, so they fit (Jason,
  2026-11-16).
- **Status:** **done**, closed 2026-11-16 (Jason). The battery help link is dropped per parity D13 (a plain line, no link: the Alerts step already says "Alerts late or missing? Check the battery settings for Pit Planner in your phone's settings."). The Doze item is accepted: the step alert and its repeat rang in forced Doze on the phone through the same alarm path. What this line said while it was open: Gated on `main` since 2026-11-15 and seen on the phone today (a test alert rang on the locked phone). NOT met: (1) the battery help link is not built: it still needs Jason's makers, URLs, wording and place on the screen (see Left); (2) "the test alert rings in Doze" is proven on the emulator (`alarm` device test) but on the phone the test alert rang locked with Doze not forced (state `IDLE_PENDING`); the step alert and its repeat did ring in forced Doze there. Before that: built 2026-11-15 on branch `t025`, unit-tested (Jest). NOT run on a device or emulator, and
  `npm run check` was NOT run (the session that built it was not allowed to): prettier, ESLint, typecheck,
  Jest, engine and gate tests pass; Android tests, Semgrep and Snyk are still to run. The battery help link is
  NOT on the screen (no approved wording or links, see Left). Not done until the gate passes, the link is
  settled and the real-phone checks are run.
- **Device test (2026-11-15):** the alerts step and its test alert pass in `setup` on the emulator at 115%.
  Fidelity PNG `docs/fidelity/rn-03-setup-alerts.png`. Jason approved it on 2026-11-15. Open: the test alert in Doze on the phone.
- **Built (2026-11-15):**
  - `src/screens/setup/AlertsStep.tsx` (mockup 03; a port of the legacy AlertsStep): title, intro, the
    permission rows (`AlertChecks`, read again on resume through `useAlarmStatus`), the test alert, Back and
    Finish setup. Finish works with permissions off. `app/setup.tsx` passes it to `Setup` as `alertsStep` with
    `permissionService`, `alarmService` and `onResume`.
  - `TestAlertButton` in `src/screens/shared/AlertChecks.tsx`: "Send a test alert in 10 sec" calls
    `alarms.testAlarm(10)` (the real alarm path) and then shows "Test alert set for <time>. Lock the phone to
    check it rings." under the button, last on the page, so nothing above it moves. A refused test alert
    shows nothing (the legacy has no wording for it).
  - `src/lib/maker.ts` (pure): `batteryHelpLink(manufacturer, links)` gives the maker's help link or null
    (trimmed, case-blind). `BATTERY_HELP_LINKS` is empty: the test uses stand-in links to show a Samsung gets
    one and a Pixel (Google) none.
  - Tests: `AlertsStep.test.tsx` (7), `src/lib/maker.test.ts` (5).
  - 2026-11-15: `src/lib/maker.ts` and its test are removed (Jason: the battery note is a plain line, no link).
- **Left:**
  - The battery help row: SPEC failure mode 10 says "troubleshooting link per maker" but no document, mockup
    or legacy screen has its wording, its place on the screen or the links. Needs from Jason: the makers, the
    URL for each, the row's copy and where it sits. Then: fill `BATTERY_HELP_LINKS`, add a manufacturer reader
    in `src/platform` (React Native `Platform.constants.Manufacturer`), pass it from `app/setup.tsx` and open
    the link with `AppLinks.openExternal`. None of that is built.
  - Real phone: the test alert in Doze; the OEM help link (OnePlus; a Samsung if available).
  - Emulator: fidelity PNG against mockup 03, font scale 100/115/130%.
  - The rows appear once the first status read answers (as in the legacy), so the test button sits a row
    group lower a moment after the step opens; to look at on the emulator.
- **Goal:** permission rows with live status; "Send a test alert in 10 sec" through `pit-alarms`; a one-line
  battery help link for makers with aggressive battery killers (failure mode 10).
- **Files:** `src/screens/shared/AlertChecks.tsx`, `src/lib/maker.ts`, tests.
- **Depends on:** T-015, T-024.
- **Acceptance (changed by Jason, 2026-11-16):** alerts ring in Doze on the phone (met by the step alert and its repeat in forced Doze, same alarm path as the test alert); the Alerts step shows the plain battery line, with no per-maker link (parity D13). Was: the test alert rings in Doze; a Samsung shows its help link, a Pixel shows none.
- **Tests:** maker mapping unit test; RNTL rows.
- **Real phone:** yes: the test alert in Doze and the OEM battery help (OnePlus; a Samsung if available).
- **Device testing (Jason):** none on a Pixel; a friend's Samsung if available.

---

## Phase 8: Gear and history (mockups 16-20)
- **Jason (2026-11-15):** no link to an outside site for battery help. A plain line instead, on this step
  and on Gear's Alerts sheet: "Alerts late or missing? Check the battery settings for Pit Planner in your
  phone's settings." (`BatteryNote`). `src/lib/maker.ts` and its empty link table are unused now.

### T-026 Gear screen (16)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-15 on branch `t026`, unit-tested (Jest). NOT run on a device or emulator, and
  `npm run check` was NOT run (the session that built it was not allowed to): prettier, ESLint, typecheck,
  Jest, engine and gate tests pass; Android tests, Semgrep and Snyk are still to run. No fidelity PNG yet
  (16 needs the emulator). Not done until the gate passes and Jason has seen the screen.
- **Device test (2026-11-15):** `gear` passes on the emulator at 115% (rows, Alerts, Units, Cook rates).
  Fidelity PNG `docs/fidelity/rn-16-gear.png`. Jason approved it on 2026-11-15.
- **Built (2026-11-15):**
  - `src/screens/gear/GearScreen.tsx` (a port of the 0.2.0 screen) and `app/(tabs)/gear.tsx`: Cookers (one
    row per cooker the user has; Add a cooker when one is missing, with the T-024 `AddCooker` sheet showing
    only the missing kinds), Your numbers (Cook rates with the `ratesSummary` line), App (Update available
    from `state.update` as a link to the download, Alerts with live status and the Alerts sheet of
    `AlertChecks`, Units with the Units sheet, Home Assistant "Coming later" with no chevron, Buy me a bag
    of pellets), then the version. Five taps on the version call `grantDebugPass()` and open `/debug`.
  - Props the route does not pass yet: `onCooker(kind)` (T-027: a cooker row, and the kind chosen in Add a
    cooker) and `onHistory` (T-028). Until then those rows do nothing. The route passes `version`
    (`Constants.expoConfig.version`), `permissions`, `onResume` and `onDebug`.
  - Units: the sheet calls `setUnits`; the hopper weight, the oven's holding temp and the cook rate are shown
    in the chosen units and stored as before (F, lb), which the test checks in the repos.
  - Kit (additive): `FootLine` (`rows.tsx`: the quiet centered line at the end of a screen, a 48 dp button)
    and the `bare` tone of `IconAvatar` (`surfaces.tsx`: no circle, accent icon, for the plus of Add a cooker).
- **Left:** `npm run check`; fidelity PNG 16; a look on the emulator at 100/115/130% font. T-027 passes
  `onCooker`, T-028 `onHistory`, T-032 writes `state.update`.
- **Questions for Jason:**
  - The 0.2.0 Alerts sheet had "Send a test alert in 10 sec" under the rows. It is left out here: its
    "Test alert set for ..." line appears after the tap and makes the sheet taller. Add it (with the line's
    space kept from the start), or leave the test alert to Setup and the hidden test screen?
  - Tapping the smoker row: 0.2.0 opened the smoker picker. Here it is `onCooker('smoker')` for T-027 to
    decide (there is no smoker sheet mockup; 17-19 are Add a cooker, griddle and oven).
  - Mockup 16 shows a chevron on Home Assistant; the screen follows 0.2.0 (no chevron, not tappable).
- **Goal:** cookers list, Cook rates and history links, Alerts sheet, Units sheet, Home Assistant "Coming
  later", support link, version (tap 5 times for debug), update row.
  The 5 taps call `grantDebugPass()` (`src/lib/debugPass.ts`) and then open `/debug`: in a release build
  that pass is the only way in (T-015).
- **Files:** `app/(tabs)/gear.tsx`, `src/screens/gear/GearScreen.tsx`, tests, fidelity PNG 16.
- **Depends on:** T-024.
- **Acceptance:** the units switch converts everywhere without changing stored values.
- **Tests:** RNTL rows and units switch.
- **Device testing (Jason):** none.
- **Jason's answers (2026-11-15):** the Alerts sheet gets "Send a test alert in 10 sec" (built: the line that
  says when it rings has its space reserved, so the sheet does not grow). Home Assistant row with no chevron:
  OK (Home Assistant is a later version).

### T-027 Cooker sheets: griddle, oven, smoker (17-19)
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-15 on branch `t027`, unit-tested (Jest). NOT run on a device or emulator, and
  `npm run check` was NOT run (the session that built it was not allowed to): prettier, ESLint, typecheck,
  Jest, engine and gate tests pass; Android tests, Semgrep and Snyk are still to run. No fidelity PNGs yet
  (18, 19 need the emulator). Not done until the gate passes and Jason has seen the sheets.
- **Device test (2026-11-15):** the Griddle and Oven sheets, Add a cooker and the picker pass in `gear` on the
  emulator at 115%. Fidelity PNGs `docs/fidelity/rn-18-griddle.png`, `rn-19-oven.png`. Noted: the oven's
  default is Ask each time (mockup 19 shows Oven). Jason approved both on 2026-11-15.
- **Built (2026-11-15):**
  - `src/screens/gear/CookerSheets.tsx` (a port of the 0.2.0 file): `GriddleSheet` (mockup 18: Name, Cooking
    surface 17/22/28/36 in, Burners 1-4, Dome or cover), `OvenSheet` (mockup 19: Lowest oven setting in 5F
    steps from 140F to 250F, or 5C steps in Celsius, stored in F; Hold food in; Warming drawer, stored and
    still unused, T-041), and `CookerSheets({ kind, onClose })`, which reads the store and shows the sheet for
    that kind. For the smoker it is the T-024 `SmokerPicker` with its manual form, not a copy: a verified
    model replaces the smoker, a model without checked specs opens the blank form.
  - Nothing is saved until Save (`setGear`, so the `cookers` table and the plan input change together);
    Close, the scrim and back discard. A sheet opened from Add a cooker starts from `defaultGriddle()` /
    `defaultOven()` and adds nothing unless saved.
  - Remove: the griddle only when it is saved and there is a smoker (0.2.0); the oven only when it is saved
    and a smoker or griddle remains (0.2.0 let the oven go even as the only cooker, which here would send
    the app back to Setup). The smoker has no Remove: it is replaced through the picker.
  - `app/(tabs)/gear.tsx` keeps which cooker is open and passes `onCooker`; `GearScreen.tsx` is unchanged
    (its header comment still says the route does not pass `onCooker`: left alone because T-028 edits the
    same lines; fix it when the two are merged).
  - Tests (`CookerSheets.test.tsx`, 18): over the Gear screen wired as the route wires it and a real
    database: edit and Save persists in `cookers`, close discards, Remove rules, Add a cooker, Celsius and
    kg, and the plan built from the store (oven-on step and temp, missing-griddle warning).
- **Left:** `npm run check`; fidelity PNGs 18-19; a look on the emulator at 100/115/130% font.
- **Questions for Jason:**
  - In Celsius the oven stepper moves in 5C steps and shows 170F as 75 C, while the Gear row shows the same
    oven as "Holding at 76C" (set points show in 2C steps). This is how 0.2.0 did it. Keep, or step by 2C?
  - Remove oven is hidden when the oven is the only cooker (see above). OK?
- **Goal:** edit and remove cookers (Remove only when another remains; changes saved only on Save).
- **Files:** `src/screens/gear/CookerSheets.tsx`, tests, fidelity PNGs 18-19.
- **Depends on:** T-026.
- **Acceptance:** edits persist in `cookers` and the plan updates.
- **Tests:** RNTL sheets.
- **Device testing (Jason):** none.
- **Jason's answers (2026-11-15):** in Celsius the oven setting steps by 2C like smoker set points (built;
  stored in whole F; it now reads 76C where Gear reads 76C). Remove oven hidden when it is the only cooker:
  he asked for a recommendation; kept hidden (removing it would empty the gear and restart Setup).

### T-028 History and cook rates (20), with editing
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built and unit-tested on branch `t028` (2026-11-15); not run on a device, and `npm run check`
  (Android tests, Semgrep, Snyk) not run on it yet. Fidelity PNG 20 not taken.
- **Device test (2026-11-15):** `history` passes on the emulator at 115% (rate sheet, cook sheet, Edit, Cook
  again, Remove). Fidelity PNG `docs/fidelity/rn-20-cook-history.png`. Noted: the card reads "chicken wings
  2 lb" (mockup 20: "wings 2 lb"), and a rate card shows for every by-weight food (mockup: brisket only).
  Jason looked on 2026-11-15: "wings 2 lb" or "chicken wings 2 lb" are both fine to him ("we know wings are
  chicken"). Open: the seven questions below; whether the rate cards for other foods stay.
- **Built:**
  - `src/screens/gear/HistoryScreen.tsx` (a port of the 0.2.0 screen): a rate card per by-weight food
    ("Brisket on Pit Boss 820": rate used and its source, cooks logged, saved total hours), the rate sheet
    (saved rate, "Keep my rate exactly", Clear my rate, total hours), the cooks newest first, and the cook
    sheet (planned vs actual per food, notes, Cook again, Edit, Remove from history with a second tap).
  - Edit (failure mode 14): smoker temp, each food's weight or count and time on heat (an hours stepper
    and a 5 min stepper), "Leave <food> out of rates" per by-weight food, notes. Save replaces that cook
    only; the rates on the screen follow at once.
  - No migration: "left out of rates" is the item's `discarded` flag (`cook_history_items.discarded`),
    the one a food that never came off heat already has; the engine and `logs()` already skip it. An
    edit is `historyRepo.update` (replace in place, never an insert) through the store's `updateRecord`.
  - Way in: Gear, Cook rates and Plan, Cook a past plan again both open it inside the Gear tab (the tab
    bar stays, as in the mockup) through the `history` param of `app/(tabs)/gear.tsx`; no new route file.
    Back (the arrow or the phone's button) goes to Gear, or to Plan when it was opened from there. Cook
    again sets the plan (Ready by, the cook's smoker temp, its foods) and opens Plan.
  - Kit: `Screen` and `AppBar` `onBack` (the back arrow of mockup 20).
- **Tests:** `HistoryScreen.test.tsx` (19: the screen, rate sheet, cook sheet, Cook again, Remove, edit,
  left out, kg, and the T-064 regression: looking at history writes nothing, and an edit or Remove leaves
  every other cook's rows as they were), `repos.test.ts` (update: edit, left out, missing cook),
  `store.test.tsx` (`updateRecord`), `PlanTab.test.tsx` (Cook a past plan again), `screen.test.tsx`.
- **Not built or not checked:** the route (`app/(tabs)/gear.tsx`: the `history` param, the phone's back
  button) has no unit test and was not run on a device. No fidelity PNG, no device test.
- **Found, not changed (outside this task's files):** `PlanScreen.tsx` shows Cook a past plan again when
  `state.history.length > 0` (the learned logs). A user whose only cooks are all left out of rates (or
  ended before any food came off) has past cooks and no button; `state.records.length > 0` is the rule
  Jason gave.
- **Questions for Jason:**
  1. Rate card tiles are the 0.2.0 ones (hr/lb with its source, Cooks, Total), not mockup 20's (Rate,
     Cooks, Timing "Per lb, 2 more cooks": size-adjusted no longer waits for cooks). Keep?
  2. Lines kept from 0.2.0 that mockup 20 does not show: "Rates are hours per lb at 225F. Tap a food to
     set your own rate or total hours." and "No cooks saved yet. Save a cook when it ends and your rates
     start to learn from it." Keep?
  3. New wording, all in the edit flow: the "Edit" button, the sheet title "Edit cook", "Smoker temp",
     the steppers' units "hr on heat" and "min", the note "Planned 9 hr on heat.", "Leave brisket out of
     rates" with "Rates learn from it." / "Rates do not learn from it.", "Notes", "Save". OK?
  4. Leaving out is per food, not per cook (a wrong Done on the brisket should not throw away the wings).
     A food left out reads "Not logged" on the cook sheet, as a food that never came off does. OK, or one
     switch for the whole cook?
  5. Cook again replaces whatever is on the plan without asking (as 0.2.0 did). Ask first when the plan
     is not empty?
  6. Back from history opened from Plan goes back to Plan. OK?
- **Jason's answers (2026-11-15, 4:40 PM):** (1) the 0.2.0 tiles stay (rate with its source, Cooks, Total).
  (2) The two helper lines stay. (4) Leaving out of rates stays per food. (6) Back from history opened from
  Plan goes to Plan. **To build:** a rate card shows only for a food that has been cooked or has a saved rate
  or total hours, not for every by-weight food; Cook again asks first when the plan is not empty ("Replace
  the plan you have now?"). Still open: (3) the Edit cook wording, to be judged from a screenshot.
- **Built from those answers (2026-11-15, gate-complete):** a rate card shows only for a food that is in a
  saved cook or has a saved rate or total hours; with no cards the "Rates are hours per lb" line is hidden
  too (it says "Tap a food"). Cook again with food on the plan: the first tap shows "This replaces the plan
  you have now. Tap Cook again to go on." under the buttons, the second tap does it; an empty plan is
  replaced at once. SPEC "Cook history" updated. Not on a device yet; the `history` device test still fits
  (its seed has a saved brisket rate).
- **Jason's look (2026-11-15, 5:20 PM):** `rn-20-cook-history.png` and the Edit cook wording
  (`rn-20-edit-cook.png`, question 3) approved. No questions left on this task.
- **Device test rerun (2026-11-15, 5:03 PM):** `history` passes at 115% with the rate-card change.
  `docs/fidelity/rn-20-cook-history.png` retaken; `rn-20-edit-cook.png` is the Edit cook sheet for Jason's
  look at its wording (question 3). Cook again asking first is covered by Jest only.
- **Goal:** rate cards (rate used, source, cooks logged, total hours; edit; "Keep my rate exactly"); cook list;
  cook sheet with Cook again, Remove and Edit (failure mode 14: correct actual minutes, quantity, pit temp, notes,
  or exclude from rates).
- **Files:** `src/screens/gear/HistoryScreen.tsx`, `src/db/repos/history.ts`, tests, fidelity PNG 20.
- **Depends on:** T-026, T-009.
- **Acceptance:** editing a cook changes the blended rate shown; excluded cooks do not count.
- **Tests:** RNTL; repo tests for edit and exclude; `engine/history.test.ts` unchanged.
- **Device testing (Jason):** none.
- **Plan's Cook a past plan again (Jason's T-017 review, 2026-11-13):** on the empty Plan (mockup 04) the
  button is not shown while there is no past cook, and is the bright accent text button of the mockup when
  there is one (never dimmed). That part is built (`PlanEmpty.tsx`, tests in `PlanScreen.test.tsx`, device
  test `plan` with `pitplanner://dev/plan?seed=past`). This task wires its handler (`onCookAgain` in
  `app/(tabs)/plan.tsx`) to the history list and Cook again, and keeps both states working.

---

## Phase 9: Share

### T-029 Share plan (export)
- **Device check (2026-11-16, Jason's phone, dev build):** done. The share sheet offered Gmail and Drive, the
  attachment arrived as `cook.pitplan`, and the file read back right on the computer (689 bytes, the plan's
  serve time, smoker temp and three items; no rates, total hours or history).
- **Status:** **done**, closed 2026-11-16 (Jason). Acceptance met on his phone with the dev build: Gmail and Drive are in the share sheet, the attachment arrives as `cook.pitplan`, and the file read back matches the plan (`toPitPlan`: no rates, total hours or history). On `main` and gated since 2026-11-15; `pitPlanFile.ts` is in `src/lib`. Before that: built and unit-tested on branch `t029`; not run on a device, and `npm run check` (Android tests,
  Semgrep, Snyk) not run on it yet.
- **Built:** `toPitPlan` was not in the Expo app (only in `legacy/src/lib/share.ts`), so it is ported as
  `src/lib/pitPlanFile.ts` (pure: `toPitPlan`, `pitPlanText`, `PLAN_FILE_NAME`). It keeps only `id`,
  `foodId`, `methodId`, `quantity`, `options` and `restMin` of each item, so the rate, total hours and timing
  model are dropped, as in 0.2.0. `src/platform/share.ts` exports `sharePlanFile` (cache file through
  `shareFile.ts`, then the share sheet: `application/json`, dialog title "Share plan"). `PlanTab` takes it as
  the `sharePlanFile` prop from `app/(tabs)/plan.tsx` and shares `cook.pitplan` (the 0.2.0 name), JSON
  indented by two. A share that fails shows nothing, as in 0.2.0. `fakeShare()` is in `src/platform/fakes.ts`.
- **Left:** the device check of the acceptance line (Gmail and Drive in the share sheet, the attachment
  arrives as `cook.pitplan`). `onPlanOpened` is T-030: `share.ts` exports no whole `ShareService` until then.
  Open question: move `pitPlanFile.ts` to `src/lib` (it is app logic, placed in `src/platform` only to stay
  inside this task's files).
- **Goal:** the share icon on Plan writes a `.pitplan` file (sender's rates and total hours dropped) and opens
  the Android share sheet.
- **Files:** `src/platform/share.ts`, `src/lib/pitPlanFile.ts`, tests (`src/lib/sharedPlan.ts` API unchanged).
- **Depends on:** T-017.
- **Acceptance:** Gmail and Drive appear in the share sheet; the file matches `toPitPlan`.
- **Tests:** Jest with the share fake; `engine/share.test.ts` unchanged.
- **Device testing (Jason):** none.
- **Jason (2026-11-15):** a failed share says so: sheet "Couldn't share" / "The plan was not shared. Try
  again." / OK (built).

### T-030 Open a shared plan (11), with the conflict fix
- **Status:** **done**, closed 2026-11-16 (Jason). Acceptance: `file://` opens and the oversized-file error pass in device test `shared`; `content://` opens work on the dev build when it is running (Gmail on the phone, Files on the emulator) and on a release build from a cold start too. Not met, by Jason's ruling a limitation of dev builds and not an app bug: a `content://` open that cold-starts the dev build through the Expo dev launcher ("Could not read that file.", `docs/alarm-testing.md`). Before that: built, merged onto `main` and gate-complete 2026-11-15 (the Kotlin module compiles, its 16 JUnit
  tests pass, Snyk covers the new Gradle project). Device test `shared` passes on the emulator at 115%: a
  `.pitplan` opened with a `file://` VIEW intent shows the sheet, Use this plan fills Plan, a 300 KB file says
  it is too big, a text file says "This file is not a Pit Planner plan." Fidelity PNG
  `docs/fidelity/rn-11-open-shared-plan.png`. Not checked: a `content://` open from Files, Gmail or Drive
  (T-031), the conflict after an import on a device, the phone. Open: Jason's questions below and his look.
- **Jason's look (2026-11-15, 5:20 PM):** `rn-11-open-shared-plan.png` approved. He does not want built
  screens pulled back to the mockups: "I don't want to go back to the mock-up. You've got some good ideas."
- **Built (2026-11-15, branch `worktree-agent-a666a162b7613bda9`; unit-tested, not built or run on a device,
  Kotlin tests not run, `npm run check` not run):**
  - Intent filters: `plugins/pitplanIntents.ts` (pure) + `plugins/withPitplanIntents.ts` (TypeScript, as the
    other plugins), on the main activity only: VIEW of `content://`/`file://` typed `application/json`,
    `application/octet-stream` or `application/x-pitplan`; VIEW of a path ending `.pitplan`; SEND of the three
    types. The 0.2.0 filters without BROWSABLE.
  - Reading: new Expo module `modules/pit-share` (Kotlin `OpenedPlan`, `PitShareModule`; Robolectric tests).
    It takes the URI from the launch intent or a new intent (VIEW data or SEND `EXTRA_STREAM`, `content`/`file`
    only), reads at most 256 KB + 1 byte, and hands JS `{ text, name? }` or `{ error: 'tooBig' | 'unreadable' }`
    once. Not `expo-file-system`: it cannot see a SEND intent's file and reads a file whole.
  - `src/platform/share.ts`: `shareService` (`sharePlanFile` + `onPlanOpened`), the cap checked again in JS
    (`checkOpened`, bytes not characters). `src/screens/shared/OpenedPlan.tsx` holds the file at the root and
    opens the Plan tab; `app/+native-intent.ts` (`src/lib/systemPath.ts`) keeps Expo Router from treating the
    file URI as a route. No new route.
  - `SharedPlanSheet` (port of 0.2.0): menu, Serve on (offered day or the date and time pickers), the
    receiver's smoker (read-only: one smoker per phone), "No griddle set up." notes, "Replaces the plan you
    have now.". A file that cannot be opened shows the reason in the `ImportNotice` sheet with OK.
  - Conflict fix: `importPlan` / `importConflicts` in `src/lib/sharedPlan.ts`. After Use this plan, if a food
    that changed cooker is named in a warning (two temps at once, or a hold past its limit), the existing
    Conflicts sheet opens with its fixes. Neither the mockup nor 0.2.0 shows a conflict inside the Shared plan
    sheet, so nothing was added there (question for Jason below).
  - **Questions for Jason:** (1) where the conflict shows: as built (Conflicts opens after Use this plan), or
    inside the Shared plan sheet before Use this plan (needs a design), or only the orange Conflicts tile;
    (2) first line says "Someone shared a Saturday plan." as 0.2.0 did (the file has no name in it; the
    mockup says "Jason shared his Saturday plan."); (3) the too-big wording "That file is too big to be a Pit
    Planner plan." (0.2.0 said "Could not read that file." for every failure); (4) the smoker field is
    read-only with no chevron (the mockup shows one).
  - **Jason's answers (2026-11-15, 4:40 PM): all as built.** (1) The Conflicts sheet opens after Use this plan.
    (2) "Someone shared a Saturday plan." (no sender name in the file). (3) "That file is too big to be a Pit
    Planner plan." (4) The smoker field stays plain, no chevron.
  - **Device test:** see the T-030 report: a `file://` VIEW intent to a file in the app's own cache, and a
    `content://` open from the Files app.
- **Goal:** `.pitplan` opens the app (VIEW/SEND intent filters by config plugin); the file is read from
  `content://` with a 256 KB cap; the Shared plan sheet lets the receiver pick a date and cookers and maps or
  flags missing ones; if mapping creates a pit conflict, the sheet shows it and offers the fixes.
- **Files:** `plugins/withPitplanIntents.js`, `src/platform/share.ts`, `src/screens/plan/SharedPlanSheet.tsx`,
  tests, fidelity PNG 11.
- **Depends on:** T-029, T-018.
- **Acceptance:** file:// and content:// opens work on the dev build; an oversized file shows an error.
- **Tests:** RNTL sheet; Jest size cap; regression test for an import-made conflict.
- **Device testing (Jason):** see T-031.

### T-031 Share between two phones (Gmail, Drive)
- **Moved to 0.3.1 (Jason, 2026-11-18): no second phone was tested for 0.3.0. Opening a shared plan (T-030) shipped in 0.3.0; the release notes' known limits say the two-phone share is untested.** His wife's phone is not part of any test (Jason, 2026-11-19), so which second phone is used is his to say.
- **Moved to 0.3.1 (Jason, Wed 2026-11-18 evening): "No other phones are tested for 0.3.0."** The two-phone
  test, his wife's phone to his and back (`docs/after-readout-checklist.md`, Part 2), is not run before
  0.3.0. SPEC's definition of done still lists "Share plan round-trips between two phones"; his to settle.
  What 0.3.0 has: the single-phone stand-in below, the emulator `shared` test, and the share guard on a
  parked branch for beta.3.
- **Single-phone stand-in (2026-11-16, Jason's phone, dev build):** a plan shared from the dev build and
  emailed to himself opened the Shared plan sheet when the dev build was already running. On a cold start
  it said "Could not read that file.": the Expo dev launcher takes the intent first and the read permission
  for the attachment does not reach the app's own activity (`SecurityException: Permission Denial`, now
  logged under the tag `PitShare`). 0.2.0 opens the file. The same two results on the emulator with the
  Files app. A release build (0.3.0-alpha.4) opens the file from Files on a cold start: the failure is a
  limitation of dev builds, recorded in `docs/alarm-testing.md`, not an app bug (Jason's rule, 2026-11-16).
  The real two-phone test is still open.
- **Jason (2026-11-17):** done together with T-033 on Sunday afternoon 2026-11-22, after the readout passes
  and before the Monday 2026-11-23 release: INSTALL.md with 0.3.0-beta.1 on his wife's phone, then the
  two-phone share test, Gmail and Drive. One list: `docs/after-readout-checklist.md`. Where the sources are
  silent it says "to confirm with Jason" (the way the beta.1 file reaches her phone; whether her phone to his
  is part of the test).
- **Jason (2026-11-18):** her phone to his is part of the test; she sends a one-food plan of her own. The
  two-phone test runs after the share guard is merged in Sunday's fix window (two fast taps on Share plan
  show a false "Couldn't share" behind the open sheet: cause and fix in `docs/after-readout-checklist.md`);
  single taps only until then. Single taps to Drive and to email work on his phone on beta.2 (his word).
- **Status:** waiting on Jason (which second phone; 0.3.1). Was: todo (Jason, hands-on), rescheduled to after Sunday's readout. Remains: the checklist ticked.
- **Goal:** SPEC definition of done: a plan round-trips between two phones through Gmail and through Drive.
- **Files:** fixes only if a route fails; `docs/HANDOFF.md`.
- **Depends on:** T-030.
- **Acceptance:** both routes open the Shared plan sheet with the right menu.
- **Tests:** a regression test per failing intent shape.
- **Real phone:** yes: two real phones and real Gmail/Drive accounts.
- **Device testing (Jason):** share from his phone to his wife's via Gmail and via Drive.

---

## Phase 10: Beta 0.3.0

### T-032 Update check against GitHub Releases
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built, merged onto `main` and gate-complete 2026-11-15 (`npm run check`, all six steps). Not run on a
  device; the real check against GitHub is part of T-038.
- **Goal:** Gear shows "Update available" for a newer release, prereleases included, compared by semver.
- **Files:** `src/lib/update.ts`, `engine/update.test.ts` (new cases added; existing ones unchanged),
  `GearScreen` test.
- **Depends on:** T-026.
- **Acceptance:** newer, same and network-error fixture cases; anonymous request at most daily.
- **Tests:** as above.
- **Device testing (Jason):** none here (see T-038).
- **Built (2026-11-15, on a worktree branch, `npm run check` not run there):**
  - `src/lib/update.ts`: full semver compare (a prerelease sorts below its final release, alpha.2 < alpha.10 <
    beta.1 < rc.1); the check reads the release list (`/releases?per_page=30`, not `/releases/latest`, which
    leaves prereleases out) and takes the highest version, skipping drafts and tags that are not versions.
    The request is passed in (`GetJson` in `src/platform/types.ts`, `src/platform/http.ts`: one GET, an Accept
    header, no credentials, 15 s timeout).
  - `src/lib/updateWiring.ts` (`useUpdateCheck`), mounted in `app/_layout.tsx`: at launch and on resume, only
    when the saved `checkedAt` is a day old or more. Overlapping calls make one request.
  - Release path (Jason, 2026-11-15): it comes from the installed version, with no control for it. A final
    install is offered final releases only, never an alpha, beta or rc. A prerelease install is offered any
    newer version, prerelease or final (0.3.0-beta.1 is told about 0.3.0-beta.2, 0.3.0-rc.1 and 0.3.0).
    `newestRelease(list, current)` picks on that path and `availableUpdate` applies the same rule to a saved
    result.
  - Failed check (Jason, 2026-11-15): offline, rate limited or an unreadable answer does not count as the
    day's check. `fetchLatest` returns null, nothing is saved (the last result and its time stay), and the
    next launch or resume tries again: one attempt each, no retry on a timer. Only an answer starts the 24
    hour wait. This differs from 0.2.0, where a failure waited a day.
  - SPEC section 10 reworded to match both.
  - The dev build ("Pit Planner dev") checks too, once a day, as built (Jason, 2026-11-15). Nothing to change.

### T-033 Release docs: notes, install guide, releasing checklist
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** The install walk-through on a second phone is dropped: his wife's phone is not part of any test (Jason, 2026-11-19).
- **Changed (Jason, Wed 2026-11-18 evening):** INSTALL.md is not followed on his wife's phone before the
  release; she gets 0.3.0 when he sends it, not beta.2. INSTALL.md wording fixes still go in before Monday
  2026-11-23 (known so far: the "Oven hold raised to 140F, the safe minimum." import line is missing; which
  others he has in mind is to ask). The Samsung tester's locked-reboot request moves to 0.3.1; whether the
  0.3.0 notes say alarms after a locked restart were not tested on a Samsung, and in what words, is his call.
- **Answers put in (2026-11-15, eighteenth session):** INSTALL.md has the contact address (the one the debug
  screen uses) and a line on betas; RELEASING.md says testers get betas, describes the update check as built
  (T-032) in place of the "Not built yet" note, and names where the contact address lives. TECH-DESIGN now
  lists `pit-share`'s `sendFile` and the clipboard service. Left: INSTALL.md followed once on his wife's phone.
- **Jason's review and answers (2026-11-15, 5:05 PM):** the four files are approved, no comments ("good to
  go"). Testers' phones: one has the latest Samsung; test Android 14, 15 and 16 (his own phone is 16). Testers
  get betas too (he sends a beta; the app then offers later betas and the final). A failed install: contact
  him at the address the debug screen uses. The version bump is committed before the build (as RELEASING.md
  says). 0.2.0 is only on Google Drive: GitHub has one tag and no release with an APK, and he has not made a
  GitHub release before, so the first one is done with him, step by step, from RELEASING.md. Left: INSTALL.md
  followed once on his wife's phone; update the docs where these answers change them (the contact line, betas).
- **Jason (2026-11-17):** INSTALL.md is followed on his wife's phone on Sunday afternoon 2026-11-22, after the
  readout passes, together with T-031: 0.3.0-beta.1 as an upgrade over her 0.2.0, with his yes. Part 1 of
  `docs/after-readout-checklist.md`. T-038 (the release, Monday 2026-11-23) waits for it.
- **Jason (2026-11-18):** 0.3.0-beta.2 reaches her phone by a Drive link to the APK. Wording fixes from her
  run go into INSTALL.md before Monday; anything that needs an app change goes to 0.3.1.
- **Status:** written, merged onto `main` and gate-complete 2026-11-15. Not done until INSTALL.md has been
  followed once on his wife's phone (after Sunday's readout; the review and the six questions are answered).
- **Goal:** friends can install or upgrade; Claude can release by checklist.
- **Files:** `docs/RELEASING.md`, `docs/INSTALL.md`, `docs/release-notes/0.3.0.md`, `README.md`.
- **Depends on:** T-007.
- **Acceptance:** Jason reviews; copy per CLAUDE.md; the notes explain the new look and the data import.
- **Tests:** none (docs).
- **Real phone:** yes: the install guide on his wife's phone.
- **Device testing (Jason):** follow INSTALL.md once on his wife's phone.
- **Notes (2026-11-15):** the four files are written, not yet reviewed by Jason. The release notes are a
  draft with a "Check before release" list. RELEASING.md commits the version bump before `npm run release`
  (the script needs a clean tree; TECH-DESIGN section 12 lists the commit after the build). The Android
  install prompts in INSTALL.md are written from stock Android, not checked on a phone.

### T-034 Parity review
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** The test rig faults found in the 2026-11-17 device pass are T-100 (0.3.1).
- **Jason's review answer 10 (2026-11-16):** the ribs history card (a food not by weight with saved total
  hours) is fine as built; drop "by-weight" from the SPEC wording about Cook history rate cards (row T7).
- **Parity 1b tests (2026-11-16):** 12 of T6-T19 closed (`*.parity.test.ts(x)`, `src/lib/dst.parity.test.ts`, Kotlin `ParityTest.kt`); T16 with another agent, T18 open as a finding (`docs/parity.md` 1b).
- **Jason's decisions on the open rows (2026-11-16, also in `docs/parity.md` section 1):** D2 keep "Show
  180-500F". D9 goes into T-069: the Live cook banner also shows a hold past the food's hold limit. D10
  wording only for 0.3.0, done: the hold note for brisket and pork butt ends "Keep it above 140F." D11
  accept as built. P1 is T-072 (test only, no start-up guard; the locked-reboot test is required before
  every release). P2 accepted: one repeat proven on the phone in forced Doze, the six-repeat count and "Cook
  needs you" in Robolectric. P3 run on the phone. P4 at T-037 on the tester's Samsung. No parity decision
  is waiting on him.
- **Status:** review written 2026-11-15 (nineteenth session), `docs/parity.md`; open rows wait for Jason's
  decisions (section 1a). **The full device pass at 115% and 130% was run on Tue 2026-11-17** (HANDOFF,
  "The full device pass (T-034)"): 23 of 25 tests finished before the computer ran low on memory; 17 pass at
  both sizes, 6 fail on test rig faults (no app regression), `followups` and `turkey` did not get a result.
  The reruns wait for the rig fixes; `turkey` runs with beta.3. As first written here: the full device pass
  at 115% and 130% is not run
- **Goal:** every SPEC screen and failure mode that 0.2.0 handled works in the Expo build.
- **Files:** `docs/parity.md` (checklist: SPEC 3 screens, SPEC 5 live rules, SPEC 7 failure modes 1-15, mockups
  01-20 with fidelity PNG links).
- **Depends on:** T-016, T-019, T-023, T-025, T-028, T-030.
- **Acceptance:** no unchecked row, or each one accepted by Jason in writing.
- **Tests:** a full Maestro pass at 115/130%.
- **Device testing (Jason):** approve the fidelity sheets.

### T-035 Security pass before release
- **Status line brought up to date 2026-11-19: merged onto `main` and gated on 2026-11-16; the emulator
  checks it left (the `shared` device test, the beta.1 build's version, update offer, backup rules and
  permissions, the `bmgr` backup and restore) were run on 2026-11-17 (below and under T-038).** The line
  below is as first written.
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: in progress. The review (2026-11-16, read-only, `docs/proposals/2026-11-16-security-pass.md`,
  untracked) found 10 points; Jason approved fixes for 1 to 6, 8 and 10 the same day. The fixes are built on
  an agent branch (2026-11-16), unit-tested where possible, **not gated** (`npm run check` not run). The
  Kotlin tests (pit-share) compile outside Gradle but have **not been run**. The release build and the
  device checks are left for the main session. Not done until those pass.
- **Fixed (2026-11-16), by finding:**
  - 1 (medium; before any beta): `tools/release.sh` runs the Gradle build with the same
    `APP_VARIANT=production APP_VERSION=<version>` as the prebuild (expo-constants writes `assets/app.config`,
    what `Constants.expoConfig` reads, during the Gradle build; 0.3.0-alpha.5 said 0.2.0, build 200999,
    variant development). Its verify step and `--verify` check that app config: version, versionCode, app
    ID, variant production (`tools/release-app-config.mjs`). `--verify` on the real alpha.5 APK now fails with
    `WRONG APP CONFIG`. Tests: `tools/release.test.mjs` (dry-run Gradle step environment; expo-constants'
    own `getAppConfig.js` run in that environment; `--verify` on zip fixtures), `tools/release-app-config.test.mjs`,
    `src/platform/releaseVersion.test.ts` (a 0.3.0-beta.1 config reads 0.3.0-beta.1 / 300301 and is offered
    the next beta). RELEASING.md and TECH-DESIGN section 12 updated.
  - 2: backup stays on, with include-only rules (`plugins/backupRules.ts` + `withBackupRules.ts`,
    `android:fullBackupContent` and `android:dataExtractionRules`): the database (`files/SQLite`) and the
    0.2.0 data (`CapacitorStorage` prefs, `files/history.json`, their `.imported` copies). Everything else is
    left out, including the device-protected alarm store and any future token store. TECH-DESIGN section 10
    corrected (secure-store is not in the build); the HA token store requirement added there and to T-045.
    Tests: `plugins/backupRules.test.ts`, `tools/manifest.test.mjs` (the app manifest through `expo config
    --type introspect`), `app.config.test.ts`.
  - 3: `OpenedPlan.ownStorage` refuses a `file://` into the app's own data folders (canonical path) or
    `/proc`, and a `content://` of the app's own providers; same "Could not read that file.", logged
    without the path. Tests: `OpenedPlanTest.kt` (unrun).
  - 4: `suggestServe` is one computation (no loop over weeks); `parsePitPlan` refuses a serve date outside
    2000-2099 as damaged and clamps the pit temp to 150-700F, rounded. Test: `src/lib/sharedPlanBounds.test.ts`.
  - 5: the `PitShare` log line names exception classes with a fixed short reason (and an allow-listed errno
    name), never the message text. Tests: `OpenedPlanTest.kt` (unrun).
  - 6: `android.blockedPermissions`: `READ/WRITE_EXTERNAL_STORAGE` in both variants, `SYSTEM_ALERT_WINDOW`
    in the release only (React Native's dev tools use it). Tests: `app.config.test.ts`, `tools/manifest.test.mjs`.
  - 8: the update check opens only `https://github.com/MechEng70/pitplanner/releases/...` links
    (`releaseLink`), also for 0.2.0's saved link. Tests: `src/lib/updateLink.test.ts`, `src/db/legacyImport.test.ts`.
  - 10: SE-001 and SE-002 name `tools/snyk.sh`; TECH-DESIGN section 10 names `exp+pitplanner` and BROWSABLE.
- **Left as they are (Jason, 2026-11-16):** finding 7 (dev leftovers in the release build: dev routes,
  `exp+pitplanner`, `_sitemap`) and finding 9 (Send to developer free text, old cache copies).
- **Merged onto `main` 2026-11-16 and gated** (gate self-tests 153, Jest 771; the pit-share Kotlin tests ran
  for the first time: `OpenedPlanTest`, 27 tests, 0 failures; Semgrep and Snyk Code clean on the new Kotlin
  and scripts). **Still to do (main session, on the emulator):** change the device test `shared` (it opens
  a file from the app's own cache, now refused by design: open from Download through Files, keep one
  own-cache open as the regression); build `--version 0.3.0-beta.1` and check its version, update offer,
  backup rules and permissions; a `bmgr` backup/restore check of the rules. **Jason accepted the agent's choices, 2026-11-16** (alarm store out of the backup, the 0.2.0 files in,
  the 150 to 700F clamp, serve dates 2000 to 2099, the log line, storage permissions blocked in the dev
  build too).
- **Two checks he asked for (2026-11-16, by reading the code, not yet on a device):** (a) the 0.2.0 import
  marker is the `legacy_import` row of the kv table, inside the database, written in the same transaction
  as the imported data; the import reads it first and does nothing when it is there; the database, the
  0.2.0 files and their `.imported` copies are all in the backup rules. So a restore brings the marker
  with the data and the import neither reruns nor is skipped; a backup taken before the first start of
  0.3.0 has the old files and no database, and the import runs once after the restore. The `bmgr` check on
  the emulator is still owed. (b) `expo-secure-store` is not in the app yet; the rules only include, so its
  files would be left out, and `plugins/backupRules.test.ts` fails if the XML ever names SecureStore, secure
  or token.
- **Goal:** the release build reviewed: exported components, backup rules (secure-store excluded),
  permissions, no debug flags, no secrets; Semgrep and Snyk clean.
- **Files:** `plugins/*` as needed, `docs/design/SECURITY-EXCEPTIONS.md`.
- **Depends on:** T-034.
- **Acceptance:** the release manifest (`aapt dump xmltree`) matches TECH-DESIGN section 10; check passes.
- **Tests:** a node:test that inspects the prebuilt `AndroidManifest.xml` for exported receivers and
  `debuggable`.
- **Device testing (Jason):** none.

### T-036 Data export
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** Export my data and Restore from a file were done on his phone on beta.3 (2026-11-19: "Restored 3 cookers, 2 cook rates, and 1 cook").
- **Screen decided (Jason, 2026-11-16; proposal `docs/proposals/2026-11-16-data-export-ui.md`, option 1):**
  - Two rows under Cook rates in "Your numbers" on Gear. **SPEC's Gear section and mockup 16 get the rows
    before any code.**
  - "Export my data", subtitle "Cookers, rates and past cooks in one file": shares the `pitplanner-data` file
    (not the full dump); the name stays `pitplanner-data-<date>-<time>.json`. A failed share: "Couldn't
    export" / "Your data was not shared. Try again."
  - "Restore from a file", subtitle "Replaces the data on this phone" (Jason, 2026-11-16; first "Replaces the cookers, rates and
    cooks on this phone"): the system file
    picker only (`expo-document-picker`, a new dev build; lands in 0.3.0-beta.1). No open-with from another
    app.
  - Replace, after the confirm sheet: title "Replace your data?", text "This file has 2 cookers, 3 cook
    rates and 30 cooks, from Nov 16. They replace what is on this phone. Your plan stays."; when something
    was left out, "4 parts of the file could not be read and are left out."; buttons "Replace" and "Cancel";
    after, "Restored 2 cookers, 3 cook rates and 30 cooks."
  - Counts handle singular: "1 cooker", "1 cook rate", "1 cook", "1 part of the file could not be read and
    is left out."
  - Every refusal ends "Nothing was changed.": "End the cook first, then restore. Nothing was changed.";
    "This is not a Pit Planner data file. Nothing was changed."; "This file is from a newer Pit Planner.
    Update the app to restore it. Nothing was changed."; "This file is damaged. Nothing was changed."; "This
    file is too big to restore. Nothing was changed."; "There is nothing to restore in this file. Nothing
    was changed."
  - A history food the app does not know is kept on restore (today the reader leaves it out: change it).
  - No "Restore from a file" on Setup in 0.3.0: in `docs/design/BACKLOG.md`.
- **Screen built and merged onto `main`, 2026-11-16, gated:** Gear rows, the file picker
  (`expo-document-picker` ~58.0.5: a new dev build, no config change; its manifest adds an OPEN_DOCUMENT
  `<queries>` entry), the confirm sheet and the refusals, `src/lib/restoreText.ts` (the sentences, singular
  and plural), `src/platform/pickFile.ts`, `shareDataFile`, kit icons Upload and Download (paths from the
  mockup). A history food the app does not know is kept; a known food with an unknown method is still left
  out. Tests: `dataFile.test.ts` 21, `GearData.test.tsx` 19, `restoreText.test.ts` 11, `pickFile.test.ts` 6,
  `shareFile.test.ts` +1. Not seen on a device.
- **Choices made in the build:** no cook rates and no cooks are said ("This file has 2 cookers, no cook rates
  and no cooks, from Nov 16."; Jason, 2026-11-16, since a restore empties them), no cookers is left out (the
  phone keeps its own), and the Restored line uses the same list; a running cook is refused when the row is
  tapped, before the picker; a file over 1000 cooks counts as 1 part left out; the picker offers any file
  type.
- **Jason (2026-11-17):** the four strings are approved as built (option A). Closed: refusals and the Restored
  line show in the existing notice sheet titled "Restore from a file" with OK; the date reads "Nov 16"
  (`fmtMonthDay`, local time, no year); a file with no cook rates and no cooks says so in the list; one new
  string, shown only if the database write fails and is undone: "The restore did not work. Nothing was
  changed." Mockup 16 on the live canvas: the repo copy is the source (option B), closed. His look at the two
  rows on a device is part of the one stacked review.
- **Device testing (Jason):** export on the dev build, restore on a fresh install, rates and history match;
  a cancelled picker; a refusal.
- **Status:** logic built 2026-11-16 on the T-036 agent branch, unit-tested, not gated (`npm run check` not
  run). No screen part: nothing in SPEC or the mockups shows Export or Import, so the UI waits for Jason's
  answers in `docs/proposals/2026-11-16-data-export-ui.md`. (SPEC has no "history exportable" line; that is
  0.2.0's `legacy/src/lib/history.ts:1`.)
- **Goal:** Gear > Export shares a JSON dump of cookers, rates and history (SPEC: history exportable); importing
  that file restores it.
- **Files:** `src/lib/dataFile.ts` (pure: `buildDataFile`, `dataFileName`, `readDataFile`), `src/db/restore.ts`
  (`restoreData`), `src/db/repos/rates.ts` (`clear`), `src/db/repos/index.ts` (`transaction`),
  `src/lib/store.tsx` (`restoreData`). Still to come with the UI: `src/screens/gear/GearScreen.tsx`.
- **Built:**
  - The file, format `pitplanner-data` version 1, compact JSON, name `pitplanner-data-<UTC date>-<hhmm>.json`:
    `format`, `version`, `exportedAt`, `appVersion`, `units`, `gear` (smoker, griddle, oven), `rates`,
    `totalHours`, `rateLocks` (by food id), `history` (CookRecord[]: id, date, notes, pitTempF, lateMin
    number/null/absent, items with name, plannedMin, actualMin, log), `flags` (the one-time hints).
    Left out: the running cook (its alarms belong to the phone), the plan draft (Share plan moves plans),
    `ui`, the event log, the update check, `legacy_import`, dev flags, quarantine rows (these stay in the
    error screen's "Export my data" dump for Jason).
  - The reader treats the file as untrusted: 2,000,000 character cap before parsing; format and version
    check (`newer` asks for an update); every field checked by type and range and rebuilt from known fields
    only (unknown fields ignored, nothing path- or URI-like is ever read); foods and methods checked
    against `data/foods.json`; rates within `rateLimits`, total hours 0.25-36; ids `[A-Za-z0-9_.:-]`, 64
    chars; at most 1000 cooks (the newest) and 20 foods per cook; notes over 5000 chars cut. Each thing left
    out is listed (`part`, `key`, `reason`). A file with nothing to restore is refused, so it cannot wipe a
    phone. It also reads the error screen's dump (`pitplanner-export`, schema 1), so that file can be
    restored on a new install.
  - Restore: replace, in one transaction through the repositories; the caller passes `'replace'` after the
    user agreed. Refused while a cook runs. Never touches `active_cook` or any kv row but `units` and
    `flags`. No cookers in the file keeps the phone's; flags are joined. Unreadable values on the phone are
    quarantined before they are replaced. Any failed write undoes all of it.
- **Choices made without Jason (flag):** replace, not merge; refuse during a cook; a history food or method
  the app does not know is left out (the app tolerates them in history, so keeping them is possible); out of
  range numbers drop the value, never clamp; 1000-cook cap (the app has none); flags joined; plan untouched.
- **Open questions:** see the proposal page (placement and wording, file picker vs open-with, replace vs
  merge, a restore offer on Setup, Gear's file vs the full dump, `.json` vs its own extension).
- **Depends on:** T-028, T-029.
- **Acceptance:** export on the dev build, import on a fresh install, rates and history match.
- **Tests:** Jest round trip; bad-file validation. Built: `src/lib/dataFile.test.ts` (19),
  `src/db/restore.test.ts` (7), `src/test/restore.test.tsx` (2).
- **Device testing (Jason):** none.

### T-067 Fast test cook: a whole cook in minutes
- **Status:** **done**, closed 2026-11-16: Jason accepts it as built (emulator only; the phone run in the acceptance line is not wanted). Before that: built 2026-11-15 (eighteenth session); device test `fast-cook` passes on the emulator at 115%.
  Not run on the phone (needs Jason's yes to the listed actions). Asked for by Jason, 2026-11-15: "we should
  run a test cook, using minutes as hours and seconds as minutes to simulate".
- **Built:**
  - `src/lib/fastCook.ts` (pure, 8 Jest tests): `squeezeCook(input, plan, startAt, factor = 60)` moves every
    instant of a built plan toward `startAt` and shrinks the lengths the engine reads again on a live change
    (rest, slice, hold, prep lead, cooker preheat). The result is an ordinary cook: the store saves it and sets
    its alarms as for any cook. Nothing in `engine/` changed.
  - Dev link `pitplanner://dev/plan?seed=fast` (`app/dev/plan.tsx`, dev builds only): the mockup menu
    (brisket, wings, chicken breasts) on the mockup cookers, first step 20 seconds after the link opens, Serve
    about 12 minutes later; opens the Cook tab. `&x=<n>` picks another speed (`x=5`: about 2 hr 20 min).
  - Device test `fast-cook` (emulator, `x=240`, about 5 minutes with the test's own delays): Next up starts
    on Fire the smoker with alarms on the phone, every step is marked Done as it comes due, alerts show in the
    shade, no keep-or-move question, Serve opens Cook finished, ending the cook leaves no alarms.
- **Found while building (tell Jason):**
  - Steps that land in the same clock minute share one alert (`engine/alarms.ts`, one alarm per minute, as in
    any cook). At 60 times faster the 14 steps make about 4 alerts; the last one lists 8 steps, and Done on
    that alert marks all of them. For one alert per step the speed must be 5 or less (`x=5`).
  - A Done more than 2 and a half real minutes after a step counts as late (the engine rounds to 5 minutes)
    and the app asks keep or move serve, in real minutes. +15 and Not yet are also real minutes.
  - "N min past the step" repeats are every 10 real minutes, so a fast cook sees at most one per step: no
    flood.
  - Three kinds of step hang on engine constants in real minutes (Oven for holding, Set the smoker, hopper
    top-off). They ring at their squeezed times; after a change to the cook that re-times it they move to the
    real-minute lead or drop out. Followed step by step they have rung by then.
  - Saving a fast cook to history would feed a 9 minute brisket into the brisket rate: Discard it at the end
    (or `pitplanner://dev/alarm?cook=end`).
  - Not done: a full 60 times run watched on the emulator (it is longer than one tool run), and the phone
    run with the screen off.
- **Gate (2026-11-15):** `npm run check` passed all six steps on `main` with this task.
- **Goal:** a real menu's cook runs on the phone 60 times faster, so an 11 hr 25 min cook takes 11 min 25 s:
  every step, alarm, notification action and the Cook finished screen can be seen in one sitting before the
  real Saturday cook (T-037).
- **Not this:** a change to how real cooks are timed. Dev builds only; nothing of it in a release build.
- **Jason (2026-11-15):** "can be just a dev activity": a dev-only route like the other seeds, no user-facing
  control. So: started by a dev link (`pitplanner://dev/...`), the Saturday fixture as the menu, and the
  screen shows the squeezed real times (the cook really runs over the next minutes). Nothing left to settle.
- **To settle with Jason:** how it is started (a dev link like the other seeds, or a row on the hidden debug
  screen); whether the screen shows the scaled clock (5:00 PM) or real time; which menu (the Saturday
  fixture, or the plan on screen).
- **Notes for the build:** the engine takes time as an input, so the scaling belongs outside `engine/`: the
  plan's instants squeezed toward now by 60 before the cook is saved, alarms set from that. Steps 5 minutes
  apart become 5 seconds apart, so check what `setAlarmClock` and the notification grouping do with alarms
  seconds apart, and that "N min past the step" repeats do not flood.
- **Depends on:** T-021, T-023. Before T-037.
- **Acceptance:** the test cook runs start to Cook finished on the emulator with every alarm in order;
  then on the phone with the screen off.
- **Jason (2026-11-15, eighteenth session):** "that dev thing is just for testing. So maybe we only run that on
  an emulator then": no phone run. He wants to step through it and see how things happen; how is open (a
  visible emulator window he drives, or screenshots of every step from the device test).
- **Jason (2026-11-15, later):** "You drive it, and then I read it." Built: the `fast-cook` device test saves
  the Cook tab at every step as it comes due and the notification shade at every new alert, side by side in
  time order: `tools/device/out/fast-cook-1.png` to `-4.png` (not committed; `out/` is git-ignored). Passes
  at 115%. On the emulator the full-screen alert permission is off, so every picture shows "Alerts are off.
  Steps may not ring." (the alerts do ring).
- **Jason's look (2026-11-15):** the four fast cook strips approved ("all the fast cook stuff I think look
  pretty good").
- **Tests:** unit test for the scaling (pure); a device test on the emulator.
- **Real phone:** no (Jason, 2026-11-15: emulator only).

### T-037 Saturday cook on the Expo build (SPEC definition of done)
- **Done on the rehearsal of Wed 2026-11-18 (Jason, that evening: "T-037 closes on today's rehearsal; I
  don't load Saturday's plan"), with the overnight check added when it is read.** On his phone,
  0.3.0-beta.2: 14 alerts, each rang once and within 1.6 seconds of its time; the alert after the locked
  reboot was posted before the first unlock (the phone itself stays silent until unlocked, his judgment,
  now shown by the ring log); 8 of the 14 fired with the phone in deep idle; taps made with the app swiped
  away were applied with their own times; after Discard no alarm was left and history and rates were
  untouched. Not run on a phone, with where each is covered by tests: `docs/t037-checklist.md`, "What today
  did not test". The overnight check (first ring 5:30 AM Thu 2026-11-19 out of a night of deep idle) is in
  the same file. Readout Thursday 2026-11-19. No Saturday cook.
- **Overnight check: PASS (Jason, Thu 2026-11-19). Readout done the same day; T-037 passes for 0.3.0 and
  the freeze on `main` ends.** Pass line as reworded by Jason: "ring within 1 min after the phone spent
  hours in deep idle overnight." Alarms set the evening before came through about 7 hours of deep idle (4
  hours unbroken, 1:11:25 to 5:11:26 AM); the 5:30 AM alert rang at 5:30:01.085 AM, 1.085 seconds late; the
  other three first rings and the six repeats were each under 0.06 seconds late; no alarm of the app left
  after Discard. The first wording ("while the phone was in deep idle") could not be met on this phone:
  `min_time_to_alarm=+1h0m0s0ms`, so Android leaves deep idle when a `setAlarmClock` alarm is under 1 hour
  away (idling history "normal ... (alarm)" at 5:11:27 and 5:59:28 AM; the phone was in light idle at the
  ring). The phone was unplugged at 6:51 PM; the cook was restarted at 7:18 PM with the same plan (Jason
  showing a friend). Table, evidence and the readout: `docs/t037-checklist.md`, "Overnight check" and
  "Readout".
- **Checklist:** `docs/t037-checklist.md` (the plan to load, Friday's upgrade over 0.2.0 with T-038's phone
  check, Saturday's taps with fixture times, the +15 pass line, Sunday's readout). Brisket 10 lb so the
  first ring is 7:50 AM (Jason: nothing before 7:30 AM).
- **Plan change (Jason, 2026-11-16): Saturday is a staged cook, no food.** The full-length real timeline
  (brisket, wings, breasts) on his phone, on 0.3.0-beta.2 (beta.1 until 2026-11-17; beta.2 has the Start
  cook fix); the phone locked, unplugged and idle between
  steps. Used on purpose during it: Adjust, Pit went out (and Back up to temp), Not yet, one Undo, and one
  reboot mid-cook. It ends with Discard, so the cook rates are not touched. This replaces "a real cook with
  food" as the 0.3.0 gate; the acceptance below (each alarm within 1 min of plan, none lost on the reboot,
  no duplicate alarms) is unchanged. The Sunday readout uses the alarm ring log (T-068), the debug file and
  `dumpsys deviceidle`.
- **Added by Jason, 2026-11-16:** (1) on the Saturday cook, confirm every step alarm rang on time with the
  phone idle and locked between steps, and read the Doze history back afterwards (`dumpsys deviceidle`) to
  show the phone really was in deep idle. (2) Parity P4: run the locked-reboot check once on the tester's
  Samsung too, after the T-072 fix is in. Not added: the six-repeat run (he will not ignore a real step
  for an hour; Robolectric proves the count and "Cook needs you").
- **Android versions (Jason, 2026-11-15):** run the `alarm` device test on emulator images for Android 14 and
  15 as well as 16 (one tester has the latest Samsung; none known below 14).
- **Emulator prep done (2026-11-15, nineteenth session):** `tools/device/avd.sh` takes `AVD_API` (34, 35;
  default 36), each version its own AVD. The `alarm` device test passes at 115% on Android 14, 15 and 16: the
  test alarm rings with the screen off and in forced deep idle off the battery allowlist, and the debug
  screen's test alert rings and leaves the stored list. Two rig fixes, none in the app: the test read the
  stored list where it was before Send to developer (T-065) went above it; a fresh image has no font scale
  to put back. The real cook is still Jason's.
- **Ready for Saturday (Wed 2026-11-18, moved from Friday by Jason):** the checklist's table is done to step
  15 on his phone (0.3.0-beta.2 / 300302). Saturday's cook is started and sits on the phone three nights:
  13 alarms pending, each time once, the first Fire the smoker Sat 8:50 AM, then Brisket on the smoker
  9:10 AM, the last 5:00 PM; nothing before 8:30 AM; nothing left from a 250F cook he started and discarded
  first. The times column of `docs/t037-checklist.md` is filled from that read. One tap only on Share plan
  and Export my data until the share guard is merged.
- **Status:** **done** on the rehearsal of 2026-11-18 (Jason); the overnight check of 2026-11-19 is added to `docs/t037-checklist.md` when read; readout Thursday 2026-11-19. Was: todo (Jason, hands-on): Saturday's cook, then Sunday's readout.
- **Goal:** a full cook (brisket, wings, breasts) on the dev build with every alarm on time with the screen off,
  including after a reboot mid-cook; Adjust, Pit went out, Not yet and End cook leave no duplicate alarms.
- **Files:** `docs/alarm-testing.md`, `docs/HANDOFF.md`.
- **Depends on:** T-034.
- **Acceptance:** each alarm within 1 min of plan; none lost on reboot.
- **Tests:** any bug gets a regression test.
- **Real phone:** yes: the real Saturday cook with alarms.
- **Before 0.3.0 ships (Jason, 2026-11-13):** run the `alarm` device test once on an emulator image matching
  each Android version the testers actually use, if any is below 16. Jason gives the list of versions;
  `tools/device/avd.sh` needs an image and AVD per version (it is fixed to API 36 today).
- **Device testing (Jason):** the cook.

### T-038 Upgrade test and cut 0.3.0
- **0.3.0 is released: Thu 2026-11-19, 11:01 AM** (published by Jason:
  https://github.com/MechEng70/pitplanner/releases/tag/v0.3.0). A normal release, not a pre-release, marked
  Latest; one file, `pitplanner-0.3.0.apk`, version code 300999, SHA-256
  `cf2641b68a232ce09a490d05caa0b7adb700f050f5dfeeee7b5cef84049cc9c2` (GitHub's own digest of the uploaded
  file is the same); tag `v0.3.0` on `53566f8`, the commit he built. Before publishing, on the release file:
  the upgrade from the real 0.2.0 on the test emulator (`PASS  upgrade from 0.2.0`) and the locked reboot
  (PASS 6 of 6); on his phone, installed over beta.3, Gear shows 0.3.0 and the brisket rate is still 0.65.
  **The update offer (RELEASING section 8), checked on an emulator, not on a phone (Jason, 2026-11-19: his
  wife's phone is not part of any test):** the real 0.2.0 on the Android 15 test emulator
  (`pitplanner-api35`, 11:04 AM, against the live release) shows on Gear "Update available. Version 0.3.0.
  Download it in your browser, then open it to install.", linking to
  `https://github.com/MechEng70/pitplanner/releases/download/v0.3.0/pitplanner-0.3.0.apk`, which answers 200
  with 106,098,517 bytes. **T-038 is done.** `npm run snyk:monitor` is owed on 2026-12-01, not before.
- **Phone check, first half done early (2026-11-17, Jason's yes to each adb line):** beta.1 installed over
  0.2.0 on his phone (0.2.0 / 200 before, 0.3.0-beta.1 / 300301 after, same signing key); the full-import
  notice showed; he checked Gear, Cook rates, Cook history and Plan against the 2026-11-15 copy of his 0.2.0
  storage: all as expected, the smoker as Pit Boss Sportsman 850. A running 0.2.0 cook (serve Sat Nov 21)
  came across; he discards it before the staged cook. Left for Friday: `docs/t037-checklist.md` steps 3 and
  8 to 15. On the emulator the same day, on beta.1: built and verified (0.3.0-beta.1, 300301, production; no
  banned permissions; backup attributes), upgrade from the real 0.2.0 PASS, locked-reboot PASS (6 of 6),
  Gear reads "Pit Planner 0.3.0-beta.1". Also on the emulator (2026-11-17): a `bmgr` backup and restore on the lock emulator brings the database
  back (cookers, the `legacy_import` marker and the other kv rows) and leaves the alarm store out, as the
  rules say; the update check ran (`checkedAt` set, nothing newer on GitHub to offer, so "offers betas" is
  proven by the unit tests only); the debug screen opens with 5 taps on the version line and a
  `pitplanner://debug` link is refused in the release build. Not read: the Send to developer file itself
  (the share sheet is never captured); it takes its version from the same source as Gear's line.
- **beta.2 (2026-11-17, afternoon):** beta.1 had a bug Jason found on his phone: Start cook did nothing
  after a cook had ended, until the app was reopened (fixed in `d2fdccc`, regression test
  `src/screens/plan/StartCook.test.tsx`). 0.3.0-beta.2 built by Jason (300302, SHA-256
  `e27ea9b350ee9ddb04cd876acdcde6fe1c0fce31170de072df83df6f0958b242`). His first try stopped in the gate, in a
  terminal only: forced colour ended up in the release script's versionCode (fixed in `1cecd97`, tooling
  only, a freeze exception he approved). On the emulator, all PASS: verify (cert, 300302, production; the
  permissions are beta.1's, no storage permissions, no SYSTEM_ALERT_WINDOW); upgrade from the real 0.2.0;
  start, end, start on the release build after Discard and after Save to history, in one app process;
  locked-reboot 6 of 6 (second run; the first stopped at the rig's 20 minute guard, a rig timing fault
  listed in `docs/after-readout-checklist.md`). On his phone, each adb line after his yes: beta.2 over
  beta.1 (300301 to 300302); 16 seconds later, the app not opened, the running cook's 18 alarms were
  registered again (`RestoreReceiver` on `MY_PACKAGE_REPLACED`); he then saw the cook with Start cook greyed.
- **Correction to the bullet above (debug file from his phone, 2026-11-17 4:24 PM):** no 0.2.0 cook came
  across. The import's report on the phone reads running cook: no; the cook in Sunday's copy had been ended
  in 0.2.0 before the upgrade. The cook on the phone was started on beta.1 at 2:53 PM that day and fires the
  smoker at 8:55 AM Saturday, not the copy's 6:30 AM: the Plan's five foods carry ids only 0.2.0 makes
  (`crypto.randomUUID()`; 0.3.0 ids start with "i", `src/lib/itemId.ts`) and differ from the copy's, so the
  menu was made again in 0.2.0 after Sunday's copy (Add food, Cook again or Open shared plan), and food
  added that way has no rate of its own: the briskets plan at the saved 0.65 hr/lb, not the 0.9 each had in
  the copy. The saved rates were not touched after the import. Sunday's copy through the real import and
  plan path (a local test, not committed) gives 6:30 AM, so the import does not lose a food's own rate. A
  normal user path, not a defect (Jason's rule for it, 2026-11-17); no code change. The 11-17 check against
  the copy compared the smoker, griddle, oven, the two saved rates, the past cook and the plan's date, temp
  and foods as Jason saw them; it did not compare any food's own rate, any fire or step time, the running
  cook or the alarms. So the import of a running 0.2.0 cook is not proven on his phone; it is proven on the
  emulator (2026-11-17, `tools/device/upgrade020.sh setup`, `live`, `check`, `alarms`, PASS): a 0.2.0 cook left running with steps still ahead (2 lb of wings, six alarms from 4:45 PM) was upgraded to beta.2 on the test emulator: the import kept it (running cook: yes, nothing lost), the app set its six alarms (its log: "set 6, exact"), Cook showed it with Start cook greyed, AlarmManager held each of the six once at 0.2.0's times, and the first carried-over step rang on time (4:45:00 PM, "Fire the smoker to 225F." posted, its repeat set for 4:55 PM, no crash). One limit of the rig: `check` force-stops the app after
  the notice, which makes Android drop its alarms, so the app was opened once more, as a user would, before
  the alarms were read; the alarms set at the import itself were seen in the app's log only. Friday's steps
  9 to 11 use the cook now running.
- **Jason (2026-11-17, second answer; replaces "release on the day the readout passes"):** the release
  waits. Order: Sunday 2026-11-22 the readout passes; Sunday afternoon T-033 and T-031 on his wife's phone
  (`docs/after-readout-checklist.md`); Monday 2026-11-23 the 0.3.0 release. T-038 keeps depending on T-033. If
  the Samsung tester declines the locked-reboot check, the release notes say so (draft "if declined" line in
  `docs/release-notes/0.3.0.md`).
- **Status:** done: 0.3.0 was cut and released on 2026-11-19 (HANDOFF, twenty-eighth session). Was: todo
- **Goal:** 0.3.0 on GitHub Releases; Jason's 0.2.0 install upgraded in place with its data imported.
- **Files:** `package.json` (0.3.0), `docs/release-notes/0.3.0.md`, `docs/HANDOFF.md`.
- **Depends on:** T-012, T-033, T-035, T-036, T-037.
- **Approach:** emulator upgrade test with the real 0.2.0 APK, then `docs/RELEASING.md`. Publish 0.3.0 as a
  normal release (not a prerelease) so 0.2.0's update check (`/releases/latest`) sees it.
- **Added to the acceptance by Jason, 2026-11-16 (from T-016):** a locked reboot on his phone with the release
  build: a step that comes due while the phone is still locked rings before unlock.
  **Checked off by Jason, Wed 2026-11-18 (T-037 rehearsal, 0.3.0-beta.2):** rebooted 12:29 PM and left locked;
  the 12:40 PM step alarm was back and delivered at 12:40:01 PM while still locked (Android's alarm
  statistics, read 12:50 PM); no crash of the release app. Nothing was heard until he unlocked at 12:43 PM,
  when every app's notifications sounded: "a device issue not an app issue" (his judgment; on this OnePlus
  nothing from any app shows or sounds before the first unlock). Not read yet: the ring log's 12:40 PM
  record (alert posted or not), from that night's debug file. Details: `docs/t037-checklist.md`.
- **Acceptance:** release `v0.3.0` with APK and SHA-256; `snyk:monitor` ran; Jason's phone upgraded with gear,
  rates and history intact (or the notice says what was not kept).
  The emulator upgrade test checks the imported cookers, rates, plan and history on the actual Gear, Plan and
  History screens, not only in the database (Jason, 2026-11-13; T-012 could only check the database).
  Upgrade with a live cook on the real phone (Jason, 2026-11-13; emulator run in T-016): a cook started in
  0.2.0 with alarms pending, 0.3.0 installed over it, each alarm fires once and on time, none twice; and
  `USE_EXACT_ALARM` is still granted after the upgrade.
- **Tests:** `npm run check` at the tagged commit.
- **Real phone:** yes, after the emulator: 0.3.0 over 0.2.0 with Jason's real data.
- **Device testing (Jason):** optional safety copy first (HANDOFF backup route); install 0.3.0 over 0.2.0;
  check Gear, Cook rates and history.

### T-039 Remove `legacy/`
- **Jason (Mon 2026-11-30): still held; date to be set.** It did not run on Friday 2026-11-27 (queued for
  that day on 2026-11-23). 0.3.0 shipped 2026-11-19, so the week is up; confirm with him on the day that
  there was no rollback.
- **Status:** todo, held; date to be set.
- **Goal:** delete the Capacitor reference code once 0.3.0 has been out a week with no rollback.
- **Files:** `legacy/**`, `.semgrepignore`, `.snyk`, `.prettierignore`, docs that mention it,
  `src/theme/tokens.test.ts` (it reads `legacy/src/ui/ui.css`: freeze the expected values in the test first).
- **Depends on:** T-038 plus one week.
- **Also (main session, 2026-11-23):** the ignore lists in `eslint.config.js`, `jest.config.js` and the
  `EXCLUDE` list in `tools/snyk.sh`; TECH-DESIGN (9 mentions), SPEC (1), SECURITY-EXCEPTIONS (the `legacy/`
  exclusion); CLAUDE.md's `legacy/` line and TASKS' "How to work a task" step 1 point at tag `v0.2.0` (the
  app is at the root there: `git show v0.2.0:src/...`). The ~38 source comments naming `legacy/` paths stay,
  with one CLAUDE.md line saying old paths live at the tag. About an hour; one Opus agent or the main session.
- **Acceptance:** check passes; tag `v0.2.0` still has the old app.
- **Tests:** existing.
- **Device testing (Jason):** none.

---

## Phase 11: After the beta

### T-040 Lane chart full screen (Jason's idea)
- **Status:** todo (mockup first)
- **Goal:** tap the lane chart to open it full screen in landscape until closed.
- **Files:** `docs/mockups/source/LanesFull.dc.html` + PNG, `src/screens/cook/LanesFull.tsx`,
  `expo-screen-orientation`.
- **Depends on:** T-021; Jason approves the mock.
- **Acceptance:** opens and closes; back closes; times never truncate.
- **Tests:** RNTL open, close, back.
- **Device testing (Jason):** a 12-hour cook chart, rotated.

### T-041 Oven warming drawer: use it or drop it
- **Status:** todo (Jason decides)
- **Goal:** `OvenProfile.warmingDrawer` is stored but unused; either the planner offers it as a hold place
  (failure mode 15, at or above 140F) or the field goes.
- **Files:** `engine/plan.ts` (only if kept, with new tests), `src/screens/gear/CookerSheets.tsx`.
- **Depends on:** T-027.
- **Acceptance:** per decision.
- **Tests:** an engine unit test if kept.
- **Device testing (Jason):** none.

### T-062 A name of the user's own for a food
- **Status:** todo (next version; `docs/design/BACKLOG.md`)
- **Why (Jason, 2026-11-14):** "user should be able to name it but default it to '11.5 lb brisket'
  initially"; "save ability to enter a username until next version."
- **Goal:** a name field on Food details that replaces the default label of T-061 everywhere it shows.
- **First step:** a mockup of the field for Jason's yes (new UI), then `ItemInput.name`, Food details, tests.
- **Depends on:** T-061, T-038 (0.3.0 out).

### T-060 Food cooking faster than the plan: brisket thickness and the starting smoker temp
- **Status:** todo (next version, after 0.3.0; needs Jason's answers and a decision on the behavior first)
- **Why (Jason, 2026-11-14):** on his 0.2.0 cook an 11.5 lb brisket, planned at 250F for 8 hr 50 min on
  heat, heated far faster than the plan. The equipment was not running hot: the grill held its set temp
  (his first report read that way; he corrected it after the chart was read). In his words: the initial
  temp was wrong, "we should have started lower"; "brisket has a thickness that we are not accounting for
  in the smoking process"; "the meat is heating faster and that is not what we want for a brisket. Slow
  and steady for tough meats." He turned the controller down at 1 hr 15 min because the meat was heating
  too fast. "We need to remember that behavior for the next version."
- **What the app does today:** time on heat comes from weight (hr/lb, or the size-adjusted model, time ~
  weight^exponent) scaled by smoker temp (`tempModel` in `data/foods.json`). Nothing knows how thick the
  cut is; the plan has one smoker temp for the whole cook; every settable temp from 200 to 300F is offered
  for brisket without comment; a cook that is turned down part way keeps its 250F timing.
- **Not this:** a grill missing its set temp, and not the Plan tab's "finish earlier" conflict fix dropped
  from SPEC on 2026-11-14.
- **Goal (to be settled with Jason):** a plan that keeps a tough cut low and slow, and a cook that follows
  what actually happens. Candidates, none decided:
  1. Thickness as an input for brisket (and other cuts where it matters), feeding the time on heat.
  2. A recommended smoker temp per food, with a note or warning when the plan's temp is above it for a
     tough cut (data in `data/foods.json`, not code).
  3. A smoker temp change during the cook (the user says "now at 225F") re-times what is left.
  4. A food running ahead of its rate re-times from probe readings (Home Assistant: T-050, T-054).
  Any cooking number (a temp ceiling, a thickness rule) needs a source, as for T-059; ask Jason which
  sources he trusts before choosing numbers.
- **Jason's answers (2026-11-14, during the cook):**
  - The cut: bought as a whole packer and cut down to a flat; about 1.5 inches thick in most places. The
    app's "brisket" is one food timed by weight, with no packer or flat choice and no thickness.
  - The probe: at about mid level at first; when he wrapped it he moved it to the end, pushed in about 5
    inches.
  - Why 250F: chosen so the brisket would be done for a 5:00 PM serve. The same cook has a smaller brisket,
    tri-tip and wings. So the serve time and the other foods drove the smoker temp up, and nothing in the
    app said that was a poor trade for a brisket.
  - End of the cook (Jason, later on 2026-11-14): the 11.5 lb brisket was pulled at 1:00 PM, because its
    temp had been stable at 210F for a few hours. He then turned the smoker back up to 250F "for the
    brisket and then tritip" (taken to be the smaller brisket still on; to confirm). Against the plan: 8 hr
    50 min on heat planned; the chart's cook time at 1:01 PM was 6 hr 36 min, about three of them level at
    205 to 210F.
- **What that adds to the candidates:** (1) is a cut choice (packer or flat) as well as, or instead of, a
  thickness number; (2) matters most when the temp is raised to make a serve time, so the note belongs
  where the temp is chosen (the temp menu rows already show the fire time) and in Conflicts.
- **Evidence:** `docs/screenshots/pitboss_001.jpg` (Jason, 2026-11-14): the Pit Boss app's chart for the
  cook, 4 hr 58 min, in F. Read off the image, so within about 5F and 5 minutes; only the set temp line is
  named in the image, the other lines are taken to be the grill (blue) and two probes (green, yellow):
  - Set temp: about 250F for the first 1 hr 15 min (the plan's temp), then about 220 to 225F until about
    3 hr 35 min, then about 205F to the end.
  - Grill: 20 to 25 minutes to come up, with one dip of about 20F on the way; after that within a few
    degrees of the set temp at every stage.
  - Green probe: 165F at about 1 hr 20 min, a slow climb through 165 to 185F until about 2 hr 55 min, 205F
    at about 3 hr 25 min, then level at 205F. Yellow probe: 45F rising to 65F (not in the food).
  - Against the plan: 205F on the probe at about 3 hr 25 min, with 8 hr 50 min planned on heat, even though
    the smoker was turned down below the plan's temp after 1 hr 15 min.
- **Evidence, second chart:** `docs/screenshots/pitboss_002.jpg` (Jason, 2026-11-14, taken at 1:01 PM; not
  committed yet: the phone's status bar with other apps' icons lies over the chart, and the repo is public).
  The whole cook to the pull, 6 hr 36 min. Read off the image, so rough; its times come out about 10%
  earlier than the first chart's for the same events, so take times within about 20 minutes:
  - Set temp: about 250F for the first hour or so, about 220F, a short step up to about 235F, then about
    208 to 210F for the rest, until the last 10 minutes, where it goes back up toward 250F.
  - Grill: on the set temp throughout.
  - Green probe: about 165F at 1 hr 10 to 1 hr 20 min, a slow climb to about 185F, about 205 to 210F from a
    little after 3 hr, then level to the end; it starts to drop in the last minutes (the pull).
  - Yellow probe: 45 to 65F throughout (not in the food).
- **Jason's note, mid-afternoon 2026-11-14 (dictated, so some words are unclear; ask before relying on a
  number):** the tri-tip and the small brisket are not reaching 185-200F. The Chef iQ probes read about 160F
  and have not reached 180F. The Pit Boss app had shown the same food much higher than it shows now: P1 reads
  165 and 170, P2 reads 170 (the tri-tip is the yellow line on a chart he took earlier at 255F). Chef iQ says
  47 minutes to reach the target temps; that differs a lot from the Pit Boss temps, which worries him ("for
  some reason... the app just isn't showing correctly"). The smoker is at 250F. The wings are not started: he
  put them off until 3:20 PM because of the tri-tip and the small brisket. He will add screenshots of both
  apps as `docs/screenshots/pitboss_003.jpg`, `_004` and probably `_005` (that folder is git-ignored), and
  write up more. Probes (Jason, same afternoon, from memory: "I believe that's the way it is"): each food has
  two probes, one from each maker, close to the same spot: Pit Boss P1 and Chef iQ probe 1 in the brisket,
  Pit Boss P2 and Chef iQ probe 2 in the tri-tip. Disregard "I've got those pulled right now" (Jason: he cannot recall what it was
  about). What it adds here: two thermometers in the same food disagreeing by 10F or more, and a
  later food (wings) pushed back by hand because earlier food ran long: the opposite of the brisket that
  finished early.
- **Jason's note, about 3:30 PM 2026-11-14 (dictated; ask before relying on a number):** the app's brisket
  "done" step came up at 3:30 PM and he hit Done by accident; 0.2.0 has no way to take that back. The brisket
  was not done: it was not at 200F and not tender, so he left it on, put the wings on, and is turning the
  smoker up to about 280F ("I should have turned it up to 300. I missed that setting"). His ask: "if
  there's things that are missed, we should be able to go back and set... on the full timeline, I should be
  able to click on the timeline and readjust it if something happened" (in BACKLOG.md; whether an undo for
  Done belongs in 0.3.0's Cook screen is a question for him). Probes, corrected: the charts are in
  `docs/screenshots/pitboss_003.jpg` to `_005.jpg` and `pitboss_006.png` (git-ignored; read on 2026-11-14,
  see "Evidence, charts 3 to 6" below). In `pitboss_006.png` the Pit Boss app's lines are probe 3 ambient,
  probe 3 food and probe 1 food;
  the small brisket went on first and is probe 3 in that image, and he thinks Pit Boss probe 3 pairs with
  Chef iQ probe 1 and Pit Boss probe 1 with Chef iQ probe 2 (Jason, later the same day: the image has the
  Pit Boss probe 1 and probe 2 readings, and under them lines named "probe 3 food temp" and "probe 1 food
  temp"; "small brisket = probe 3" means that probe 3 food temp line in `pitboss_006.png`. Read the image
  to settle the pairing). The brisket had only reached about 170F.
- **2026-11-15 (Jason):** the cook is done. The chart files `pitboss_002.jpg` to `_005.jpg` and
  `pitboss_006.png` are deleted (his yes); what they showed stays below in words, so the pairing can no
  longer be settled from an image: only Jason can say. `pitboss_001.jpg` stays in the repo (his call).
  Phone reads for this task (read-only, his yes; files in the git-ignored
  `tools/device/out/t060-2026-11-15/`): `dumpsys package` (0.2.0, versionCode 200, updated 2026-11-12),
  `dumpsys alarm` (the app's entries only), and the app's own logcat lines, which came back empty: the
  phone's log buffer held nothing from the app's uid, so there is no log of the 2026-11-14 cook. The alarm
  dump shows 18 exact alarms of 0.2.0 pending for Saturday 2026-11-21, 6:30 AM to 5:00 PM: a cook started
  for next Saturday. Nothing about the 2026-11-14 cook is left in it. The stored cook data can only come
  out through the app.
- **Evidence, charts 3 to 6** (`docs/screenshots/pitboss_003.jpg` to `_005.jpg`, `pitboss_006.png`; read
  by a session on 2026-11-14, described in words only: they are git-ignored and never go into the repo).
  Read off the images, so temps within about 5F and times within about 20 minutes.
  - **`pitboss_003.jpg`** (Pit Boss app, portrait, phone clock 2:55 PM, cook time 8 hr 19 min). Its legend
    names all four lines, which settles what the first two charts left as a guess: grey is the set temp,
    blue the grill, **green is Probe 1, yellow is Probe 2**. The tiles under the chart read: grill 247F,
    "Heating to 250", P1 165F, P2 170F, each with a target that looks like 180F (half hidden).
  - **`pitboss_004.jpg`** (the same chart full screen, landscape, cook time 8 hr 31 min). The clearest
    one. Set temp: about 250F to about 1 hr 15 min, about 222F to about 2 hr 15 min, a step up to about
    235F until about 2 hr 40 min, about 222F again to about 3 hr 30 min, then about 208 to 210F until
    about 6 hr 35 min, then back to 250F to the end. Grill: starts warm (135 to 175F on the two charts),
    up in about 25 minutes, then on the set temp at every stage. Probe 1 (green, the 11.5 lb brisket):
    about 45F at the start, climbing from about 30 minutes, about 165F at about 1 hr 30 min, a slow climb
    to about 185F at about 3 hr 20 min, about 208F at about 3 hr 45 min, then level at about 208 to 210F
    for about three hours; it falls to about 75F at about 6 hr 50 min (the pull at 1:00 PM, probe out)
    and stays there until about 8 hr 10 min, when it jumps to about 165F. Probe 2 (yellow): 45F rising
    slowly to about 65F for the whole cook (not in food), then the same jump at about 8 hr 10 min to
    about 170F. So both Pit Boss probes went into the food still on the smoker only at about 2:35 to
    2:55 PM; before that the Pit Boss app had no reading of the small brisket or the tri-tip at all.
  - **`pitboss_005.jpg`** (Chef iQ app, phone clock 2:57 PM). Probe 1: 159F of a 180F target,
    "Calculating...", ambient 168F. Probe 2: 158F of a 180F target, "Remove in 48m", ambient 204F. Both
    on Manual.
  - **`pitboss_006.png`** (a Home Assistant dashboard, not the Pit Boss app; no clock in the image, the
    file is from 3:29 PM). Grill card "PitBossSmoker Grill temperature": target 270F, reading 217F,
    "Fan". Then five sensors with small history lines: PitBossSmoker Probe 1 172.0F (rise, long level
    stretch, a drop, back up: the big brisket, the pull, the move to another food); PitBossSmoker Probe 2
    177.0F (low for the whole cook, one step up at the end); Probe 3 Ambient temperature 183.7F (flat,
    then up late and jumpy); Probe 3 Food temperature 166.6F and Probe 1 Food temperature 161.6F (both
    flat, then a climb late). The three "Probe N food/ambient" sensors have the Chef iQ shape (food and
    ambient per probe), so they are taken to be the Chef iQ probes under Home Assistant's names; the
    Chef iQ app itself calls its probes 1 and 2.
  - **What the four add:**
    - Two thermometers in the same food: at 2:55 to 2:57 PM Pit Boss read 165F and 170F where Chef iQ
      read 159F and 158F (6F and 12F apart); at about 3:30 PM, 172F and 177F against 166.6F and 161.6F
      (5F to 15F apart, depending on the pairing). Pit Boss was the higher one every time.
    - **The pairing is not settled by the images, and only Jason knows it** (Jason, 2026-11-14: he
      knows it only because he placed the probes himself, with many probes across the meats). Nothing
      in `pitboss_006.png` ties a Pit Boss probe to a Chef iQ probe or a probe to a food; "small brisket
      = probe 3" is his memory. **When this task is picked up again, ask him for the pairing before
      comparing any two probe lines**, and have him write it down at the start of the next cook (which
      probe, which maker, which food, where in the food). Home Assistant's entity names (T-050) say
      which sensor is which, not which food it is in. What this means for the app: any feature that
      re-times from probes (candidate 4) needs the user to say which probe is in which food.
    - Chef iQ's ambient sensors read 168F and 204F with the grill at 247F: the air next to the meat was
      40 to 80F under the grill's own reading. A plan timed from the set temp does not see that.
    - The grill read 217F against a 270F target at about 3:30 PM (just turned up, or the lid open for
      the wings; Jason's 3:30 PM note says he was turning it up to about 280F).
    - The big brisket's level stretch at 208 to 210F ran with the set temp at 208 to 210F: the meat had
      reached the smoker's temp and could not go higher, so the level line alone does not show doneness.
      It was done all the same: Jason checked it with a probe before pulling and "it was good to go"
      (Jason, 2026-11-14). So the 11.5 lb flat was probe tender at 6 hr 36 min against 8 hr 50 min
      planned.
- **Logs (Jason, 2026-11-14):** pull the logs from the phone once his cook plan is complete, for this
  analysis. Not before he says the cook is done; the phone hold and the list-and-yes rule apply.
- **First step:** the answers above, then a SPEC section and mockups for any new UI (no UI element without
  his yes), then the data and engine work with tests.
- **Files (expected):** SPEC.md sections 3 and 4, `data/foods.json`, `engine/plan.ts`, `engine/live.ts`,
  Food details, the Cook screen.
- **Depends on:** T-021 (Cook screen), T-038 (0.3.0 out). Related: T-050, T-053, T-054 (Home Assistant
  probes), T-059 (sourced food numbers).
- **Acceptance:** per the decision. Nothing re-times without the user's tap.
- **Tests:** engine unit tests for whatever is decided; RNTL for any prompt.
- **Device testing (Jason):** a real brisket cook.

---

## Phase 12: Home Assistant (after 0.3.0)

Plan: `docs/HA-INTEGRATION.md` (Phase 0 done: `docs/ha-entities.md`).

### T-063 Take back a step marked Done by mistake
- **Jason's answers to the build's questions (2026-11-15, 4:15 PM):** (1) Undo also takes back changes made
  to the cook after the Done, and the row says so (as built). (2) The row names the step as Next up words it,
  "Undo: Check the brisket" (as built). (3) An overdue step taken back rings again 10 min later (as built).
  (4) Add a proper undo arrow icon to the kit; the row stops using Start over's icon. **Built.** (5) Cook
  finished gets a way back to the cook for a Serve marked Done by mistake ("Back to the cook"; approved as a
  new control on that screen; write the SPEC line with it). **Built.**
- **Jason's answers (2026-11-15, 5:00 PM):** Back to the cook stays in the accent colour; it always gets its own line under Discard this cook (built; he confirms from the screenshot).
- **Gate, follow-up (2026-11-15):** the undo arrow icon and Back to the cook are on `main`; `npm run check` passed. Not on a device. Two small questions for Jason: the button's colour (accent as built, or grey) and whether it gets its own line when the row wraps.
- **Gate (2026-11-15):** merged onto `main` and `npm run check` passed all six steps. No device test yet.
- **Jason's look (2026-11-15, 5:20 PM):** `rn-13-cook-options-undo.png` and `rn-15-cook-finished-back.png`
  approved (Back to the cook on its own line, the colours as they are).
- **Device test (2026-11-15):** `followups` passes on the emulator at 115%: Done on the next step, the Undo row
  is first in Cook options and names the step, Undo puts Next up back and the row is gone; Done on Serve,
  Back to the cook on its own line on Cook finished, tapping it shows Live cook on Serve. Fidelity PNGs
  `docs/fidelity/rn-13-cook-options-undo.png`, `rn-15-cook-finished-back.png`. Open: Jason's look at both
  (on a first cook the footer holds Save and three lines, so less of the screen scrolls above it).
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: built 2026-11-15, unit-tested on a worktree branch; `npm run check` and device test not run.
  (0.3.0; Jason, 2026-11-14: "there needs to be somewhere to undo it in version 0.3.0. I don't want to wait
  till the next version")
- **Why:** on his cook of 2026-11-14 the brisket's done step came up at 3:30 PM and he hit Done by accident.
  0.2.0 has no way back; the brisket was at about 170F and stayed on.
- **Jason's answers (2026-11-15):** the undo is a row in Cook options that names the step ("Undo: Brisket off
  the smoker"), not on the Cook screen itself. It is offered for the most recent Done only, until the next
  step is marked done. He thought about tying it to the same food's steps and chose the simple rule: "let's
  go with your recommendation. We can always change it later." This is the approved SPEC line for the UI;
  write it into SPEC (Live cook, Cook options) with the task.
- **Goal:** a step marked Done on the Cook screen can be put back to not done, with its alarms and the
  steps after it as they were before the tap.
- **Not this:** editing any step on the full timeline (next version, BACKLOG.md).
- **First step:** how it looks and for how long it is offered (a mockup or a SPEC line) is Jason's to
  approve before any UI: nothing in `docs/mockups` shows it.
- **Files (expected):** SPEC.md section for Live cook, `engine/live.ts` or `engine/cookState.ts`, the Cook
  screen (T-021 on), tests.
- **Depends on:** T-021. Do it with the Cook screen tasks, before T-038 (release).
- **Acceptance:** per the approved design; after undo, the next alarm and Next up are what they were before
  Done was tapped.
- **Tests:** engine unit tests (done then undone equals never done); RNTL for the control.
- **Device testing (Jason):** mark a step Done in a test cook, take it back, judge Next up and the alarm
  against what showed before the tap.
- **Built (2026-11-15):**
  - `engine/undo.ts` (pure, `engine/undo.test.ts`): `rememberDone` keeps the cook's progress as it is just
    before a Done (plan, reminders, on / off heat times, notice); `undoDone` puts it back and takes the step
    out of `done`; `ringTimes` merges reminders and ring-agains for the alarm set. Done then undone equals
    never done, for a pull and for a Done that moved later steps and serve.
  - `src/lib/cook.ts`: `ActiveCook.undo` (the snapshot, set by every `doneStep`, so the next Done replaces
    it) and `ActiveCook.ringAgain`; `undoable`, `undoStep`. Both live in the saved cook JSON: no schema
    change, no migration. A cook saved before this loads with nothing to undo (`normalize`).
  - `src/screens/cook/CookOptions.tsx`: the row "Undo: Check the brisket" (the step's title as Next up
    words it), first in the list, with "Done at 11:33 AM. Puts the step and its alerts back." It closes the
    sheet and saves through `setCook` (one save, one alarm set). SPEC sections 3, 5 and 9 updated.
  - Rules built:
    - Done from an alert with the app closed is a Done like any other: it can be taken back the same way.
      When one alert holds two steps, only the last of them can be.
    - Serve: Done on Serve goes to Cook finished, where "Back to the cook" takes it back (follow-up below).
      If the app is left and reopened, Live cook shows again and Cook options offers "Undo: Serve".
    - A Done that re-timed later steps or moved serve: all of it goes back (the whole plan from before the
      tap is restored).
    - A change made between the tap and the undo (Running behind, Not yet, +15, Back up to temp) is taken
      back too; the row then reads "Done at 11:33 AM. Also takes back the changes made since." Quiet and
      Pit went out are left as they are.
    - A step that was already due when it was marked done had its alert and repeats stopped by the Done.
      Taken back, it rings again 10 min after the undo; its time on Cook does not move ("Overdue since").
  - Not done: the live-cook state table (`engine/cookState.ts`, TECH-DESIGN section 7) does not list undo as an action; nothing
    reads it for Cook options. No device test, no fidelity PNG.
- **Built (follow-up, 2026-11-15):**
  - `src/components/kit/icons.tsx`: `UndoArrow`, drawn like the other kit icons (24 dp grid, 2 dp stroke, no
    new dependency). The Undo row in Cook options uses it; Start over keeps `Restart`.
  - Cook finished: "Back to the cook", a text button in the row with "Discard this cook", under Save to
    history (which stays full width). Shown only while Serve is the most recent Done and its undo snapshot is
    kept (`serveUndoable` in `src/lib/cook.ts`), so also after End cook in that state. `CookFlow` takes the
    Done back with `undoStep`, saves through `setCook` (one save, one alarm set) and shows Live cook. If
    Serve was already due it rings again 10 min later, like any overdue step taken back. SPEC section for Cook
    finished updated.
  - Still open: no device test, no fidelity PNG. On the first cook the bottom row holds three items
    (Discard, Back to the cook, the support link) and wraps to two lines; to judge on the device.
- **Questions for Jason (answered above):**
  1. You mark a step Done by mistake, then shift the cook (say Running behind 15 min), then tap Undo.
     (a) Undo also takes the shift back and the row says so (built), or (b) once you change the plan, the
     Undo row goes away.
  2. The row's name is the step as Next up words it: "Undo: Check the brisket". (a) Keep that, or (b) a
     shorter name per kind of step, like your "Undo: Brisket off the smoker" (needs wording for each kind).
  3. An overdue step you take back: (a) it rings again 10 min later (built), or (b) it rings again right
     away.
  4. The Undo row has the same icon as Start over. (a) Fine for now, or (b) add an undo arrow icon.
  5. Serve marked Done by mistake lands on Cook finished with no Undo there. (a) Leave it (reopen the app
     to get back to the cook), or (b) add a way back from Cook finished.

### T-042 Mock the HA screens (HA-INTEGRATION 4.5)
- **Changed (Jason, 2026-11-16):** the connect mockup shows the address, a token field and a short how-to
  (create the token as the `pitplanner` user), not HA's login page.
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** waiting on Jason (the Home Assistant mockup questions; 0.4.0). Was: todo
- **Goal:** six screens in the canvas style, approved before any code.
- **Files:** `docs/mockups/source/Ha*.dc.html`, `docs/mockups/21-26-*.png`.
- **Depends on:** none.
- **Acceptance:** Jason approves.
- **Tests:** none.
- **Device testing (Jason):** none.

### T-043 GitHub Pages `client_id` page
- **Dropped (Jason, 2026-11-16):** 0.4.0 uses a pasted long-lived token (`docs/HA-INTEGRATION.md` 8.1), so
  no `client_id` page is needed. D-9 is dropped with it. Kept below as written in case the HA login is
  added later.
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** dropped (Jason; ROADMAP, Flags). Was: todo
- **Goal:** `https://mecheng70.github.io/pitplanner/` has `<link rel="redirect_uri" href="pitplanner://auth-callback">`
  in its first 10 kB.
- **Files:** `site/index.html`, Pages configuration.
- **Depends on:** D-9 (Jason enables Pages).
- **Acceptance:** a curl of the page finds the link in the first 10 kB.
- **Tests:** node:test on the file.
- **Device testing (Jason):** none.

### T-044 HA auth logic (pure)
- **Changed (Jason, 2026-11-16; `docs/HA-INTEGRATION.md` 8.1):** a pasted long-lived token for the dedicated
  non-admin `pitplanner` user, not the HA login. This task is now: (0) before any token code, with a token
  created by the `pitplanner` user run every call the app needs (WebSocket auth, `get_states`, the entity
  and device registry lists, a subscribe, REST `/api/`) and record pass or fail in `docs/ha-entities.md`;
  (1) one auth interface in `src/lib/ha/` so OAuth can be added later; (2) normalize the address; (3) check
  the token with one call; (4) a 401 means signed out; (5) no token reaches a logger. The authorize URL,
  nonce, code exchange, refresh and revoke below are not built.
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Step 0 done, Wed 2026-11-18:** all six calls of HA-INTEGRATION 8.1 pass with a token of the non-admin
  `pitplanner` user (both registry lists included); results in `docs/ha-entities.md`, "Token call checks".
  Not tested: deleting the token at Home Assistant on Disconnect. The logic itself is built on parked branch
  `a4d0fb0875a099229` (111 tests, seven choices for Jason: the first, "scheme when none typed", decided
  2026-11-18 as built, see T-045; six open), not merged.
- **Status:** waiting on Jason (the six choices; step 0 passed 2026-11-18; 0.4.0). Was: todo
- **Goal:** address normalize, authorize URL with a state nonce, callback check, token exchange, refresh on 401,
  revoke, all with an injected `fetch`.
- **Files:** `src/lib/ha/auth.ts`, tests.
- **Depends on:** none.
- **Acceptance:** a mismatched nonce is rejected; refresh failure means signed out; no token reaches a logger.
- **Tests:** Jest.
- **Device testing (Jason):** none.

### T-045 HA sign-in on the phone
- **Changed (Jason, 2026-11-16; `docs/HA-INTEGRATION.md` 8.1):** no HA login page. This task is now: the
  address and token fields on the connect screen (the field marked sensitive), the token in
  `expo-secure-store`, excluded from backups (test), Disconnect deletes it (and at HA if the call check shows
  the app can). The LAN cleartext rule and the non-admin registry-read record stay. Depends on T-042 and
  T-044 only. The help text presents the dedicated user as an audit trail and a one-step cutoff, never as
  restricted access (HA-INTEGRATION 4.1).
- **Jason, Wed 2026-11-18 (after step 0, where his private file held a bare host name and the check script
  stopped on it): "didn't know that you needed the entire http or https, we need to make sure that it checks
  for that. before the connect button is clicked."** So the connect screen checks the address as it is
  typed, before Connect can be tapped. What is already built for this on branch `a4d0fb0875a099229`
  (`src/lib/ha/address.ts`, T-044): with no scheme typed the app adds one itself (https for a remote host,
  http on port 8123 for a host on the home network), and anything it cannot use comes back with a reason
  (spaces, another scheme, http to a host that is not on the home network, and so on). Only the test script
  needed the full form, not the app. To build in this task: run that check on every change of the field;
  Connect stays greyed out until the address is usable; the screen shows what it will connect to or what
  is wrong. The choice put to him: (a) add the scheme for the user and show the full address under the
  field (what the built logic does), or (b) refuse an address without http or https.
- **Decided (Jason, Wed 2026-11-18, about 2:40 PM): (a), as built.** This also settles the first of T-044's
  seven choices ("scheme when none typed"); six stay open.
  - **The line under the field, his wording:** "Will connect to https://ha.example.com", with the real
    address in place of the example. Shown before Connect is tapped; Connect is greyed out until the
    address is usable.
  - **What is typed and what the app uses** (the built rule in `src/lib/ha/address.ts`):

    | Typed | The app uses |
    |---|---|
    | `ha.example.com` (a name that is not on the home network) | `https://ha.example.com` |
    | `192.168.1.20` (a home network address) | `http://192.168.1.20:8123` |
    | `homeassistant.local` (a home network name) | `http://homeassistant.local:8123` |
    | anything starting with `http://` or `https://` | exactly what was typed, no port added |

    The name stays a name: `homeassistant.local` is never turned into an IP address (the main session's
    first version of this table had that wrong; Jason corrected it).
  - **Owed before the screen offers a `.local` address: test one on Jason's phone** (does the phone find
    `homeassistant.local` from inside the app, on his home network). Not tested anywhere yet.
  - **When the first connect fails and the app added the scheme:** the error tells the user to type the full
    address with `http://` or `https://`. **Wording owed to Jason, shown on the mockup first** (the
    2026-11-17 mockups have "nothing answers at the address" as `ha-22-connect--unreachable.png`; this is
    a second case of it). Needs the screen to know the scheme was added by the app, not typed.
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** sign in to `https://ha.example.com` as the `pitplanner` HA user; refresh token in `expo-secure-store`.
- Requirement added by Jason, 2026-11-16: the HA token store is excluded from backups.
- **Files:** `src/screens/gear/HaConnect.tsx`, `src/lib/ha/session.ts`, `src/platform/links.ts`,
  `plugins/withNetworkSecurity.js` (LAN cleartext only when chosen), tests.
- **Depends on:** T-042, T-043, T-044.
- **Acceptance:** sign-in completes and survives a restart; Disconnect revokes and deletes; the non-admin
  registry-read result is recorded in `docs/ha-entities.md`.
- **Tests:** RNTL screen states; Semgrep secrets clean.
- **Real phone:** yes: HA sign-in on the phone on the home network.
- **Device testing (Jason):** type the HA password into HA's own page; later disable the HA user and see
  "Signed out".

### T-046 HA WebSocket client
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** auth, `get_states`, `subscribe_entities`, registry lists, reconnect with backoff, REST fallback every
  15 s, stale after 2 min.
- **Files:** `src/lib/ha/ws.ts`, `src/lib/ha/rest.ts`, tests.
- **Depends on:** T-044.
- **Acceptance:** reconnects after a drop; refreshes the token before reconnecting.
- **Tests:** Jest with fake timers and a scripted socket.
- **Device testing (Jason):** none.

### T-047 Discovery and add a sensor
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** "Here's what we found" and the searchable add-sensor list (HA-INTEGRATION 4.3); save `haConfig`
  through a new migration.
- **Files:** `src/lib/ha/discovery.ts`, `src/screens/gear/HaFound.tsx`, `HaAddSensor.tsx`,
  `src/db/migrations/0002_ha.ts`, tests.
- **Depends on:** T-045, T-046.
- **Acceptance:** on Jason's HA: the PB850SPW2, its probes and the Chef iQ probes listed with live values or
  "asleep".
- **Tests:** discovery with fixtures from `docs/ha-entities.md`; migration test (1 -> 2 with data).
- **Real phone:** yes: Bluetooth probes through HA, awake and asleep.
- **Device testing (Jason):** run discovery at home with probes awake and asleep.

### T-048 Gear > Home Assistant connected
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** address, user, status, probes, Rescan (marks missing entities), Disconnect.
- **Files:** `src/screens/gear/HaConnected.tsx`, tests.
- **Depends on:** T-047.
- **Acceptance:** a renamed entity shows "missing" after Rescan.
- **Tests:** RNTL.
- **Device testing (Jason):** rename a probe entity in HA, then Rescan.

### T-049 Probe per food at Start cook
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** a Probe dropdown per food, last choice remembered, no two foods on one probe.
- **Files:** `src/screens/plan/StartCheckSheet.tsx`, `src/lib/cook.ts` (probe map; `normalize` handles older
  cooks), tests.
- **Depends on:** T-047.
- **Acceptance:** two foods cannot pick the same probe; "None" allowed with a warning.
- **Tests:** RNTL; normalize test.
- **Real phone:** yes: two real probes.
- **Device testing (Jason):** start a cook with two probes.

### T-050 `engine/probe.ts` and live temps on Live cook
- **Version (Jason, 2026-11-16):** 0.4.0, Home Assistant phase 1 (T-042 to T-050). Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** pure `nextTempEvent` and `isStale`; Live cook shows probe and pit temps with "updated N s ago",
  grey when stale, never interpolated.
- **Files:** `engine/probe.ts`, `engine/probe.test.ts` (new), `src/screens/cook/CookScreen.tsx`,
  `src/lib/ha/live.ts`.
- **Depends on:** T-046, T-049, T-020.
- **Acceptance:** F/C per settings.
- **Tests:** engine tests with fake readings; RNTL stale rendering.
- **Real phone:** yes: a real probe in hot water.
- **Device testing (Jason):** probe in hot water; unplug it; grey after 2 min.

### T-051 Publish `sensor.pit_planner_cook` (HA Phase 2)
- **Version (Jason, 2026-11-16):** 0.5.0 or later. Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** HA-INTEGRATION 3.1: publish on Start cook, each change, End cook, app open, and every 10 min while
  open.
- **Files:** `src/lib/ha/publish.ts`, attributes builder in `engine/probe.ts`, tests.
- **Depends on:** T-050.
- **Acceptance:** no tokens or personal data in the attributes.
- **Tests:** builder unit tests; publish schedule with fake timers.
- **Real phone:** yes: a real cook publishing to HA.
- **Device testing (Jason):** watch the sensor in HA during a short cook.

### T-052 HA blueprint
- **Version (Jason, 2026-11-16):** 0.5.0 or later. Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** `blueprints/pit_planner_cook_watcher.yaml` (HA-INTEGRATION 3.2) and `docs/HA-BLUEPRINT.md`.
  Claude writes files only and never changes HA through MCP.
- **Files:** as named.
- **Depends on:** T-051.
- **Acceptance:** Jason imports it; the hot-water test notifies at the wrap target.
- **Tests:** a node:test that parses the YAML and checks inputs and triggers.
- **Real phone:** yes: the blueprint with a real probe.
- **Device testing (Jason):** import and hot-water test.

### T-053 Probe suggestions and pit-drop prompt (HA Phase 3)
- **Version (Jason, 2026-11-16):** 0.5.0 or later. Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** Next up offers "Brisket hit 166F" with Done (never auto-done); a pit drop offers "Pit went out?".
- **Files:** `engine/probe.ts` (`suggestion`), `src/screens/cook/CookScreen.tsx`, tests.
- **Depends on:** T-050.
- **Acceptance:** suggestions only for the mapped probe and the current check step.
- **Tests:** engine and RNTL.
- **Real phone:** yes: hot-water test with a real probe.
- **Device testing (Jason):** hot-water test.

### T-054 Probe times feed rate learning
- **Version (Jason, 2026-11-16):** 0.5.0 or later. Not started before 0.3.0 ships.
- **Status:** todo
- **Goal:** use the time the probe reached the pull target instead of the button tap when available.
- **Files:** `src/lib/finish.ts`, tests.
- **Depends on:** T-053.
- **Acceptance:** Cook finished says which time was used.
- **Tests:** new finish cases.
- **Real phone:** yes: a real cook with a probe.
- **Device testing (Jason):** a real cook with a probe.

### T-055 Confirmed set-temp button (HA Phase 4, optional)
- **Jason, 2026-11-16 (`docs/HA-INTEGRATION.md` 8.4):** this is the most grill control the app will ever
  have. Never automatic; no direct control over Bluetooth or the cloud; Pit Boss direct is not planned (8.3).
- **Version (Jason, 2026-11-16):** 0.5.0 or later. Not started before 0.3.0 ships.
- **Status:** todo (Jason opts in)
- **Goal:** "Set smoker to 400F" on the wings step, confirm required, only while the grill is running; never
  ignition, power or automatic.
- **Files:** `src/lib/ha/control.ts`, `src/screens/cook/CookScreen.tsx`, tests.
- **Depends on:** T-053.
- **Acceptance:** refuses when the grill is off.
- **Tests:** guard unit tests; RNTL confirm.
- **Real phone:** yes: the real grill running.
- **Device testing (Jason):** with the grill running.

---

## Phase 13: iOS readiness (interfaces only)

### T-056 Keep native access behind the interfaces
- **Status:** todo
- **Goal:** iOS could be added by writing implementations only (a Swift `pit-alarms`; secrets and storage
  already cross-platform through Expo).
- **Files:** `eslint.config.js` (restricted imports for `expo-*` and `modules/*` outside `src/platform` and
  `src/db`), TECH-DESIGN section 4 table, `modules/pit-alarms/expo-module.config.json` (platforms).
- **Depends on:** T-015, T-030, T-045.
- **Acceptance:** lint enforces the rule; the iOS column lists a mapping for every service. No Xcode work.
- **Tests:** the lint rule.
- **Device testing (Jason):** none.

---

## Maintenance

### T-057 Clear the build-tool Snyk findings (SE-001)
- **Status:** todo, deadline 2027-02-01. Held until after 0.3.0 ships (Jason, 2026-11-17).
- **Goal:** `snyk test --all-projects` with all Gradle configurations passes, so the scope limit can go.
- **Files:** `app.config.ts` / `expo-build-properties` (AGP and Gradle within what Expo SDK 58 supports),
  `tools/check.sh`, `docs/design/SECURITY-EXCEPTIONS.md`.
- **Depends on:** T-003 (the first prebuild shows which findings remain with SDK 58's AGP).
- **Acceptance:** full scan clean and the `--configuration-matching` flag removed, or SE-001 updated with the
  remaining findings, their cause and a new date Jason approves.
- **Tests:** existing suites; the release build installs.
- **Device testing (Jason):** none.

---

## Superseded Capacitor-era tasks (planned and replaced on 2026-11-12)

| Old | Topic | Now |
|---|---|---|
| T-002, T-005 | Release script, cut beta | T-007, T-033, T-038 |
| T-003 | Install guide | T-033 |
| T-004 | Update check | T-032 |
| T-006, T-007 | Native tests | T-014 |
| T-008, T-020 | Platform services | T-015, T-029, T-030, T-045 |
| T-009 | Quiet silences nags | T-013, T-014 |
| T-010 | Saturday cook with a reboot | T-037 |
| T-011 | Live-cook states | T-020 |
| T-012, T-013 | Permission banner, Cook UI tests | T-021, T-022 |
| T-014 | Lane chart full screen | T-040 |
| T-015, T-016 | Setup tests, battery help | T-024, T-025 |
| T-017, T-018, T-019 | History edit, export, oven drawer | T-028, T-036, T-041 |
| T-021, T-022 | Import conflict fix, two-phone share | T-030, T-031 |
| T-023..T-037 | Home Assistant | T-042..T-055 |
| T-038 | iOS readiness | T-056 |
| T-039 | AGP / SE-001 | T-057 |
| T-040 | TypeScript 6/7 split | T-002 (D-2) |

### T-069 Live cook: say when a change makes a smoker conflict
- **Jason's answers to `docs/proposals/2026-11-16-open-decisions.md` (2026-11-16); approved to build:** options
  A1 + B1 of the page, one banner, an OK button, silent for 0.3.0 (also for a conflict made by a Done or +15
  min tapped on the lock screen), and only warnings the plan did not have at Start cook. Two wording changes
  he added:
  - The engine's conflict sentence changes on Plan and on Live cook, so it has no verb to agree: "Smoker
    conflict: brisket at 225F and chicken wings at 400F at the same time."
  - The lane chart's note is reworded when the overlap is a conflict, instead of "share the smoker at 225F"
    (`src/lib/cookView.ts`). His words (2026-11-16): "3:15 to 3:40 PM: smoker conflict, brisket at 225F and
    wings at 400F." The existing note stays when the overlap is not a conflict.
  - Hold case: "Brisket holds 5 hr, past its 4 hr limit. Keep it above 140F." (B1: durations written as Live
    cook writes them).
- **Added by Jason, 2026-11-16 (parity D9):** the banner also shows a hold that has grown past the food's
  hold limit during the cook.
- **Jason's review of the built banner (2026-11-16):**
  1. The banner with a conflict: approved as built.
  2. Hold warnings have no verb, like the conflict line, and Plan uses the same words (the engine's
     `HOLD_TOO_LONG` message changes). One food: "Long hold: brisket 6 hr 10 min, limit 4 hr. Keep it above
     140F." Several foods on one line: "Long hold: chicken wings 35 min (limit 30), breasts 25 min (limit
     20)." The banner is then the conflict, then the holds. This replaces "Brisket holds 5 hr, past its 4 hr
     limit." above. A food's hold note goes inside that food's own brackets, after the limit, not after the
     line (Jason, 2026-11-16): "Long hold: brisket 5 hr 10 min (limit 4 hr, keep above 140F), chicken wings
     35 min (limit 30)." Food names stay as built ("chicken breasts"). One food reads as above.
  3. The lane chart note keeps the conflict's own stretch.
  4. A warning hidden with OK stays hidden even if the hold keeps growing.
  5. Two OK buttons when the alert notice and this banner both show: fine.
  6. +15 min on the lock screen moving serve without re-timing the other foods is a separate must-fix,
     looked at by another task first. The tests here that go through that path say so in a comment; their
     expected strings may change.
- **Device check, 2026-11-16:** device test `live-warnings` passes at 115% (the banner with the conflict
  alone, with the conflict and two long holds, OK hides it, the lane chart note); Jason accepted the
  pictures (`docs/fidelity/rn-12-live-*.png`) and asked for three fixes, T-081.
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: merged onto `main` 2026-11-16 with the hold note inside the food's entry (`holdNoteInline` in
  `data/foods.json`); gated; not seen on a device. `tools/device/run.sh` (`plan-sheets`) and `docs/parity.md`
  D8, D9, T16 updated at the merge.
- **Built:**
  - Engine: the conflict sentence is "Smoker conflict: <food> at <temp>F and <food> at <temp>F at the same
    time." (`engine/plan.ts`). A food reads as its label when it has one ("2 lb chicken wings 1"), else its name
    with a lower-case first letter; "St. Louis ribs" keeps its capitals (`inSentence`, `engine/labels.ts`).
    `smokerConflicts(plan)` (`engine/live.ts`) gives the stretches where the foods on the smoker are more than
    25F apart, with each food's temp. `HOLD_TOO_LONG` reads "Long hold: brisket 5 hr, limit 4 hr. Keep it
    above 140F." (`longHold`, `engine/labels.ts`; durations by `durationText`, `engine/units.ts`, which
    `fmtDuration` now calls). Plan keeps one warning per food; a food that holds poorly keeps "Move it to the
    griddle or start it later." as its own sentence there.
  - `liveWarnings` (`src/lib/cookView.ts`): the banner's text and the warnings it speaks for. A warning is
    new when `cook.original.warnings` has none with the same code and foods (wording is not compared).
    Conflicts first in the engine's words (one sentence per pair of foods), then every long hold in one
    sentence by the same `longHold`, each hold note inside its food's entry when several foods hold long (no "Move it to the griddle or start it later."), joined with a space,
    in the user's units.
  - Live cook: one amber banner under the notice banner with `OK`. OK adds the shown warnings to
    `cook.warningsSeen` (new field on the running cook); they stay hidden, a different warning shows. The
    banner goes away by itself when a later change or Undo removes the warning and when the conflict's
    stretch is in the past. Nothing rings and nothing is re-timed.
  - Lane chart note: when the next shared stretch has a conflict the note reads "4:05 to 4:10 PM: smoker
    conflict, brisket at 225F and wings at 400F." and the band marks the conflict; otherwise as before.
  - No migration: the running cook is one JSON column (`active_cook.data`) and `normalize` fills
    `warningsSeen` for a cook saved before this. Such a cook shows nothing for warnings it started with.
- **Decisions taken where the page left a choice (for Jason to confirm):**
  1. The lane note's times and band are the conflict's own stretch (4:05 to 4:10 PM), not the whole shared
     stretch (3:15 to 4:10 PM), since the two temps are only true inside it.
  2. A hold banner hidden with OK stays hidden if that hold grows further (the page: "stays hidden for that
     warning").
  3. A hold banner has no end of its own: it shows until OK, until a change brings the hold back under the
     limit, or until the cook ends.
  4. Long hold, rules Jason's two examples did not spell out: (a) food names are the conflict sentence's
     (label, else the name with a lower-case first letter), so "chicken breasts", not "breasts": the app has
     no short-name data, only `shortName` in `cookView.ts`, which would also turn "chicken wings" into
     "wings"; (b) in the several-foods line the limit drops its unit only when the hold before it is written
     in that one unit ("35 min (limit 30)", "5 hr (limit 4)"), else it keeps it ("1 hr 5 min (limit 30
     min)", "6 hr 10 min (limit 4 hr)"); (c) replaced by Jason (2026-11-16): in the several-foods line a
     food's hold note goes inside its own brackets after the limit, comma separated, in its inline form
     (`holdNoteInline` next to `holdNote` in `data/foods.json`): "brisket 5 hr 10 min (limit 4 hr, keep above
     140F), chicken wings 35 min (limit 30)"; a food with no note reads "(limit 30)", and so does an item of
     a cook saved before the field existed; (d) the several-foods line is only on the
     banner, Plan's Conflicts sheet stays one row per food.
  5. A cook running across the update keeps its stored conflict sentence until its next change re-derives it.
- **Why:** parity review D8 (`docs/parity.md`), SPEC failure mode 8. A conflict made by Running behind, Not yet,
  a Done or Back up to temp is worked out by the engine and shown nowhere during a cook. 0.2.0 was the same.
- **Goal:** a banner on Live cook when the running cook's plan has a `PIT_CONFLICT` (and which other warnings,
  to be decided), with a way to the fixes.
- **Files:** `engine/plan.ts`, `engine/labels.ts`, `engine/live.ts`, `src/lib/cookView.ts`, `src/lib/cook.ts`,
  `src/screens/cook/CookScreen.tsx`, `src/db/fixtures/legacy020.ts`; tests `engine/live.test.ts` (new),
  `engine/cookview.test.ts`, `src/lib/cook.test.ts`, `src/screens/cook/CookScreen.test.tsx`,
  `src/screens/plan/IssuesSheet.test.tsx`, `src/screens/plan/SharedPlanSheet.test.tsx`,
  `src/db/legacyImport.test.ts`.
- **Acceptance:** per the approved wording. Nothing re-times without the user's tap.
- **Tests:** engine: a live change that makes a new conflict (parity T16: Running behind, a late wrap, Not
  yet, a late pull), a hold that grows past its limit, the sentence with names, labels and St. Louis ribs,
  `smokerConflicts`; `liveWarnings` and the lane note; RNTL for the banner (shows, OK hides and saves, both
  kinds in one banner, goes away when the conflict is past, a warning from Start cook, a cook saved before
  the field, Celsius); +15 min from the lock screen makes the conflict and no alarm for it.
- **Device testing (Jason):** at 115%, on Live cook: (1) the amber banner with a conflict, against the notice
  banner ("... from the alert." with OK) and the pit-out banner: same shape, the text wraps, OK is not cut
  off; (2) the banner with three sentences (a conflict and two holds), which is the longest it gets in the
  tests; (3) the lane chart note "... smoker conflict, brisket at 225F and wings at 400F." and its band,
  which can be 5 min wide; (4) Plan's Conflicts sheet with the new sentence (the `clash` seed).

### T-070 Open shared plan: the receiver picks their cookers
- **Version (Jason, 2026-11-16):** 0.5.0. Not started before 0.3.0 ships.
- **Dropped from 0.3.0 (Jason, 2026-11-16, his answer to the proposals page):** moved to After 0.3.0. Parity D1
  is closed as "handled by Food details after import": the receiver changes a food's cooker in Food details
  once the plan is on Plan.
- **Status:** todo (Jason, 2026-11-15: "add a choice"; new UI, the design needs his OK first)
- **Why:** parity review D1, SPEC section 3 "the receiver picks date and their own cookers". As built (and in
  0.2.0) foods are put on the receiver's cookers automatically and the sheet says where.
- **Goal:** the receiver can change which of their cookers a shared food goes on before Use this plan.
- **Files:** `src/screens/plan/SharedPlanSheet.tsx`, `src/lib/sharedPlan.ts`, tests.
- **Tests:** RNTL for the choice; `engine/share.test.ts` for the mapping it produces.
- **Device testing (Jason):** the sheet against mockup 11 at 115%.

### T-071 Fish: salmon, sea bass, catfish
- **Version (Jason, 2026-11-16):** 0.5.0. Not started before 0.3.0 ships.
- **Jason's answers (2026-11-16); after 0.3.0:**
  1. Salmon (fillet portions and a whole side), catfish fillets, Chilean sea bass fillets. No whole fish yet.
  2. Salmon: smoker and griddle. Catfish: smoker and griddle. Sea bass: griddle, smoker optional.
  3. Timed by thickness, not weight. This needs a thickness input: propose the UI to him before building it.
  4. Done temp 145F, cited to the USDA FSIS safe minimum internal temperature chart. Cooking times have no
     primary source: treat them like turkey, starting estimates from the recipe sources he will keep,
     labelled as estimates, corrected by learning. Note in the data that 160F for 30 minutes applies to
     smoked fish meant for storage, not fish served right away, and do not present smoked fish as a keeper.
  5. Hot smoking only. No cold smoking.
  6. Fish is the last group in Add food, after Turkey.
- **Status:** todo (Jason, 2026-11-15: "add a fish task for adding common types of fish like Salmon, Sea Bass,
  Catfish"). Whether it is in 0.3.0 or after is his to say.
- **Goal:** a "Fish" group in Add food with salmon, sea bass and catfish (and which others, his list), each
  with its cooker (smoker, griddle or both), method, timing and done temperature in `data/foods.json`.
- **Sources first, as for T-059:** every cooking number (done temperature, smoker temp range or floor, time
  per pound or per inch of thickness, rest) needs a source he names or reads himself; nothing goes into
  `foods.json` without one, and `engine/rules.test.ts` fails a food-safety number with no `sources` entry.
- **Questions for Jason before building:** which fish and cuts (fillet, side, whole); smoked, griddled or
  both; timed by weight, by thickness or as a fixed time; hot smoke only (cold smoking is a different
  food-safety matter); the group's place in Add food (SPEC lists Beef, Pork, Chicken, Turkey).
- **Files:** `data/foods.json`, `engine/rules.test.ts`, `engine/plan.test.ts`, `FoodPick.test.tsx`, SPEC
  sections 3 and 4. Prefer data over code (CLAUDE.md); a new timing kind only if thickness needs one.
- **Tests:** engine tests per fish (times, done temp, sources); the Add food group.
- **Device testing (Jason):** Food details for each fish at 115%, as the `turkey` device test does.

### T-072 Alarms come back before the first unlock after a reboot
- **Status:** **done** 2026-11-16, as test only (below). Built: `tools/device/locked-reboot.sh <release apk>` on the emulator `pitplanner-lock` (`avd.sh` `AVD_LOCK=1`, `LOCK_PIN` in `lib.sh`); it passes on 0.3.0-alpha.5, including a step due while still locked (11:35:00 rang, its repeat set). Required before every release: `docs/RELEASING.md` section 5b, which also states the one data-clearing limit (Pit Planner's data, on `pitplanner-lock` only). The dev-build limitation is in RELEASING, the device README and `docs/alarm-testing.md`. Left for real phones: T-038 (Jason's phone) and T-037 (the tester's Samsung). Earlier status: in work. Jason, 2026-11-16, after the reproduction below: **test only, no start-up guard** ("the
  release build passed twice; the guard adds risky code to fix a dev-only crash"). To do: the locked-reboot
  device test on the PIN emulator with a release build, with the missing case (a step that comes due while
  the phone is still locked rings before unlock); a required step in `docs/RELEASING.md` before every
  release (on request otherwise); the dev-build limitation documented.
- **Why:** parity P1, SPEC failure mode 6. On the OnePlus, 2026-11-16, the dev build crashed in
  `MainApplication.onCreate` when Android started it for LOCKED_BOOT_COMPLETED: React Native's dev support
  read SharedPreferences in credential-encrypted storage, which is locked until the first unlock. The
  alarm restore (pit-alarms `RestoreReceiver`, Direct Boot aware, device-protected storage) never ran; the
  alarms came back about 90 seconds after unlock. An alarm that comes due while the phone is still locked
  starts the app the same way.
- **Goal as first set (Jason, before the reproduction; replaced by the Status line above):** nothing in app
  startup touches credential-encrypted storage before unlock. When the user
  is locked, skip React Native and Expo setup entirely and run only the pit-alarms restore from
  device-protected storage.
- **Reproduction, 2026-11-16 (`docs/alarm-testing.md`, "Locked restart on an emulator with a PIN"):** it does
  NOT reproduce on a release build: 0.3.0-alpha.4 with a running cook had all 10 alarms back while the
  emulator was still locked, twice, with no crash. The dev build fails there exactly as on the phone. The
  crash is in dev-only code (React Native dev support through `expo-dev-launcher`). The fix proposal and
  the device test wait for Jason's answer on what he wants given this.
- **Order (Jason):** reproduce on a release build on an emulator with a PIN first; a repeatable device test
  that fails before the fix; propose the fix to him before building it.
- **Acceptance:** after a reboot with the phone locked, the cook's alarms are registered before the first
  unlock and a step that comes due rings on the lock screen, on the dev build and on a release build.
- **Tests:** the device test; JUnit or Robolectric for whatever decides "locked, skip setup".
- **Real phone:** the check again on the OnePlus after the fix; once on the tester's Samsung at T-037 (P4).
- **Jason (2026-11-17):** he will ask the Samsung tester (a draft request is on the questions page). If the
  tester declines: skip it for 0.3.0 and say so in the release notes (option B). Status unchanged: done as
  test only; the Samsung check remains.

### T-073 Open shared plan: say when the serve date was moved
- **Merged and changed, 2026-11-16 (main session):** fast-forwarded onto `main`. Jason then asked for one
  change: in the under-an-hour case Pick a date opens on the shared date (today), not the moved one, as long
  as the moved date is still the one set (`SharedPlanSheet.tsx` `pick`); a passed time and a date the user
  picked before open as they did. Two RNTL tests. To do with the merge (Jason): one emulator check with the
  real Android date dialog (a plan under an hour out, the note, Pick a date opens on today, pick today, the
  note goes and the plan keeps today) and a picture of the sheet with the note for mockup 11.
- **Status:** done 2026-11-16. Merged and gated with the picker change below; the emulator check with the
  real Android date dialog passes at 115% as device test `shared-soon` (the note, Pick a date opens on
  today, OK keeps today, the note goes, Plan keeps today). Picture for mockup 11:
  `docs/fidelity/rn-11-open-shared-plan-note.png` (Jason's look is open).
- **Why:** 0.2.0's `suggestServe` moves the date silently: a shared serve time that is less than an hour out
  becomes the next same weekday at the same local time, and the only sign is the date on the first "Serve on"
  chip. Found 2026-11-16 when a test plan landed a week out. The note was not in SPEC. The rule itself stays
  exactly as it is.
- **Jason's wording (2026-11-16):** one line under "Serve on", shown only when the date was moved.
  - Shared time already passed: "That time has passed. Set for Mon, Nov 23."
  - Shared time still ahead but under an hour away: "That's less than an hour away. Set for Mon, Nov 23.
    Pick a date to keep today."
  - Nothing when the date is kept. "Mon, Nov 23" stands for the moved date, as the first chip shows it
    (`fmtDay`). Also: "Make sure Pick a date allows choosing today in that case."
- **Built:** `serveMove(sharedServe, now)` in `src/lib/sharedPlan.ts`, next to `suggestServe`: `'kept'`,
  `'passed'` or `'soon'`, pure, time passed in. `src/screens/plan/SharedPlanSheet.tsx` reads the clock once
  for both the date offered and the reason, and shows the line through the `note` of the "Serve on" `Field`
  (the same piece the smoker temp note uses; no new component or styling), with the date in a `Num`. SPEC
  section 3, "Open shared plan", has the sentence.
- **Boundaries (to agree with `suggestServe`, which keeps `sharedServe >= now + 1 hour`):** exactly one hour
  out is kept, no note. Exactly now is "less than an hour away", not "passed" (passed is `sharedServe < now`).
- **When the note shows:** only while the moved date is the one set. After the receiver picks their own date
  it goes (it no longer describes what is set); tapping the offered date chip brings it back.
- **Pick a date and today:** already worked, nothing changed. `src/platform/dateTime.ts` opens Android's
  date dialog then its time dialog with no minimum date, and the sheet keeps what the picker returns as it
  is: no clamp and no second run of `suggestServe`. A test proves a time today, 20 min ahead, is what `onUse`
  receives. Two things seen and left alone (not asked for): the picker opens on the offered (moved) date, so
  keeping today means going back a week in the date dialog; and nothing stops a picked time in the past.
- **Tests:** `engine/share.test.ts` (`serveMove`, edges checked against `suggestServe`);
  `src/screens/plan/SharedPlanSheet.test.tsx`, "Serve on" (passed, under an hour, kept, both edges, the note
  going and coming back with the selection, Pick a date today).
- **Device testing (Jason):** the sheet at 115% with a plan that is under an hour away and one that has passed.


### T-074 Alert and label wording: the Serve alert, the stepper, the shift buttons
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** Merged and gated; not seen on a device: T-094 (0.3.1).
- **Status:** merged onto `main` 2026-11-16 and gated; not seen on a device.
  Approved by Jason, 2026-11-16 (his answers to `docs/proposals/2026-11-16-open-decisions.md`, items 3 and 4,
  "as one small task").
- **Serve alert:** today its title and text are both "Serve" ("Serve Serve."; its last repeat reads "Cook
  needs you" / "Serve: Serve."). New: title "Time to serve", text the menu with plain names, each once
  (for example "Brisket, chicken wings and chicken breasts."). The `serve` event's label on Live cook stays.
- **Stepper labels (accessibility):** "More weight" / "Less weight" for foods by weight; for foods by count
  the unit, "More breasts" / "Less breasts" (today "More quantity" / "Less quantity" for tri-tip, pork butt,
  wings, turkey and chicken breasts; `src/screens/plan/FoodEdit.tsx`). The `turkey` device test names the old
  labels (`tools/device/run.sh`) and needs the new ones.
- **Cook options:** "More shift" / "Less shift" become "Later" / "Earlier".
- **Tests:** engine test for the Serve alarm's title and text (one food, several, two of the same food);
  RNTL for the three label pairs; the device test's labels.
- **Device testing (Jason):** the Serve alert on the lock screen at 115%.
- **Built:** `engine/alarms.ts` (`serveMenu`; the serve kind's title is "Time to serve"; a serve step's alert
  text is the menu), `engine/labels.ts` (`inSentence` exported, the same lower-casing as the labels);
  `src/screens/plan/FoodEdit.tsx` (the quantity stepper's label: the food's own label, else "Weight", else
  its unit capitalised); `src/components/kit/controls.tsx` (`Stepper` takes optional `decLabel` / `incLabel`
  for buttons with their own names); `src/screens/cook/CookOptions.tsx` (Earlier / Later);
  `tools/device/run.sh` (the `turkey` test checks "More weight" / "Less weight").
- **Strings (from the tests):** one food "Brisket."; two "Brisket and chicken wings."; three "Brisket, chicken
  wings and chicken breasts."; two briskets and wings "Brisket and chicken wings."; two briskets alone
  "Brisket."; "Brisket and St. Louis ribs.", "St. Louis ribs and whole turkey.". The repeats are built in
  Kotlin from these two strings (unchanged; read from `Notifications.kt` and `Receivers.kt`, not tested
  here): "Still waiting: Time to serve" / "10 min past the step. Brisket.", last "Cook needs you" / "Time to
  serve: Brisket.". Quantity buttons: brisket "More / Less trimmed
  weight", ribs "More / Less racks", tri-tip, pork butt, chicken wings, whole turkey "More / Less weight",
  chicken breasts "More / Less breasts". Cook options: "Earlier" (minus), "Later" (plus).
- **Choices made in the build (not decided by Jason):** names in menu order, each food once by its food name
  (not the "11.5 lb brisket" labels), the first word capitalised, no comma before "and", a full stop at the
  end. A plan with no foods keeps the step text "Serve.". The Quiet time summary ("Quiet time is over")
  still lists the step as "Serve." since it lists steps. When another step rings in the same minute as Serve,
  the alert is built as any shared alert is (titles joined with " + ", one text line per step; not tested). The
  stepper groups keep their names ("Weight", "Breasts", "Shift"); only the buttons change.
- **Tests added:** `engine/alarms.test.ts` (six Serve alert tests; the existing title assertion now "Time to
  serve"); `src/screens/plan/FoodEdit.test.tsx` (every food's quantity buttons, and a guard that the list
  covers every food in `data/foods.json`); `src/components/kit/controls.test.tsx` (own button names);
  `src/screens/cook/CookOptions.test.tsx` (Earlier / Later, the old names renamed in ten lines).
- **Jason's review of the built task (2026-11-16), answers 7 to 9:** the Serve alert, the stepper button
  names and Earlier / Later are approved as built. The Quiet time summary keeps "Serve." (it is a step
  list, like the timeline).

### T-075 Tri-tip with no griddle: smoke, then sear on the smoker
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** Seen on the emulator at 115%; his look at the pictures is T-097 (0.3.1).
- **Status:** merged onto `main` 2026-11-16 and gated; waits on the device checks. Small, in 0.3.0.
- **Jason's decisions on the built task (2026-11-16):** the warning, final: Tri-tip's sear needs a griddle.
  Add one in Gear, or pick "Smoke, then sear on the smoker" in Food details. Method order (griddle sear,
  smoker sear, brisket-style), rest 10 min, the step wording, the reused smoke time and the joined import
  line: accepted. The card's pull range stays 130-145F (145F is USDA FSIS's minimum for whole cuts of beef,
  3 min rest, cited in `foods.json`); 130-135F stays in the sear step. The climb is drawn on the tri-tip's
  lane in the hold style (`offHeat` on the step), not as a ramp. The method is offered only when the
  smoker's max reaches its sear temp (450F at the lowest); otherwise the chip is greyed with "Needs 450F"
  (his wording "Needs {sear}F", shown where "Add in Gear" shows; "Needs 232C" in Celsius). Wings at 400F
  with the same gap: BACKLOG, 0.3.x.
- **Built:** the method `smokerSear` in `data/foods.json` with four sources (Louisiana Grills, two Traeger
  pages, USDA FSIS; each "given by Jason, 2026-11-16"); the sources test per method; helpers in
  `engine/rules.ts` for "every cooker a method's steps need" and "the first method the cookers can fully
  do", used by the import (`src/lib/sharedPlan.ts`), Add food (`src/lib/rules.ts` `newItem`) and Food
  details; `NO_GRIDDLE_PICK_METHOD` in `engine/plan.ts`; `NO_SMOKER` and `NO_GRIDDLE` once per food, and the
  warning list's React key is code plus message (regression tests, each shown to fail on the old code).
- **Follow-up cases (Jason, 2026-11-16), built, merged and gated:** (a) a griddle-sear tri-tip opened with no
  griddle on a smoker under 450F goes brisket-style and the box reads "Tri-tip will cook brisket-style with
  no sear, or add a griddle in Gear." (`importMove` on `brisketStyle` in `foods.json`). (b) A shared
  smoker-sear tri-tip on such a smoker with no griddle: the same line; with a griddle it takes the griddle
  sear and the sheet says "Tri-tip will be seared on the griddle." in a box with no heading and no Gear tail
  (nothing is missing; `importMove` on `reverse` in `foods.json`; a move with no `from` in `mapToCookers`;
  several such foods joined; Jason, 2026-11-17; built failing test first, merged 2026-11-17). (c) A plan holding a smoker-sear
  tri-tip on a smoker under 450F: no method change; `SMOKER_TOO_COOL` once per food, "Tri-tip's sear needs
  450F and this smoker tops out at {max}F. Pick another method in Food details."
  (`SMOKER_TOO_COOL_PICK_METHOD`, 450 from the data; "232C" and "218C" for a 425F smoker in Celsius), in
  Conflicts with Edit and in Food details' result card like every per-food warning; the plan is built at
  450F. Tests in `engine/plan.test.ts`, `engine/share.test.ts`, `SharedPlanSheet.test.tsx`,
  `IssuesSheet.test.tsx`. Device check (Jason): Conflicts with a 425F smoker in Celsius at 115%.
- **Device checks (Jason):** Food details for tri-tip at 115% with no griddle (three method chips wrap, the
  griddle sear greyed with "Add in Gear"); the import box with no griddle; the Cook tab lane for a
  smoker-sear tri-tip (a dashed hold for the climb, then sear).
- **Goal:** a tri-tip can be planned and imported on a setup with no griddle.
- **The method (data only, `data/foods.json`):** a third tri-tip method, "Smoke, then sear on the smoker".
  Each number cites its source in `sources`, "as given by Jason, 2026-11-16":
  - Smoke at the plan's smoker temp to about 120F, as the reverse method does (Louisiana Grills
    reverse-seared tri-tip: smoke at 225F until 5F below target, about 75 min to 115F,
    https://louisiana-grills.com/blogs/pork/reverse-seared-tri-tip).
  - Off the heat while the smoker climbs to 500F (450F if the smoker tops out lower), 15 min preheat
    (Traeger smoked tri-tip, https://www.traeger.com/za/en/recipes/smoked-tri-tip).
  - Sear 4 min per side at 500F to 130-135F, then rest 10 to 15 min (Traeger,
    https://traeger.com/au/en/recipes/smoked-tri-tip).
- **Import:** it is the fallback for a receiver with no griddle. The "No griddle set up." box reads "Tri-tip
  will be seared on the smoker, or add a griddle in Gear." The import checks every cooker a method's steps
  need (today only the main one: `mapToCookers`, `src/lib/sharedPlan.ts`).
- **Add food:** picks the first tri-tip method the user's cookers can fully do.
- **Food details:** a method whose steps need a missing cooker is greyed out with "Add in Gear", like the
  Cook on chips.
- **Plan warning:** names the other method instead of "move it to the smoker". His earlier wording, before
  the new method existed: "Tri-tip's sear needs a griddle. Add one in Gear, or pick Smoked brisket-style in
  Food details." With the new method the one to name is the smoker sear: **confirm the sentence with Jason
  before building it.**
- **Conflicts:** the climb to 500F conflicts with low foods the way wings do. That is fine.
- **Also in this task (bug):** with no smoker in Gear a food gets "needs a smoker" once per smoker step
  (twice for brisket, and a duplicate React key in `FoodEdit.tsx`). Say it once. Regression test first.
- **Files:** `data/foods.json`, `engine/plan.ts`, `src/lib/sharedPlan.ts`, `src/screens/plan/FoodEdit.tsx`,
  the Add food sheet, tests.
- **Tests:** engine: the method's steps and times at 225F, the 450F cap, the sources test; import: a
  tri-tip plan opened with no griddle; Add food's pick with and without a griddle; RNTL for the greyed-out
  method; the "needs a smoker" regression.
- **Device testing (Jason):** Food details for tri-tip with no griddle at 115%; the import box.

### T-076 Serve moves for one food: the others follow
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** The notice was read on the emulator; a picture and his look are T-098 (0.3.1).
- **Status:** merged onto `main` 2026-11-16 and gated (engine 193, Jest 792, gate self-tests 153). Not seen
  on a device. Must-fix for 0.3.0 (Jason, 2026-11-16).
- **Fault:** the lock screen and the app give identical plans; the fault is in the engine. `extendCook` and
  `markStepDone` (`engine/live.ts`) move one food and serve and leave the rest, so the other foods' holds
  grow. Only `shiftRemaining` moves every food.
- **Jason's answers (2026-11-16):**
  1. Approved: the others follow.
  2. A food already on the heat cooks that much longer, as Running behind does.
  3. The Live cook notice reads "Serve moved to {time}. The other foods moved with it."
  4. Fix Back up to temp (`pitOutage`) in the same change.
  5. Done early with Move serve: **propose the rule with tests before building.** His rule: serve no
     earlier than the slowest other food can still be ready from now; otherwise keep serve.
- **Done early with Move serve: the rule (Jason approved 2026-11-16, choices 1A, 2A, 3A, 4A).** It applies
  only to `markStepDone` with a step done early and Move serve (the in-app sheet; the lock screen never
  moves serve earlier). In plain words: serve moves earlier only as far as every other food can still come
  off the heat and rest to its minimum. (1A) "Ready" is off the heat and rested to its minimum, the floor
  Keep serve already uses (`min(restFloorMin, restMin)`, `engine/live.ts` about 252-256). (2A) Foods not on
  yet start sooner and keep their planned rest; holds give the remainder. (3A) The move stops short of any
  smoker conflict the keep-serve plan does not already have. (4A) When the rule gives no earlier serve, no
  Keep or Move sheet: serve is kept. A food on the heat never cooks shorter; only its hold can give.
  ```
  K = markStepDone(..., keepServe = true)          // done food earlier, serve kept
  d = minutes early (on the 5-min grid)
  nowG = ceil5(now); floor = ceil5(max(now, quietUntil))
  for each other food i:
    first_i  = its earliest phase-start or pull step not in done
    lateBy_i = first_i.at < nowG ? nowG - first_i.at : 0
    slack_i  = 0 if it is on or off the heat, or lateBy_i > 0
             else the largest multiple of 5 min, at most d, such that moving all its phases earlier by it
             keeps every future event it drags at or after floor (its phase starts, its future prep, and
             the fire / griddle on / oven on / set-smoker times worked out from it) and makes no smoker
             conflict that K does not already have
    ready_i  = finish_i + lateBy_i - slack_i + min(restFloorMin, restMin) + sliceMin
  S = ceil5(max(K.serveAt - d, max_i ready_i))
  S >= K.serveAt -> the result is K (keep serve)
  else D = K.serveAt - S; each other food moves m_i = min(D, slack_i) earlier; its hold shrinks by
       D - m_i (never below its minimum); the done food's hold grows by d - D
  ```
  The engine has no list of done steps (it judges "started" by time); the done list is `ActiveCook.done`
  (`src/lib/cook.ts`), so `markStepDone` gets an optional last parameter `{ now, done, notBefore }`. Steps
  never move into Quiet time. One food: serve moves by the full amount, as today. Under 5 min off: no
  sheet, the rule never runs.
- **Test cases computed by the report's prototype (2026-11-16).** 3F is `input` in `engine/cook.test.ts`
  (brisket on 6:40 AM, wrap 11:35 AM, off 3:40 PM, hold 60, min 30, slice 20; wings on 3:15, 400F 4:05, crisp
  4:20, off 4:55, hold 5, min 0; breasts griddle on 4:25, on 4:40, off 4:52, hold 8, min 5; serve 5:00 PM).
  4F is 3F plus St. Louis ribs 3-2-1, 2 lb (on 10:05 AM, wrap 1:05, unwrap 3:05, off 4:05, hold 45, min 10).
  Steps before `now` are done on time unless said. Recompute each before pinning it.
  - T1: 3F, wrap Done 11:15 AM (20 early), Move: serve 4:40; brisket off 3:20, hold 60; wings on 2:55, 400F
    3:45, off 4:35, hold 5; griddle 4:05, breasts 4:20 to 4:32, hold 8. (Today: wings hold -15, breasts -12.)
  - T2: brisket alone (`src/lib/fixtures/saturday.ts`), same Done: serve 4:40, off 3:20, hold 60 (unchanged).
  - T3: 3F, the wings' 400F step Done at 3:50 (15 early), brisket off since 3:40: serve 4:45; brisket hold
    45; wings off 4:40, hold 5; griddle 4:10, breasts 4:25 to 4:37, hold 8.
  - T4: 3F, wrap Done 8:35 AM (3 hr early): serve 2:00; brisket off 12:40, hold 60; wings on 12:15, off 1:55,
    hold 5; breasts 1:40 to 1:52, hold 8.
  - T5: 4F, ribs unwrap Done 2:45 (20 early): serve 4:40; brisket (on heat) hold 40; wings on 2:55, 400F 3:45;
    breasts 4:20 to 4:32.
  - T6: 4F, ribs unwrap Done 2:25 (40 early): serve 4:30; brisket hold 30 (its min); wings move 25, not 30
    (400F at 3:40, as the brisket comes off), hold 0; breasts 4:10 to 4:22; ribs hold 55.
  - T7: 4F, wrap Done 11:15 AM, ribs "on" (10:05 AM) never tapped: serve stays 5:00, the Keep plan; no sheet.
  - T7b: the same with ribs on: serve 4:55; ribs at 225F until 4:05 block the wings' climb; wings stay, hold
    0; breasts 5 min earlier.
  - T8: 4F, ribs unwrap Done 2:50 (15 early), Quiet until 3:20: serve 4:55; the wings' 3:15 step is in Quiet
    and cannot move, hold 0; breasts 5 min earlier. Without Quiet: 4:45, wings on 3:00.
  - T9, lock screen and app agree: `src/test/cook.ts` `cookAt(AT_1023)`, Done on the wrap at 10:23 AM through
    `applyActions`, and again 40 min late: the plan deep-equals `doneStep(...)` with the sheet's preselected
    choice (Keep for early, Move for late); serve 5:00 / 5:40. It pins the agreement; it passes before too.
  - Also: `cookAt(AT_1023)`, Done at 10:23 AM, Move still gives serve 3:50 PM; wings and breasts now move 70
    min earlier with it. Four +15 taps on the lock screen give serve 5:30 and holds 5 and 8 (crisp 4:50,
    griddle on 4:55, breasts on 5:10, off 5:22, wings off 5:25).
- **Tests that pin the old behaviour and change:** `engine/plan.test.ts` "wrapping 15 min late shifts only
  the brisket" (split into a Keep case and a Move case) and "pit outage adds downtime plus recovery to
  smoker items only" (title, plus a breasts assertion); `src/lib/cook.test.ts` "+15 min tapped on the lock
  screen can make a conflict: it is on the plan, and nothing rings for it" (35 and 38); `CookScreen.test.tsx`
  "both at once are one banner of two sentences with one OK, the conflict first" and "temps in the banner
  read in Celsius when that is the unit".
- **Closed app (Jason, 2026-11-16):** no native re-plan in Kotlin (the report: a correct one is about 3
  days and breaks "never patch alarms one at a time"; the naive shift is wrong whenever holds cover). To be
  costed instead, not built: a React Native headless task started by the lock-screen action's receiver that
  runs the same JS path as the app (`applyActions`, then the alarm sync) without opening the UI. Until
  then a lock-screen tap with the app closed is queued and the other alarms move when the app opens.
- **Files:** `engine/live.ts`, `src/lib/cook.ts`, `src/screens/cook/CookScreen.tsx`, tests; `modules/pit-alarms`
  only if the closed-app part is approved.
- **Tests:** regression tests that fail first, one of them pinning that the lock screen and the app agree.
  Three T-069 tests pin holds of 35 and 38 min that this task changes.
- **Device testing (Jason):** +15 min on the lock screen with two foods, then the notice on Live cook at 115%.
- **Built (2026-11-16, agent branch):**
  - `engine/live.ts`: `shiftItem` (one food's per-food move, now shared with `shiftRemaining`) and `followServe`
    (every other food follows a later serve from now; holds kept). `extendCook` and `markStepDone` call it with
    Move serve when late; `pitOutage` with Move serve moves the foods it used to skip (griddle, oven) from
    `upAt`. `markStepDone` takes an optional last `{ now, done, notBefore }` (`DoneContext`); `postponeStep`
    passes its own `now`. Done early with Move serve is `moveServeEarlier` (the rule above) with
    `startSooner` (slack) and `conflictMin`.
  - `src/lib/cook.ts`: `doneStep` passes `{ now: at, done: keys of cook.done, notBefore: cook.quietUntil }`;
    early with no earlier serve possible returns Keep serve and no `ask` (4A). The notice reads "Serve moved to
    {time}. The other foods moved with it."
  - Tests: `engine/cook.test.ts` (late Not yet and late Done move the others and keep their holds; a food
    already off stays and its hold grows; Back up to temp moves the breasts; T1 to T8 and T7b),
    `engine/plan.test.ts` (wrap 15 min late split into Keep and Move; pit outage title and a breasts
    assertion), `src/lib/cook.test.ts` (four +15 taps: serve 5:30, holds 5 and 8, crisp 4:50, griddle 4:55,
    breasts 5:10 to 5:22, wings off 5:25; the notice, with one food too; T9; Done at 10:23 Move gives 3:50 PM
    with the others 70 min earlier; no question when no earlier serve is possible; Quiet blocks the breasts'
    prep), `alertActions.test.tsx` (the one alarm set after the four taps has the wings and breasts at their
    new times), `CookScreen.test.tsx` (the two banner tests reach conflict plus two long holds another way, all
    with Keep serve: brisket an hour behind, wings on 30 min early at 2:45 PM, breasts on 25 min early at
    4:15 PM, shown at 4:20: "Long hold: chicken wings 35 min (limit 30), chicken breasts 33 min (limit 20).",
    three keys recorded; a third test keeps the one-food form, breasts alone 20 min early: "Long hold: chicken
    breasts 28 min, limit 20 min."). Every T case gave the numbers above; none differed.
  - SPEC section 5 (the Done, Not yet and Back up to temp rows, two new paragraphs) and failure mode 2.
- **Choices made in building that Jason has not seen:**
  - One food on the cook: the notice is "Serve moved to {time}." with no second sentence.
  - Slack stops at the first 5 min that would clash on the smoker or drag a step too early ("stops short"),
    rather than the largest value that happens to pass; this is what gives T6 its 25 min.
  - Steps already in the past are not checked when a food starts sooner (the wings' 7:15 AM dry brine in T1
    and T4); refill and smoker-off times are not checked either (the rule names fire, griddle, oven and smoker
    temp steps only).
  - "A clash K does not have" is measured per pair of foods in minutes on the smoker at temps too far apart.
  - Each food's slack is worked out on its own against the Keep serve plan, as the rule says, and the whole
    result is checked too (3A, coordinator 2026-11-16): if it has a smoker clash, or a longer one, that the
    Keep plan does not, serve backs off 5 min at a time (each food's move shrinks with it) down to the Keep
    plan. It cannot fire today: a clash between two foods depends only on how far one moved against the
    other, and that gap is a move `startSooner` already checked step by step. No real menu was found that
    breaks it (a search on the engine without this check: 22,680 early Dones over 21 pairs of smoker foods with
    the brisket, 7,059 with both foods moving by different amounts, 2,001 of those at temps that clash; none
    worse than Keep). Pinned by "the result never has a smoker conflict, or a longer
    one, that Keep serve does not" (T1 to T8 and wings hot at 350F with breasts on the smoker at 225F).
  - Back up to temp with Move serve moves the other foods from the time the pit is back up.
  - Accepted by Jason (2026-11-16): stopping at the first 5 min that clashes or drags a step too early; past
    steps, refill and smoker-off times not checked; Back up to temp moving the others from the time the pit
    is back up.
  - A food moved sooner never goes on the smoker before it is lit and at temp (Jason, 2026-11-16): its first
    smoker phase is never before fire + preheat, nor before a set-smoker step + the climb. `startSooner`
    checks every fire and set-smoker step the Keep plan does not have at that time, past or not, against the
    floor (a lit fire or a done set-smoker step cannot happen again earlier). Pinned by "a food never goes on
    the smoker before it is lit and up to that food's temp" (wings hot at 350F: smoker lit at 3:35 for 3:55;
    and set to 350F at 3:40 after the brisket); it fails without that check.
  - The lock screen never moves serve earlier (Jason, 2026-11-16; this replaces "in practice"). A food done
    early from the alert that was already short of its minimum rest keeps serve; the other foods are not
    re-planned. This is the one case where the lock screen and the in-app sheet's preselected choice differ:
    there Keep serve does not cover the food, so the sheet preselects Move serve, which can bring serve
    earlier (the test: wrap put off an hour with Keep, then done 20 min early at 12:15 PM; lock screen 5:00
    PM, brisket rest 20 min; the sheet's Move serve 4:55 PM). The T-069 banner shows conflicts and long holds
    only, so a short rest itself adds no banner line; it stays on the plan as REST_SHORT.
  - Without a done list (engine callers other than `doneStep`), a step counts as done when it is due before
    now.
- **Check on a device (Jason, at 115%):** on a two-food cook, +15 min on the lock screen until serve moves,
  then open the app: Live cook shows "Serve moved to {time}. The other foods moved with it." with OK, and the
  other food's next step reads its new time; with the app in the background its alert rings at the new time.
  Done 20 min early on the brisket wrap of a three-food cook: the sheet opens and Move serve gives serve 20 min
  earlier with the wings and breasts earlier too. Done early on a step when another food is already behind
  (for example ribs not put on): no sheet, serve stays.

### T-077 Oven hold below 140F is raised to 140F
- **Status:** done, shipped in 0.3.0 (released 2026-11-19). Before that: merged onto `main` 2026-11-16 and gated. Decided by Jason, 2026-11-16 (parity row T18).
- **Built:** one floor, `OVEN_HOLD_MIN_F` in `src/lib/gear.ts`, with `withSafeHold`, used by the Oven sheet
  stepper, `cookersRepo.load` and `save`, and `importLegacy`. The import report records `ovenRaised`, and
  `importNotice(report, units)` adds the line (60C in Celsius, through `fmtTemp`), on its own line inside
  the notice's existing text. The data-file restore writes through `cookersRepo.save`, so it ends at 140F
  too. Tests: `repos.test.ts`, `legacyImport.test.ts`, `restore.test.ts`, `ImportNotice.test.tsx`.
- **Choices made in the build (not decided by Jason):** on load a low hold is read as 140 and the stored
  row is rewritten at the next save (no repo heals on read); any number below 140 is raised, zero and
  negatives too; the line also shows on a "partial" import notice; if units change while the notice is
  open the line keeps the unit it had.
- **Goal:** an oven hold temp below 140F never reaches a plan. Clamp to 140F at the 0.2.0 import and on
  load, and say so in the import notice: "Oven hold raised to 140F, the safe minimum."
- **Files:** `src/db/legacyImport.ts`, where gear is loaded (`src/db/repos/`), the import notice, tests;
  `docs/parity.md` row T18.
- **Tests:** a 0.2.0 file with an oven hold of 130F imports as 140F with the notice; a stored 130F loads as
  140F; 140F and above are untouched and get no notice.
- **Device testing (Jason):** none.

### T-078 Lock-screen taps re-plan with the app closed (headless JS)
- **Status:** todo. Version (Jason, 2026-11-16): 0.3.x, after 0.3.0 ships. Not started before then.
- **Why:** a Done or +15 min tapped on the lock screen while the app's JS is not running is queued, and the
  other alarms keep their old times until the app opens (T-076, closed-app limit). Jason rejected a native
  re-plan in Kotlin.
- **Goal:** the lock-screen action's receiver starts a React Native headless task that runs the same JS
  path as the app (drain the queue, `applyActions`, save the cook, sync alarms) without opening the UI.
- **First step when the work starts (Jason): a half-day spike on the emulator, on a throwaway branch in
  its own worktree.** A task that only drains, logs and calls `replaceAll`, started from `ActionReceiver`;
  a release APK on the API 34 and 36 emulators, app swiped away, screen locked, +15 tapped; measure
  whether the start is allowed, tap to `replaceAll` time, memory (`dumpsys meminfo`); again with the app in
  the background and while it comes to the front; again on the dev build with Metro on and off. Report
  to Jason before building.
- **From the costing report (2026-11-16, read-only, estimates not measured):** React Native's
  `HeadlessJsTaskService` (supports the new architecture); the service in `modules/pit-alarms`, not
  direct-boot-aware, never started before the first unlock (`UserManager.isUserUnlocked`);
  `isAllowedInForeground = true` or opening the app during the task crashes; the root entry becomes an
  `index.ts` that registers the task and then imports `expo-router/entry`; the running cook, save, sync and
  drain move out of `StoreProvider` into a plain module (one instance per JS runtime) that the UI and the
  task share. About 1,000 lines, 5 to 6 agent-days. Unknown: the dev build with Metro off (probably fails
  silently, which is today's behaviour), so the device test uses a release APK.
- **For Jason when it is built:** after a lock-screen tap the app would no longer jump to the Cook tab on
  open unless a flag is stored to keep that.
- **Depends on:** T-079 (the queue's read-then-acknowledge), T-076.
- **Tests:** Robolectric (starts only when unlocked, survives a refused start, not direct-boot-aware); Jest
  for the shared module (drain, apply, save, sync; a kill after the read applies once; UI and task
  interleaved); a device test on a release APK with the app killed; `docs/alarm-testing.md` rows rewritten.
- **Real phone:** yes, the OnePlus and a tester's Samsung.

### T-079 A lock-screen tap is never lost from the queue
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** Merged and gated; not seen on a device: T-095 (0.3.1).
- **Status:** built 2026-11-16 on branch `worktree-agent-a9423a4e850d2999f`, unit-tested, Kotlin tests not run
  through Gradle, not gated (`npm run check` not run). In 0.3.0 (Jason, 2026-11-16). App bug, found by reading
  2026-11-16.
- **Bug:** `drainActions` reads the queued taps and then writes the queue empty with no lock
  (`AlarmStore.kt` about 109-113). The receivers queue on the main thread; the module function runs on
  another. A tap queued between the read and the write is lost. Also, a tap drained and not yet saved is
  lost if the app dies in between.
- **Fix (Jason):** lock the queue; read, then acknowledge after the cook is saved; a JUnit test. Each action
  gets an id so a tap read twice is applied once (+15 has no guard of its own).
- **Files:** `modules/pit-alarms` (`AlarmStore.kt`, `PitAlarmsModule.kt`, tests), `src/platform` (the alarm
  service and its fake), `src/lib/store.tsx` (`drainAlerts`), tests.
- **Tests:** JUnit: concurrent queue and drain lose nothing; read without acknowledge keeps the taps;
  acknowledge removes only what was read. Jest: taps are acknowledged after the save; a tap read twice is
  applied once. Regression tests written failing first.
- **Device testing (Jason):** none; device tests `alarm` and `cook` must still pass.
- **Built:**
  - Native (`AlarmStore.kt`): `queueAction` gives each tap a UUID `id` and returns it; `drainActions` is gone,
    replaced by `peekActions` (reads, removes nothing) and `ackActions(ids)` (removes exactly those ids, a
    count back). All three hold one process-wide lock (`QUEUE` in the companion, shared by every
    `AlarmStore`), and every write inside it is a `commit()`. A tap queued by a build before ids gets one at
    its first read, saved. Still device-protected prefs; the receivers are unchanged (direct-boot-aware).
    `PitAlarmsModule.kt`: `peekActions` and `ackActions` replace `drainActions`.
  - JS: `modules/pit-alarms/index.ts` (the two functions; `PitAlarmAction.id`); `src/platform/types.ts`
    (`QueuedAction`, `AlertTapQueue`, `PhoneAlarms = AlarmService & AlertTapQueue`); `src/platform/alarms.ts`,
    `src/test/store.tsx`, `DebugScreen.tsx` take `PhoneAlarms`. New pure `src/lib/alertTaps.ts`
    (`appliedTaps`, `unapplied`, `noteApplied`, `APPLIED_TAPS_MAX` 50). `store.tsx` `drainAlerts`: peek;
    apply only taps whose ids the cook has not had; `saveCook` with the ids noted in `appliedTaps`; then
    `ackActions` of every id read. A failed save acknowledges nothing (logged "alert taps not saved"); a
    failed acknowledge is logged ("alert taps not cleared") and the ids keep the re-read from applying twice.
    The fake (`src/platform/fakes.ts`) peeks and acknowledges like the phone; `failAck` makes one acknowledge
    fail; a tap put in `queued` without an id gets one at its first read.
  - Debug screen "Read and clear": peek, then acknowledge what it read (same behaviour as before).
  - Unchanged: the jump to the Cook tab, the notice text, test alerts, `replaceAll`, the `~snooze` alarm.
  - `src/lib/cook.ts` not touched (T-076 owns it): `appliedTaps` is not on the `ActiveCook` type and
    `normalize` does not fill it; `alertTaps.ts` reads it off the cook's JSON (missing reads as empty), and
    every cook operation spreads the cook, so it rides along. `AlarmService` keeps an optional, uncallable
    `drainActions?: unknown` only so the fakes in `src/lib/cook.test.ts` still compile: both removed at the
    T-076 merge (2026-11-16).
- **Tests:** JUnit (`AlarmStoreTest`): read in order and kept until acknowledged; acknowledge removes only the
  ids given; a tap queued between the read and the acknowledge is kept (the old drain lost it); 200 taps, 200
  ids; taps from a build before ids get ids that stay; 4 threads queue 400 taps while another reads and
  acknowledges: each read exactly once. Run outside Gradle (plain JUnit + Robolectric 4.16.1 from the Gradle
  cache, SDK 35): 12 of 12 pass; with the lock taken out, the threaded test fails 3 runs of 3. `ReceiversTest`
  (drain -> peek, an id is set) not run. Jest: `src/lib/alertTaps.test.ts` (7); `src/test/alarmSync.test.tsx`:
  acknowledged after the save and only those; a failed save leaves the taps queued and the next read applies
  them; a +15 read again after the app died between save and acknowledge moves the step 15 min, not 30; two
  reads at once apply a tap once; a tap queued while the app reads stays for the next read.
- **Choices made in the build (not decided by Jason):** ids are UUIDs made natively; the cook keeps the newest
  50 applied ids (never fewer than one read's); taps that change nothing (Open, a step already done) are
  acknowledged without saving the cook, as before; taps read with no cook running are acknowledged and
  dropped, as before; the event log notes only taps not applied before (a re-read is not logged twice).

### T-080 Chef iQ probes direct over Bluetooth, no Home Assistant
- **Version (Jason, 2026-11-16):** 0.5.0. Not started before 0.3.0 ships. Plan: `docs/HA-INTEGRATION.md` 8.2.
- **Status:** todo. **Mockup first:** the Bluetooth scan permission is a new row in the Setup alerts step
  design; Jason approves the mockup before any code.
- **Goal:** during an active cook the app reads Chef iQ probe temps from their Bluetooth advertisements
  and shows them on Live cook, with the probe's ambient reading as the pit temp. No Home Assistant, no
  pairing, no connection, no Chef iQ account, read-only.
- **Scope (Jason):** passive advertisement scan; manufacturer id `0x05CD`; models CQ50 and CQ60; the format
  per the MIT `chefiq-ble` parser and Home Assistant's `chef_iq` integration (cited in the code and docs;
  the MIT notice kept if code is ported; no field filled in without a source); scan only during an active
  cook.
- **Files:** a new Expo module (Kotlin scanner behind one TypeScript interface in `src/platform/`), a pure
  parser with tests, `engine/probe.ts` (shared with T-050), `src/screens/setup/` (the permission row, after
  the mockup), `src/screens/cook/CookScreen.tsx`, `app.config.ts` (the permission), SPEC, TECH-DESIGN.
- **Depends on:** T-050 (probe readings on Live cook), T-049 (a probe per food), the approved mockup.
- **To settle at design time:** minimum Android version and whether older ones need location for a scan;
  declaring that the scan never derives location; the app in the background (scans are throttled; maybe
  "app open only"); stale readings go grey as in T-050.
- **Acceptance:** with a CQ60 in hot water and no HA connection, Live cook shows its temps and the ambient
  reading; nothing scans when no cook is running; the permission is asked only when the feature is turned on.
- **Tests:** parser unit tests on recorded advertisements from a real probe (and the sources' own test
  vectors where their licences allow); Robolectric for scan start and stop with the cook; RNTL for the
  permission row and the temps.
- **Real phone:** yes: a real probe; the emulator has no Bluetooth radio to speak of.
- **Device testing (Jason):** a probe in hot water against the Chef iQ app's reading.

### T-081 Live cook: header line, wings pull wording, banner line break
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** The device run passes; his look at the two re-shot pictures is T-096 (0.3.1).
- **Sources (Jason, 2026-11-16, after the fixes):** the USDA FSIS Safe Minimum Internal Temperature Chart,
  which he confirmed in his browser (the site refuses automated access), is cited in `data/foods.json` for
  the done temp of wings and breasts (all poultry 165F) and of brisket and tri-tip's griddle-sear and
  brisket-style methods (145F for whole cuts of beef, 3 min rest). The source is marked `scope: 'covers'`:
  the sources check (`engine/rules.test.ts`) holds those foods to the topics the source covers, not to every
  number, and still fails when the citation is blank. Wording: "apple cider vinegar" in both rib wrap
  steps; "Turn every 5 min. Dome for the first 15."
- **Jason (2026-11-17):** the wings source question is closed (FSIS cited, he confirmed the page).
  `rn-12-live-warned.png` and `rn-12-live-conflict.png` were re-shot on 2026-11-17 and `live-warnings` passes
  at 115%. His look at the header and the line break is part of the one stacked review after the re-shoots.
- **Status:** in progress. In 0.3.0, before beta.1 (Jason, 2026-11-16, from the T-069 pictures). Split by
  Jason: fixes 1 and 3 on one agent branch; fix 2 merged onto `main` and gated 2026-11-16 (engine 207, Jest
  866).
- **1. Header.** The subtitle ("Smoker 225F, serve 2:30 PM") goes on its own full-width line under the title
  row, so the status pill's width can never change its wrapping. Layout rule: a status change must not
  move the banners or Done. Test: the pill reading On plan, Ahead and Behind gives the same header height at
  115%.
- **Fixes 1 and 3 as built (merged and gated 2026-11-16):** the kit AppBar puts its subtitle on a full-width
  line under the title row (title, pill, options as before); the header is about 20 dp taller; Cook
  finished uses the same AppBar (not yet looked at on a device). Jest: the structure, and the header
  identical but for the pill for On plan, Ahead and Behind at 115%; pixel heights are checked in device test
  `live-warnings`. `liveWarnings` puts a line break between the conflict line and the long-hold line; one
  text, one alert, one OK. Still owed: the device run and the two pictures.
- **Fix 2 as built:** data only, the wings' shared pull label: the first sentence is the title, the rest is
  the line under it. The alert body reads "Pull wings at 175-185F. 165F is the safe minimum. Hold uncovered,
  sauce right before serving." No other food's pull title had a "(...F is the safe minimum)". The wings
  source question is closed: the FSIS chart is cited for the wings' 165F (see "Sources" above) and Jason
  confirmed the page. The 0.2.0 leftovers ("ACV" in the rib wrap steps, the semicolon in the wings griddle
  step) were changed later (see "Sources").
- **2. Wings pull step.** Title "Pull wings at 175-185F in 8 min" (the countdown as today); subtitle "165F is
  the safe minimum. Hold uncovered, sauce right before serving." The FSIS citation on the 165F stays. Check
  `data/foods.json` for other all-caps words or semicolons carried over from 0.2.0 and list them for Jason;
  change none of them without asking.
- **3. Banner.** When the Live cook warning banner has two sentences (the conflict, then the long holds), a
  line break between them. Same text, one OK.
- **Not changed (Jason):** the status pill stays as it is while a conflict shows.
- **Files:** `src/screens/cook/CookScreen.tsx`, `src/lib/cookView.ts`, `data/foods.json`, tests.
- **Device testing:** re-shoot `docs/fidelity/rn-12-live-warned.png` and `rn-12-live-conflict.png` at 115%.

### T-082 Temp step question on Setup's smoker card and in Gear
- **Done: shipped in 0.3.0, released Thu 2026-11-19 (Jason: "release with them as built").** His look was done on his phone on beta.3 (2026-11-19).
- **Merged onto branch `beta3` Thu 2026-11-19 (merge 2 for beta.3, with the mockups branch; no conflicts;
  gate passed: engine 241, Jest 976). Not on `main` yet: `main` waits for Jason's /ultrareview of `beta3`.
  Done the same day on `beta3`: the SPEC lines (`0eb5c31`), the rig lines (`a2e1b40`; `setup` and `gear`
  pass at 115%), and pictures of Setup's card and Gear's Smoker sheet at 115% and 130%
  (`tools/device/out/t082-2026-11-19/`). Found in them: on Setup's card "Other" broke onto two lines at
  115% and at 130% (in Gear's sheet it fit). Fixed the same morning on Jason's decision, in the shared
  `Segmented` (`3936c1c`): no segment label ever breaks or is cut; equal widths while every label fits,
  otherwise the long label gets what it needs and the others share the rest. Tests first; the `-fixed`
  pictures are in the same folder. **His look: done on his phone, 0.3.0-beta.3, 2026-11-19 (Gear's Smoker
  sheet, Other, the picker; nothing wrong at 115%); Setup's card from the emulator pictures.**
- **Status:** mockups first (a proposal in `docs/proposals/2026-11-17-temp-step/`, Fable agent, 2026-11-17);
  no code before Jason's OK on the PNGs. Built on a branch, merged only after Sunday's readout (the beta.1
  freeze holds), then the emulator Setup run at 115% and his look. Ships in 0.3.0 on Monday 2026-11-23; if
  anything slips it goes to 0.3.1 and the release-note line covers beta.1.
- **Why:** a verified catalog pick fixes the temp step (5F for the Sportsman 850) and nothing lets the user
  change it: Setup's card edits hopper and grate only (`Setup.tsx:228-249`), Gear's smoker row only opens
  the picker (`CookerSheets.tsx:32`), and the one "Temp step" field is in the manual form
  (`SmokerPicker.tsx:219-222`). Pit Boss steps vary by controller board and firmware.
- **Jason's decisions (2026-11-17):** under the picked model, the question "What steps does your smoker set
  in?" with a Segmented: 5 / 10 / 15 / 25 / Other, in the user's display unit (5F, 10F, 15F, 25F or 5C, 10C,
  15C, 25C; in Celsius display no F anywhere). Stored as F: 5C = 9F, 10C = 18F, 15C = 27F, 25C = 45F, exact
  under today's storage; no engine storage change. Prefilled from the catalog's step; in Celsius the
  matching C choice is selected only if exact, otherwise none. Other opens a two-field sheet (Temp step,
  Dial settings), not the full manual form: the card keeps the catalog model's name and specs, only the
  step changes. In Gear the smoker row opens a small Smoker sheet (the model and the question), like
  Griddle and Oven; no inline version. Existing kit parts only.
- **Celsius display (Jason, 2026-11-17; into SPEC "Units" at build):** when the saved step is a C step the
  temp menu shows the grid's exact C values (85, 90, 95); otherwise his 2C rounding rule stays.
- **Engine, with the build:** for a C step the grid starts at the first multiple of the step at or above the
  lowest temp in C (82.2C with a 5C step starts at 85). Failing test first.
- **Tests:** prefill, each choice, Other opens the form, the saved step drives TempMenu, the Celsius display.
- **For 0.3.0-beta.1:** the user guide and release notes say: If your smoker's temps go up in different
  steps than the app shows, pick "Not listed? Enter it yourself" and set your own step.
- **Known bug, not fixed in 0.3.0 (no tester uses Celsius; fix in 0.3.x):** the manual form stores a Celsius
  step as a whole number of F, so 1C to 4C steps drift off the smoker's grid (1C as 2F, 2C as 4F). Recorded
  as two `test.failing` cases in `src/screens/setup/SmokerPicker.test.tsx`. First real case for a C grid: the Z Grills
  Australia wireless controller (450A, 7002B, 700E) sets in 1C increments
  (https://help.zgrills.com.au/?p=3624).
- **C-step detection in T-082 (Jason, 2026-11-17):** the display unit decides, no new field. In Fahrenheit
  display every step is an F step on the F grid. In Celsius display a stored 9, 18, 27 or 45F is read as 5,
  10, 15, 25C on the C grid. Test: an F user with a 45F step sees an F grid starting at the first multiple
  of 45 at or above the lowest temp. The grid rule (first multiple of the step at or above the lowest temp)
  applies in F too: 25F from 180F gives 200, 225, 250; 5F, 10F and 15F from 180F are unchanged.
- **His answers on the mockups (2026-11-17):** pictures 01, 01b, 01c, 01d and 16 approved. A saved step
  that is none of the four, or a dial: Other selected with the value on a line under the control. Other
  closed without saving: the control goes back. Celsius with none selected: Continue is allowed and the
  catalog step stays. The two-field sheet accepts any C step for now (the known bug stays until 0.3.x). The
  question shows on not-verified models too and is hidden for smokers with no step. "Smoker", "Save smoker"
  and the hint "How far one press moves the setting. Leave blank if the dial has fixed settings." approved.
  Gear's sheet has no Hopper or Main grate. A plan temp off the new grid keeps the existing warning, no
  snapping. Emulator Setup and Gear at 115% and 130% (Other has about 2 points to spare at 130%), then his
  look.
- **Built on a branch (2026-11-17, Opus agent):** `worktree-agent-a0ce7915c8c901c69`, commits `9ccece5`
  (grid rule), `ccded9e` (the display unit decides), `e13e171` (screens). Its own runs: engine 241, Jest
  945. Not merged: the beta.1 freeze holds until Sunday's readout. Screen tests were written after the
  screens (checked against the old screens); the engine tests failed first.
- **His decisions on the build (2026-11-17):** (1) the plan's "cannot be set to" warning stays as built for
  0.3.0: for a 9, 18, 27 or 45F step it fires only when the temp is off both grids (a stored step unit in
  0.3.x is the real fix). (2) The two-line edit to `src/screens/plan/PlanScreen.tsx` stays; a file outside
  an agent's list means stop and ask first, every time. (3) "Sets in 20F steps." and "Has fixed settings:
  180, 225, 250F." approved; dial settings show the typed values exactly (converted, whole degrees), not
  the 2C rounding, since they are real dial marks. (4) A Celsius step typed under Other that is not one of
  the choices, and (5) the Cook screen, shared plan sheet and Cook history still rounding to 2C for a C-step
  smoker: both left for the 0.3.x Celsius item.
- **The main session's read of the branch (2026-11-17, head `86f3063`, 5 commits) and Jason's four
  decisions on it:** the branch matches the decisions and the approved strings; it merges clean with `main`,
  with the sheet-buttons branch and with the plural branch (`git merge-tree`; four files are shared with
  the plural branch, on different lines). (1) A step typed in Celsius that is none of 5C to 25C showed no
  choice and no line: fixed on the branch, it is Other with "Sets in 20C steps." as in Fahrenheit; only the
  catalog's own step (5F) shows none in Celsius, as in picture 01c. (2) The comment in `engine/plan.ts` now
  says the off-both-grids warning is decided. (3) `src/lib/sharedPlan.ts:242` (a shared plan's temp snapped
  to the nearest setting) and `src/screens/gear/HistoryScreen.tsx:536` (the temps offered when a past cook
  is edited) read the grid in F only: left for 0.3.1, in the Celsius item below. (4) The Other sheet opens
  with the saved step or dial settings when Other is what is saved, and blank after one of the four choices
  (picture 01b). Fixes in `5334d83` (6 commits on the branch now), tests first, 6 seen failing. The
  branch's own runs at `5334d83`: engine 241, Jest 952 (86 suites); at `86f3063` they were 241 and 949. No
  gate in the worktree. Known and left: a Celsius step that is not a multiple of 5C reads back converted
  from whole F ("Sets in 2.2C steps." for a typed 2C), the manual-form bug above. **For the next build
  (Jason): screen tests are written first too, not only engine tests.** Still owed at merge: SPEC "Units",
  the emulator Setup and Gear runs at 115% and 130%, his look.
- **0.3.x Celsius item (not T-082; Jason, 2026-11-17):** store the step's unit so a units switch cannot
  change its meaning; a real C grid in the engine; the manual-form fix above; and the two places that still
  read the grid in F only for a C-step smoker, `src/lib/sharedPlan.ts:242` and
  `src/screens/gear/HistoryScreen.tsx:536` (Jason, 2026-11-17: 0.3.1). With the C grid, Celsius gets
  its own choices, proposed 1C / 2C / 5C / 10C / Other (1C: Z Grills Australia, sourced; the others to be
  sourced), mockup first. Fahrenheit choices stay 5 / 10 / 15 / 25 / Other.


### T-083 New foods: bacon and baked potato on the smoker at 350F

- **Version (Jason, 2026-11-17):** after 0.3.0. Decide alongside the wings proposal (branch
  `worktree-agent-a00d9697f70d1c24c`, wings on a smoker under 400F). Backlog only: no code, no data yet.
- **Status:** todo. Recorded from Jason's note of 2026-11-17; nothing is decided.
- **Bacon (Jason's measured numbers):** smoker at 350F, 20 to 25 min, timer only, done by crispness. No
  internal temperature: FSIS gives none for bacon; bacon is not ready-to-eat and must be cooked (source named
  by Jason, to be read and cited before it goes into data). Check alarms at 15, 20 and 25 min: it can finish
  early depending on where it sits in the smoker (hot spots).
- **Baked potato:** smoker at 350F, about 1 hr (Jason's measured number), done at 210F on a probe. Source
  named by Jason, to be read and cited before data: Idaho Potato Commission, "Dr. Potato": 210F; their time
  is 1 hr at 400F; pull at 185F if the potato is held warm, carryover finishes it.
- **Design notes (Jason, 2026-11-17):**
  1. Both cook on the smoker (Jason's "grill" is the Pit Boss). Both are fixed 350F smoker items: the same
     gap as wings (the wings method "Smoker at 350F" is a fixed 350F phase too). Today nothing warns when the
     smoker is set lower, for example 225F for a brisket. One rule for all fixed-temp items, not one per
     food. Placement options to offer or explain: after the brisket comes off to rest; the griddle for
     bacon; the oven for potatoes.
  2. Bacon's three checks: does the existing check-step pattern cover several checks on one food? Read on
     2026-11-17, nothing built or tested: **partly.** The data shape allows it: every phase of a method can
     be a check (`checkStep` with `fixedMin`, `engine/rules.ts`, `engine/plan.ts`), and the pull can be one
     too; brisket already has two checks on one food (the wrap check and the pull). So checks at 15 and 20
     min as phases and 25 min as the pull can be written in `data/foods.json` alone. The behavior needs new
     work: (a) Not yet is fixed at 30 min for every check (`NOT_YET_MIN`, `src/screens/cook/CookOptions.tsx`),
     wrong for checks 5 min apart; (b) Done on a phase check means "that phase happened, on to the next
     one", but at bacon's 15 min check the answer may be "it is done, take it off": whether Live cook can
     take a food off at an earlier check was not looked at and has to be; (c) a phase's short label is a
     state on the lane ("Wrapped"), and bacon's checks change no state. The other shape: one check at 15 min
     with Not yet meaning 5 min for this food, tapped up to twice; it needs a Not yet length per food and
     nothing else new. Pick one with Jason; new wording or a new button needs his words.
  3. Potato: a timer estimate with a 210F probe check, the same question as fish (T-071, sources Q5:
     thickness as a timer, or an estimate with a probe check). Answer them together.
- **Open for Jason:** bacon regular or thick cut? Potato size, and foil or bare?
- **Also open (main session, 2026-11-17):** the quantity unit for each (bacon by the pound or the slice,
  potatoes by count); where they sit in Add food (SPEC lists Beef, Pork, Chicken, Turkey, with Fish after
  Turkey: a potato fits none, so a new group is new UI and needs his OK); holding (bacon has no rest; the
  potato's 185F line is its hold rule).
- **Sources first, as for T-059 and T-071:** nothing goes into `data/foods.json` without a source, and
  `engine/rules.test.ts` fails a food-safety number with no `sources` entry. Jason's measured times are
  labelled as his, corrected by learning.
- **Files (when it is built):** `data/foods.json`, `engine/rules.test.ts`, `engine/plan.test.ts`,
  `FoodPick.test.tsx`, SPEC sections 3 and 4, plus whatever the fixed-temp rule and the check shape touch.


### T-084 Plan edited while a cook runs: say that the cook does not change
- **Jason (Mon 2026-11-23): decided.** While a cook runs, a fixed line at the top of Plan: "A cook is
  running. Changes here are for your next cook. To start over, end the cook first." The first change to the
  plan during a cook also opens a pop-up with two choices: **Continue** (keep cooking; the change is for the
  next cook) and **Start over** (after a confirm, the running cook is discarded, not saved to history, and
  the edited plan starts now). Updating the running cook itself (add or remove a food, change the smoker
  temp mid-cook) is T-107, 0.5.0. The pop-up's own wording is drafted by Claude for his OK.

- **Status:** todo, 0.3.2 (moved from 0.3.1 by Jason, 2026-11-30: right after launch). Decided by Jason 2026-11-23 (below); the screen tests first, then a picture for his look.
- **Found by Jason on his phone, 2026-11-18 (0.3.0-beta.2):** with a cook running at 250F he changed the plan
  to 225F. The running cook did not change and the app said nothing. He ended and discarded the cook and
  started again.
- **What SPEC says:** nothing on this. Its only line about Plan during a cook is "While a cook is running,
  Start cook on Plan is greyed out." (section 3, the Start cook line). Changes to a running cook are the
  Cook tab's (Adjust, Not yet, Pit went out, Undo, the alert's +15; section 5), and each of those re-plans
  and sets the alarms again.
- **What the app does (read, 2026-11-18):** the Plan tab is the draft and stays fully editable during a
  cook; only Start cook is disabled (`src/screens/plan/PlanScreen.tsx:220`). The running cook is its own
  stored copy of the input and the plan (`ActiveCook`, `src/lib/cook.ts`), so a draft edit cannot reach it.
  That part is as designed; the gap is that nothing tells the user.
- **Jason's lean (2026-11-18):** a prompt when the plan is edited during a cook, the wording from him, in
  0.3.1. Nothing is built before his words: it is new UI, and neither SPEC nor the mockups have it.
- **Version:** 0.3.1. **Status:** todo, after Sunday's readout. Docs only so far.
- **Open for Jason:** the words; whether the prompt shows on the first edit only or on every edit; whether
  it is a sheet with OK or a line on Plan while a cook runs; whether any edit should be offered to the
  running cook (today the smoker temp and the menu of a running cook cannot be changed at all).
- **Files (when it is built):** `src/screens/plan/PlanTab.tsx`, `src/screens/plan/PlanScreen.tsx`, their
  tests (screen tests first), SPEC section 3, a mockup or his OK on a picture first.


### T-085 Done records the tap, not when the step happened: late taps and learned rates
- **Jason (Mon 2026-11-23): yes, as proposed.** Cook finished shows the on and pull times each rate uses;
  a rate-feeding Done tapped more than 15 min after its alert rang is flagged; the user can fix that time
  or Keep the old rate. Early taps are not flagged. Mockup and wording first.

- **Raised by Jason, 2026-11-18. Backlog: docs only, nothing designed, nothing built.** A Done tapped late
  (saw the alert, did the step, tapped later) is saved as the time the step happened, and that would skew
  the learned rate. Target 0.3.1 or later. The answers below are from reading the code that day; nothing
  was run.
- **1. What feeds rate learning, and the path.** Two taps per food, nothing else:
  - Done on the food's first phase step ("Brisket on the smoker") sets `onAt[itemId]` to the tap time
    (`doneStep`, `src/lib/cook.ts:127`).
  - Done on the food's pull step (kind `pull`; for brisket "Check tenderness: pull at 200-205F") sets
    `offAt[itemId]` to the tap time (`src/lib/cook.ts:146`).
  - The tap time is the phone's clock at the tap: in the app `clock()` in `onDone`
    (`src/screens/cook/CookScreen.tsx`), from an alert the time Android recorded for the tap
    (`applyActions`, `src/lib/cook.ts`, `a.at`).
  - At Cook finished, `summarize` (`src/lib/finish.ts:52`) takes minutes on heat as `offAt - onAt`. With no
    on tap it uses the planned start; with no pull tap the food is "Not logged" and left out of rates.
  - Save to history writes that number as `minutesOnHeat` in the food's log (`toRecord`), unless Keep was
    chosen for that food. `rateFor` (`engine/plan.ts:104`) turns each log into hours per lb, corrected for
    smoker temp and wrap, and blends it with the prior (`priorWeight` 3; a saved rate is used as-is until
    3 logged cooks).
  - Not feeding the rate: the wrap check and every other step in between (they move that food's later
    steps, not its logged time), and Done on Serve (it gives "served ... late"). Only foods planned by a
    rate get a rate card; a locked saved rate does not learn.
  - Size of the effect (arithmetic, not measured): a tap 15 min late on a 6.5 hour brisket changes that
    cook's observed rate by about 4%, and the blended rate by about 1% after one cook. A late on tap makes
    the cook look shorter, a late pull tap longer; both late by the same amount cancel.
- **2. Are ring time and tap time both stored?** Yes while the data is still on the phone; no in the saved
  cook.
  - Ring: the ring log (T-068) keeps, per ring, the step keys, the planned time and the actual time, the
    repeat number and the source (`AlarmRing`, `src/platform/types.ts:78`); the newest 500 rings.
  - Tap: `done[key]` in the running cook (gone when the cook ends), and a line "done <key> at <time>" in
    the event log (the newest 300 events).
  - Both carry the step key, so the gap can be worked out from the debug file after a cook (Sunday's
    readout can list it for Saturday). Nothing in the app computes it today, and the saved cook keeps only
    minutes on heat per food, no step times: once the logs roll over the gap is gone.
- **3. Done tapped before its ring.** Only in the app, on Next up (an alert does not exist before the ring).
  The tap time is taken as the truth, as for a late tap: a first phase sets `onAt` early and moves that
  food's later steps earlier (under 5 min silently, serve kept; 5 min or more asks Keep serve or Move
  serve, T-076); a pull sets `offAt` early. The step's alarm is left out of the next alarm set, so it
  never rings and the ring log has no ring for it: for an early tap there is no gap to measure, only
  "done before the planned time".
- **What exists already:** Keep on the Cook finished rate card (the old rate stays); Undo on the last
  Done (the new Done is again the tap time); and Cook history's edit sheet, where time on heat can be
  changed after saving (`src/screens/gear/HistoryScreen.tsx`, "a wrong Done can be hours off").
- **Proposal to record, not build (Jason):** on the Cook finished card, show the times the rate is based
  on; flag any rate-feeding step tapped more than about 15 min after it rang; let the user fix that time
  or Keep the old rate. New UI: a mockup and his wording first.
- **Open before a design (main session):** the flag needs the first ring's time at Cook finished, so the
  app has to read the ring log there or keep the ring time with the cook; whether the times shown are
  the two taps or the minutes; what "fix" edits (the tap time, or minutes on heat as History does); and
  whether an early tap is flagged too.
- **Status:** todo, 0.3.2 (moved by Jason, 2026-11-30: right after launch): a mockup and his wording next, then build. Design approved by Jason 2026-11-23.

### T-086 Rig tests on the emulator for Not yet, Back up to temp with Move serve, and the Adjust tap
- **Jason (Wed 2026-11-18): 0.3.1 backlog.** From the T-037 rehearsal's list of what was not tested
  (`docs/t037-checklist.md`, "What today did not test, and where each is covered already"): these three are
  covered by Jest only, or only as far as the button being on screen.
- **Status:** backlog, 0.3.1.
- **SPEC section 13, as edited by Jason on 2026-11-18,** names this task for the phone check of "Adjust, Pit
  went out, Not yet and End cook all re-plan and reschedule alarms with no duplicates" ("0.3.0: covered by
  Jest; phone check in 0.3.1 (T-086)"). So besides the rig tests below, this task ends with those four
  tapped once on his phone, with the alarm list read after each (his steps, his yes for each read).
- **Goal:** three additions to the device rig (`tools/device/run.sh`, emulator, the mockup cook at 115% and
  130%), each ending with a read of the phone's alarm list:
  1. **Not yet** at a check step (Cook options, "Not yet, check again in 30 min"): Next up reads 30 minutes
     later, serve is kept, and `dumpsys alarm` shows that food's alarms at the moved times, each once,
     nothing left at the old times.
  2. **Back up to temp with Move serve:** Pit went out, Back up to temp, choose Move serve, Apply: the
     banner goes, serve reads later, the other foods moved with it, and the alarm list matches.
  3. **The Adjust tap** on the Next up card: it opens Cook options (today the rig only checks the button is
     there).
- **Files:** `tools/device/run.sh`, `tools/device/README.md` (the test table), `tools/device/targets.tsv` if
  a step is a stable-controls target. No app code.
- **Depends on:** the rig fixes of the full pass of 2026-11-17 (a button scrolled clear of the pinned
  footer before it is tapped).
- **Real phone:** yes, for the phone check SPEC names (above); the rig tests themselves are emulator only.

### T-087 Light theme, with a setting that follows the phone
- **Jason (Thu 2026-12-03): three color palettes, part of this task.** A "Charcoal and Amber" (the new
  default, free), B "Night and Blue Flame" (Pro), C "Smoke and Sage" (Pro), picked in Gear. Today's brown-black
  and soft orange is dropped, not kept as an option (it reads as Anthropic's look). The setting is Colors (A,
  B, C) x Mode (System, Light, Dark): 6 color sets. The picker is swatch tiles with a mini preview, not a plain
  drop-down; B and C show a Pro tag for free users. Custom colors (T-127) stay Pro and later, on the same
  roles. His proposal values per role, every one of the 35 tokens in the six sets, the roles he left open
  (timeline bars, warning, error, scrims), the clashes and their fixes and the contrast of every text role:
  `docs/proposals/2026-12-03-palettes.md`. The contrast test decides the final shades.
- **Pictures (Jason, 2026-12-03; this replaces answer 4 below, "the guide and the store pictures stay dark
  only"):** with 0.4.0 the website gets a palette switcher (A, B, C) next to its light and dark switch, and
  its own colors and all its screenshots change with it, in all 6 sets; not before 0.4.0 ships (B and C are
  Pro). The store listing keeps A dark (Play shows one set). The user guide in the repo keeps A dark (his to
  confirm). Shipped pictures come from the rig, never from recolored screenshots. The inventory and the plan:
  T-130.
- **A dark as a preview, ahead of the task (2026-12-03):** PP HA Test 0.4.0-alpha.3 on `ha-0.4.0` draws the app
  in A dark by changing the values of `src/theme/tokens.ts` only: no light mode, no picker, no switching. The
  notification accent in Kotlin is A's accent. The launcher icon is left as it is (open, question 3). Built
  and gated (`2fce439`, `9615756`; gate on `efe0f9e`), on Jason's phone since 2026-12-03, 9:02 AM. With it: a
  pure contrast function and a test of 76 text pairs at 4.5:1 (`src/theme/contrast.ts`; lowest `text3` on
  `surface3`, 4.59), `tokens.test.ts` pinned to a frozen copy of the A dark values, the oven bar's label in the
  text color. Emulator pictures: `tools/device/out/alpha3-2026-12-03/`. Seen there: the Pro row's "pro" is
  orange (it is drawn in the warning color), and the warning orange reads apart from the amber on Live cook.
  **Jason, 2026-12-03, on his phone: "phone app 0.4.0-alpha.3 looks good."**
- **Size with the palettes (2026-12-03):** about 10 to 11 agent sessions for the code (range 9 to 14), about
  25% of a week's usage (range 20 to 32%); was 8 to 9 sessions and 20%. What was added: 6 sets in the role
  table and the contrast test, the picker with Pro tags, the notification accent following the chosen set
  from Kotlin's own store, the window and bar colors at run time. The palettes file, section 7.
- **Launch plan change (Jason, 2026-12-03, afternoon): the palettes, light mode and the picker ship in the
  launch build, 0.3.1-beta.4 (T-138), not in 0.4.0.** They are ported from `ha-0.4.0` to a release branch off
  `v0.3.1-beta.3`, without Home Assistant. If T-138's gates fail, beta.3 goes to review unchanged and this
  task's work stays with 0.4.0.
- **Restart-to-apply is permanent (Jason, 2026-12-03, after alpha.4: "Colors look really good... you don't
  even notice it restarting... keep it like that").** Switching without a restart is dropped from the plan.
- **alpha.4, built and gated on `ha-0.4.0` (2026-12-03; Jason's decisions that day):** palettes A, B and C in
  dark, with a Colors picker in Gear, applied by restarting the app. Dark only: no light mode, no Mode row,
  no on-the-fly switching yet. B and C are Pro; a free user who taps one gets the upgrade sheet (Gear's own
  reason, no new words).
  - **How it works:** the choice is kept by the pit-alarms module beside the alarms (`pit_alarms`, key
    `palette`, device-protected), read synchronously by a new entry file (`index.js` imports
    `src/theme/boot.ts`, then `expo-router/entry`), which applies it before any other module loads.
    `src/theme/palettes.ts` holds the three sets; `tokens.ts` exports the chosen one. The NativeWind classes
    no longer carry hex values: each is a variable (`--pp-...`) set once at the root from the chosen palette
    (`paletteVars.ts`, `vars()` in `app/_layout.tsx`, palette A as the `:root` fallback in `global.css`).
    Sheets and menus (React Native Modals) get them through React context, no wrapper needed. A color class
    with an opacity suffix (`bg-x/50`) would silently give no color now; a test forbids one.
  - **The restart** is a JavaScript reload (`reloadAppAsync` from `expo`; no expo-updates). The process lives
    on: alarms and a ringing alert are not touched. The picker shows "Restarting to apply colors" for 700 ms
    first. The same palette picked again does nothing.
  - **The alert's accent** follows the saved palette (A #f2b33d, B #45c8f0, C #7ddba3); an alert already in the
    shade keeps its color.
  - **Tests:** the default, each palette and an unknown saved value (A) in `tokens.test.ts`, `boot.test.ts` and
    the Kotlin store's JUnit; the contrast table runs for A, B and C (76 pairs each at 4.5:1; lowest text3 on
    surface3: 4.59, 4.57, 4.59); `paletteVars.test.ts` compiles the real Tailwind config and renders classes
    under the wrapper and inside a Modal for all three; the picker and Gear's row (24 tests).
  - **Commits:** scaffolding `4fe9355`; the native side `036bc0c`, `f9426af`; the picker `9dd1fb9`; the theme
    core `ed36973`; the prebuild check `836693b` (the gated tip the APK is built from). Three agents in
    parallel on files that did not overlap (Fable: theme core; Opus: native; Opus: picker).
  - **On the emulator (2026-12-03):** pictures of Plan, Live cook with stand-in temps, Gear and the picker in
    each palette, `tools/device/out/alpha4-2026-12-03/`; a menu and a sheet in B. A running cook's 13 alarms
    were identical before, during and after each of four palette changes (same process id). The alert accent
    read back per palette. Start-up, because the entry file changes its order: 13 cold starts of the dev build
    with a stored Pro purchase (no Pro tag on the first screen, alarms unchanged, Live cook there) and 13
    restarts of the emulator with a cook running in the alpha.4 APK (alarms back 6 to 9 s after boot, before
    the app was opened; the cold start opened Live cook in the saved palette with Pro on), 13 of 13 each.
  - **The APK and the phone:** `release/pitplanner-dev-0.4.0-alpha.4.apk` (the `ha` worktree), SHA-256
    `3097a0374fa79740abb4ff15149ee5506a0603b72c2efa6ec0991a2c16b8c1d6`, the same file and emulator checks as
    alpha.3. On Jason's phone since 2026-12-03, 12:24 PM, installed over alpha.3 on his yes (no alarm of the app
    was registered before; the Play app's record identical before and after).
  - **Left after alpha.4:** light mode and the Mode row, the window background per palette, the role splits:
    all in alpha.5 below. Switching without a restart is dropped.
- **alpha.5, built and gated on `ha-0.4.0` (2026-12-03): light mode and the Mode row; all six sets.**
  - **What it does:** Gear's Colors sheet has a Mode row under the palettes: System (the default), Light, Dark.
    System follows the phone. The saved Mode is kept beside the palette (`pit_alarms`, key `mode`) and read at
    startup with it; a change applies by restarting, as for a palette, and only when the new Mode draws a
    scheme other than the one showing (System to Light on a light phone restarts nothing).
  - **The System-change rule:** with Mode System, a change of the phone's dark theme does nothing while the
    app is on screen. The app restarts into it the next time it comes to the foreground, and not while a
    sheet or a menu is open or a text field has focus (`src/theme/systemChange.ts`, `useSystemChange.ts`);
    then the foreground after that asks again. Seen on the emulator: a sheet left open on a tab that is not
    showing (a link moved to another tab) also holds the restart until it is closed; as built, noted.
  - **Native:** the app's night mode follows the Mode (`UiModeManager.setApplicationNightMode` on Android 12
    and up, AppCompat below), so Android's own pickers and dialogs match; the window background is the saved
    set's `bg`, so a start or a restart shows the right color behind the first frame; the status and
    navigation bar icons are dark on a light set and light on a dark one; the alert accent follows palette
    and scheme; the splash is light or dark with palette A's background (Android draws it before the app
    can choose). On Android 12 and up the phone's own setting is read from `UiModeManager` while a Mode is
    forced, because the forced Mode shows in the app's own configuration (`AppScheme.kt`).
  - **Roles added for light** (in dark each equals the token it replaces, so dark looks as in alpha.4):
    `accentText` (the accent as text, icon and border; `accent` stays for fills), `onError`, `nowLine`, the
    timeline's `laneSmoke`, `laneGriddle`, `laneOven`, `laneHold` with the labels `onLane` and `onLaneOven`.
    Kit and screens were swept onto them; `src/screens/lightRoles.test.ts` scans the screens for an accent
    used as text.
  - **Contrast:** the table runs on all six sets at 4.5:1, 0 under. Lowest: A dark 4.59, A light 4.62, B dark
    4.57, B light 4.60, C dark 4.59, C light 4.53.
  - **Commits:** groundwork `b7f41d7` (main session: the six sets, classes, variables, the Mode interface);
    native `594329b`, `700e317`, `5790d10`; theme `8513e0e`; kit `165edbd`; screens `c61ba17` and, apart,
    its Home Assistant files `bb5ed03`; picker `0cc5209`; `7baa0da`. Five agents in parallel on files that
    did not overlap (Fable: theme, native; Opus: kit, screens, picker), merged one at a time with the gate
    after each: 6 of 6 every time; Jest 2463, 2748, 2770, 2783, 2819. Home Assistant changes are in their own
    commit (`bb5ed03`), as Jason asked for the beta.4 port; three files hold both and are resolved by hand
    there (`GearScreen.tsx`, `app.config.ts`, the scan test's allow-list).
  - **On the emulator (2026-12-03, the dev build of `7baa0da`, 115%, against the stand-in server):** 36
    pictures in `tools/device/out/alpha5-2026-12-03/`, for each of `a-dark`, `a-light`, `b-dark`, `b-light`,
    `c-dark`, `c-light`: `plan-`, `live-cook-` (three live tiles), `gear-`, `picker-` (with the Mode row),
    `sheet-` and `cook-overdue-<set>-115.png` (the Cook tab four minutes or less after an overnight step
    came due); also `alert-headsup-c-dark-115.png`. A running cook's 13 alarms were identical before and
    after each of 11 palette and Mode changes and after the phone went dark and light with Mode System (the
    same process each time). The System-change rule as written above. Mode Light on a dark phone: light,
    dark bar icons, kept through cold starts. 13 cold starts of the dev build (the process killed) with a
    stored Pro purchase, a running cook, palette B: Pro on at the first screen, alarms unchanged, the Cook
    tab on the cook, 13 of 13 (`coldstart-a5.txt` in the session's scratch, numbers here).
  - **Two things that were the test's doing, not the app's:** the first System-change run failed because the
    session's script had left the picker's sheet open (the rule then waits, as designed); and a cook ended
    when a debug line was hot-reloaded into the dev build, because the dev-only test link screen
    (`app/dev/alarm.tsx`, `cook=end`) ran its effect again. Neither can happen in a release build; the debug
    line was removed.
  - **The APK and the phone:** `release/pitplanner-dev-0.4.0-alpha.5.apk` (the `ha` worktree), SHA-256
    `6900a6e327c4102f5cb6cdf8dec9258aa930dd7e0be65d1a16b4186c9a6c0dc9`; io.github.mecheng70.pitplanner.dev,
    0.4.0-alpha.5 (400005), the debug certificate, variant cooktest, not debuggable; the gate again inside
    `tools/cooktest.sh`, 6 of 6. On the emulator over alpha.4 with a cook running: its 4 alarms identical
    after the install without opening the app, the Play-ID app's record the same, the link schemes as
    before, Pro "On. Thank you.", four palette and Mode changes inside the APK (same process, alarms
    identical, the right background each time), both redirect cases with the same text and no token on the
    handshake, Disconnect and a cold start leave "Not connected". 13 restarts of the emulator
    with a cook running in the APK, palette B, Mode Light forced on a phone set to dark: the 4 alarms back
    6 to 9 s after the emulator answered and before the app was opened, the cold start on Live cook in B
    light, Pro on, 13 of 13 (`cooktest-alpha5-reboots-13.txt`). On Jason's phone since
    2026-12-03, 2:15 PM, installed over alpha.4 on his yes (no alarm of the app registered before; the Play
    app's record identical before and after; the block off 2:15:18 to 2:15:24 PM).
  - **Flagged by the agents, his to decide (none blocks):** in A light a dimmed avatar is 1.9:1 and amber
    fills sit at about 2:1 on white (fills, not text); the picker's Mode control uses the kit's Segmented
    (accent fill) where mockup 29 draws the tint; "Restarting to apply colors" sits at the sheet's bottom;
    the bar icons change at the save, about 700 ms before the restart.
  - **His phone check (Jason, 2026-12-03, about 2:20 PM): "colors, Mode, screens, cook and the test alert
    (blue in B) all good."** One fix asked: after a palette or Mode change restarts the app, come back into
    the Colors picker (see the next entry).
  - **Back into the picker after the restart (Jason's fix, 2026-12-03; `dc9799f`, an Opus agent, tests
    first):** just before its restart the picker sets a one-time flag (a key of its own, `reopenColors`,
    beside the stored `ui` state: no migration, no native change); Gear takes it as it mounts, which clears
    it, opens the picker on the saved choice and scrolls the Colors row into view by its measured place. A
    later start does not reopen it. Not set by a System-change restart, nor by a choice that restarts
    nothing; cleared again if the restart fails. On the release branch as `d5e36f8`. The gate on the release
    branch at `d5e36f8` (2:47 PM): 6 of 6, Jest 1886. **The gate on `ha-0.4.0` at `dc9799f` has not
    passed:** two runs, steps 1 to 3 pass, step 4 stops on Jest timeouts only. The first run had 12 tests
    time out with the machine at a load average of 53; the rerun had one, 2832 of 2833:
    `SmokerPicker.test.tsx`, "no unverified catalog entry carries specs into the form". By his rule the
    rerun counts. That test renders the picker once for each of the 17 unverified smokers inside one test
    with Jest's default 5 s limit; by itself the file passes (25 of 25, 9.8 s). It also timed out in 2 of
    5 gate runs on the release branch today, and neither branch's work touches it. **Closed the same day (his word: split it per
    smoker, on `ha-0.4.0`; the release branch stays as it is unless its gate times out, and the bundle's
    gate did not):** `91dc232`, 17 tests in place of one, the same checks; the gate on `ha-0.4.0` at
    `91dc232`: 6 of 6, Jest 2850 (3:44 PM). The checklist's alpha.5 record follows it (`a3b90d8`, docs).
  - **What is left in T-087 (estimate, 2026-12-03):** the points above if he wants them changed; the Pro chip's role (T-132, built, see there); the launcher
    icon question; the pictures (T-130, and T-138 for the launch build). About 1 to 2 agent sessions, 3 to
    5% of a week, the launch build (T-138) not counted.
- **Approved (Jason, 2026-12-03, after the alpha.3 install):** A light's cooler neutrals, and A's warning
  stays orange. On his yes the warm draws of mockups 22, 24, 26 and 28 and their sources were deleted and the
  cool ones (drawn as 22b to 28b) took the plain numbers. The Pro chip's own color role is T-132 (proposed).
- **A light goes cooler (Jason, 2026-12-03):** its background becomes about #f4f5f7 in place of #f6f5f2 (too
  close to Anthropic's Ivory, #FAF9F5), and its other warm greys follow; the amber stays. Ten values changed
  (the palettes file, section 1a). Contrast of A light after it: 66 text pairs, 0 under 4.5:1, lowest `ok` on
  `okContainer` and `griddle` on `griddleContainer` at 4.62. Redrawn as `docs/mockups/` 22, 24, 26 and 28
  (first as 22b to 28b beside the warm draw, until he approved).
- **The step alarm, mockups 30 and 31 (2026-12-03):** the app has no alarm screen of its own. An overnight
  step alert (10 PM to 7 AM) wakes the screen and opens the app where it was left; the mockups show the Cook
  tab at the step's time in A dark and A light, drawn from the built screen (emulator, alpha.3's code). Open
  for him (review page P14, P15): whether a ringing step wants a screen of its own (new UI, a new task), and
  whether the first minute should read "now" where the app says "1 min overdue" and "Behind". Not checked: what
  a phone with a screen lock shows first (the app does not ask to draw over the lock screen).
- **Mockups for his review (2026-12-03):** `docs/mockups/` 21 to 29: Plan, Live cook, Gear and the Cook options
  sheet in A dark and A light, and the new Colors and Mode picker in A dark with B and C Pro-tagged (a sheet
  from a new "Colors" row in Gear's App group; stacked tiles with a mini preview; Mode as System, Light,
  Dark). Review page with questions P1 to P15: https://claude.ai/artifact/X6LxTn9TgKUvkGVLoccPRx. Sources:
  `docs/mockups/source/palettes/` (plain HTML, every color a variable).
- **Jason (Wed 2026-12-02): light mode is free, follows the phone's light or dark setting, and ships in 0.4.0
  with Home Assistant.** It moves from Later ("after 0.4.0, as its own small release") to 0.4.0. Custom colors
  are Pro and come later (T-127). The job is sized again in `docs/proposals/2026-12-02-light-theme-sizing.md`
  (the counts below are from 2026-11-18).
- **Jason's answers to the sizing's questions (2026-12-02; the file's "Answers" part):** (1) follow the phone,
  plus a System / Light / Dark choice in Gear; (2) the full-screen alarm follows the theme, not always dark;
  (4) the guide and the store pictures stay dark only; (5) mockups for 4 screens first, in light: Plan, Cook,
  Gear and a sheet. Not answered yet, the reviewer's recommendations, proposed, not confirmed: (3) keep the
  icon, the splash follows only if cheap; (6) no visible change in dark when shared roles are split; (7) text
  accents use a darker orange where the 4.5:1 contrast test needs it, filled buttons may keep the ember; (8)
  start after 0.3.2 merges and after the 4 mockups are answered. The choice's labels: item 4 below was drafted
  as "Follow the phone, Dark, Light"; his words today are "System / Light / Dark"; the Gear mockup settles it.
- **Status:** todo, 0.4.0 (Jason, 2026-12-02). Next: his OK on the A dark and A light mockups and the picker
  (2026-12-03), and on the palettes file's fixes; no code beyond the A dark preview before that, and not before
  0.3.2 merges (proposed). Was: backlog, not before 0.4.0 ships.
- **Jason (Wed 2026-11-18): backlog, mockups first.** Asked as a report only; nothing built.
- **Version, decided by Jason the same evening: "after 0.4.0, as its own small release."**
- **What the code looks like today (counted 2026-11-18, tests left out):** the colours are in one shared
  palette, not typed into the screens. `src/theme/tokens.ts` holds all 33 hex values (33 distinct) and two
  `rgba()` scrims; no other file in `src/` or `app/` has a hex colour. `tailwind.config.js` builds the
  NativeWind classes from that file and `src/theme/navTheme.ts` reads it. The app is dark only by design:
  no file uses a `dark:` class, and `app.config.ts` sets `userInterfaceStyle: 'dark'`.
- **What a light theme has to change:**
  1. **Design first:** a light value for each of the 33 colours and the lane and status colours, with
     contrast checked, and light mockups of the main screens for his approval (the 20 mockups and their 21
     sources are dark).
  2. **The palette becomes two palettes.** Classes can switch without touching the 28 screens and
     components that use `className`, if Tailwind's colours become variables set once at the root by scheme.
  3. **Direct uses switch at their call sites:** 22 files import the tokens and use a colour directly 79
     times (icons, the lane chart, ripples, borders). Those values are fixed when the file loads, so each
     use moves to a hook. Mechanical, but every one is touched.
  4. **The setting:** Gear, App group: Follow the phone, Dark, Light. New UI, so a mockup and his wording;
     stored with the other settings (no schema change expected, to confirm).
  5. **Outside React:** `userInterfaceStyle` to automatic (a native config change, so a new build), the
     splash and window background, the navigation theme, the status and navigation bar icons. The alert's
     accent colour in Kotlin can stay.
  6. **Checks:** `tokens.test.ts` (it pins the dark values to the 0.2.0 kit), the device rig's fit and
     fidelity checks at 115% and 130% in both themes, and the user guide pictures.
- **Rough size (the main session's estimate, not measured):** about four working sessions: one for the
  palette and mockups with his review, one or two for the palette, variables and the 79 call sites, one for
  the setting and the native side, one for the device pass in both themes. Most of the risk is in the
  design and the device checks, not the code.
- **Files (when built):** `src/theme/tokens.ts`, `tailwind.config.js`, `src/theme/navTheme.ts`, a new theme
  hook, the 22 files that use a colour directly, `app.config.ts`, Gear's App group, SPEC, mockups.

### T-088 A smoker conflict made mid-cook by Not yet: the banner offers a fix
- **Jason (Mon 2026-11-23): the banner offers both fixes:** pull the first food early into its hold, or
  turn the smoker up later. Mockup first, with Claude's draft wording.
- **Jason (Thu 2026-11-19): 0.3.1 backlog. Wording comes later.**
- **Status:** todo, 0.3.2 (moved from 0.3.1 by Jason, 2026-11-30: right after launch): a mockup for Jason next (both fixes), then build.
- **What was seen** (the emulator Not yet check after merge 1, 2026-11-19, the mockup cook): "Not yet, check
  again in 30 min" on Check the brisket moved the brisket's pull from 12:55 to 1:25 PM, past the wings'
  Turn the smoker up to 400F at 1:20 PM. Live cook showed "Smoker conflict: brisket at 225F and chicken
  wings at 400F at the same time." with OK only (SPEC section 5, T-069). The banner names the conflict but
  offers no fix.
- **Wanted:** the banner offers a way out: pull the first food early into its hold, or turn the smoker up
  later.

### T-089 Remove the brine options that change nothing
- **Jason (Mon 2026-11-23): remove all.** The two options leave Food details and the engine's brine prep
  entries go too (data and engine tests change with them). Saved plans, shared plan files and saved cooks
  that carry a brine choice still load; the choice is ignored.
- **Jason (Thu 2026-11-19): 0.3.1. For 0.3.0 the options stay as they are, and the release notes' Cook list
  says "Brine options don't change the plan. They'll be removed in the next update."**
- **Corrected by Jason the same morning: no brine or prep reminders are planned. Prep stays out of the app.**
  (This task first read "prep and brine reminders"; that was wrong.)
- **Status:** done, merged Mon 2026-11-30 (`4e08f3f`; built by an Opus agent on 2026-11-23, `7cbefe3`); in
  0.3.1-beta.3. The gate passed after the merge. At merge: `tools/device/run.sh` no longer expects "Prep" on
  chicken Food details; the stale `drybrine` and `brine` keys are out of `app/dev/alarm.tsx`,
  `app/dev/plan.tsx` and `tools/device/locked-reboot.sh` (kept in `tools/device/upgrade020.sh`: that line
  writes 0.2.0's own data, where the option was real, so the upgrade test still loads a plan with a brine
  choice); `docs/mockups/README.md` says mockup 10's Prep row is gone from the app (a new PNG is Jason's
  call); the release notes line is in the draft `docs/release-notes/0.3.1-beta.3.md`. Seen on the
  emulator 2026-11-30: the rig's `food-details` passes at 115% and 130%.
- **Built (2026-11-23):** the `brine` and `drybrine` options are gone from `foods.json`, with a choice's `prep`
  (`RuleChoice.prep`). The method-level `prep` stays: brisket, tri-tip, ribs, pork butt, breasts and turkey
  still use it (silent "Prep the ..." entries). Old data: a draft, a shared file, a running cook and a saved
  cook with a brine choice all load; the engine ignores the key; Food details drops it on Save. Found and fixed
  on the way: an option value the rules do not have (`wrap: 'saran'`) crashed `buildPlan` and `rateFor`; now
  it reads as the default (test first). "Use for future" saved the item from before the edit. Engine 257, Jest
  1008, gate self-test 159 in the worktree.
- **At merge (main session):** `tools/device/run.sh` ~line 873 still expects "Prep" on chicken Food details
  (it was the brine row's label): take it out. Mockup 10 (`docs/mockups/10-chicken-details.png`, source
  `Chicken.dc.html`) still shows the Prep row: Jason's call whether it gets a note or a new PNG. Stale
  `drybrine`/`brine` keys in `app/dev/alarm.tsx`, `app/dev/plan.tsx`, `tools/device/locked-reboot.sh`,
  `tools/device/upgrade020.sh` are harmless (ignored); tidy them. `docs/after-readout-checklist.md` brine item:
  mark done. Release notes line: "Brine options are gone. 'Wet brine 1-2 hr' on chicken breasts and 'Dry
  brine ahead' on wings changed no time, step or alert. Plans, shared plans and saved cooks that used them
  still open." 
- **What is there today** (read 2026-11-18; `docs/after-readout-checklist.md`, the brine item): "Dry brine
  ahead" on wings and "Wet brine 1-2 hr" on chicken breasts each only add a prep entry to the engine's plan
  ("Dry brine the wings." 8 hours before they go on, "Brine the chicken breasts." 150 minutes before). A
  prep entry has no alarm and the app lists only steps that ring, so no time, step or alert changes with
  the choice.
- **The task:** take the two options out of Food details. To settle with him before the build: what happens
  to a saved plan, a shared plan file or a saved cook that carries one of the options, and whether the
  engine's prep entries go as well (data and engine tests change with them).

### T-090 Request a catalog addition: "Send this model to the developer"
- **Jason (Mon 2026-11-23):** hand-entered smokers show at the top of Pick your smoker, marked as the
  user's own, so they can be picked again. "Send this model to the developer" is offered once right after
  a hand-entered cooker is saved, and kept as a row on that cooker in Gear. Smokers, griddles and ovens
  can all be sent. Mockup first, with Claude's draft wording.
- **Jason (Thu 2026-11-19): backlog, 0.5.0. Mockup first.**
- **Status:** backlog, 0.5.0. Answers from Jason 2026-11-23 (below); a mockup next.
- **What:** after a user saves a smoker or other cooker entered by hand ("Not listed? Enter it yourself"),
  offer "Send this model to the developer". It opens the share sheet through `openShareSheet`
  (`src/platform/shareFile.ts`) with only that cooker's fields: brand and model as typed, type, min and max
  temp, temp step, hopper, grate. Nothing else from the phone goes into it.
- **Open questions for Jason:** the button wording; whether to offer it once or keep it in Gear; whether it
  covers griddles and ovens too.
- **New question (Jason, 2026-11-19, from his phone pass on beta.3):** a hand-entered smoker does not appear
  in Pick your smoker afterward (he saved one named "fake", then switched back to his Pit Boss). Should it,
  and how does that tie to sending it to the developer? Read the code first; no work now.

### T-091 Public roadmap on GitHub, after 0.3.0 ships (Jason, 2026-11-19)
- **Jason (Mon 2026-11-23): top of `docs/ROADMAP.md`;** the README links to it in one line. The content
  below changes with his 2026-11-23 decisions: "Plan changes during a cook update the cook" moves from Later
  to 0.5.0 (T-107).
- **Status:** todo, docs only. Jason 2026-11-23: the timeline goes at the top of `docs/ROADMAP.md`.
- **What:** a Mermaid timeline at the top of `docs/ROADMAP.md` (or the README; Jason picks) showing order,
  not dates, with only the next release dated.
- **Content as agreed, word for word:**
  - 0.3.0: Alarms that ring after a restart; Done and +15 min right from the alert; Turkey; Pick your
    smoker's temp steps.
  - 0.3.x: Share a plan between two phones; Celsius smokers done right; Smaller download; Fixes for large
    font sizes; Better cook rates from late taps.
  - 0.4.0: Connect to Home Assistant; Live probe temps on the Cook screen; A probe for each food; Light theme
    that follows your phone. (Jason, 2026-12-02: moved here from its own "Next" line.)
  - 0.5.0: Fish (salmon, sea bass, catfish); Chef iQ probes over Bluetooth, no Home Assistant needed; Pick
    your own cookers when you open a shared plan; Ask for your smoker to be added.
  - Later: Plan changes during a cook update the cook; Home Assistant automations; Low and slow for tough
    cuts; Your own food names; Full screen timeline; Restore your data on a new phone.
- **Left off on purpose:** brine, app-closed alert taps (T-078) until its spike, iPhone.

### T-092 StartCook's double-tap tests await properly
- **Jason (Thu 2026-11-19): 0.3.1.** Tests only.
- **Status:** backlog, 0.3.1.
- **What:** `src/screens/plan/StartCook.test.tsx` prints "You seem to have overlapping act() calls" six
  times (the suite passes): three from "two quick taps start one cook and set the alarms once" (the two
  presses at lines 119 and 120) and three from the last part of "after a cook has ended, Start cook starts
  the next one without the app being restarted" (lines 107 and 108). Both fire `fireEvent.press(start)`
  twice inside one `act` without awaiting either; in the test library used (14.1.0) each press is its own
  async `act`. Not new: written 2026-11-15 (`663357a`) and 2026-11-17 (`d2fdccc`), before the beta.3 merges.
- **The task:** make the two tests await properly without weakening what they check: the second tap must
  still land before the first start has finished, so they keep proving one cook and one alarm set. See
  each fail first with the guard taken out.

### T-093 The gate counts console.error lines and shows the count with the totals
- **Jason (Thu 2026-11-19): 0.3.1.** Tooling only.
- **Status:** backlog, 0.3.1.
- **Why:** when the gate's output is captured to a file, console output from passing suites is not in it,
  so warnings like the act() messages of T-092 are never read (the main session's 11 gate logs of
  2026-11-19 held none; Jason's terminal showed them during the beta.3 build's gate).
- **The task:** `npm run check` counts the `console.error` lines across all suites and reports the count
  with the totals, in the terminal and in a captured log alike. A count, not a failure.
- **Known flake to watch (Jason, 2026-11-30): Jest timeouts in the gate under load.** The first gate run of
  2026-11-30 failed step 4 with 12 failures out of 1021, each "Exceeded timeout of 5000 ms for a test": the
  first test of 12 screen suites (DebugScreen, alertActions, PlanScreen, StartCook, FinishScreen, CookScreen,
  HistoryScreen, GearScreen, GearData, PlanTab, CookOptions, CookerSheets), suites taking 11 to 27 s, load
  average 13 on Jason's desktop (Chrome, FreeCAD and Teams open), a Jest cache a week cold. The second run,
  with no test changed, passed all six steps, and so did every later run that day. Seen once before:
  DASH-7, 2026-11-23 (13 timeouts at load 18; Jest alone then passed). What to do when it shows: check
  `uptime` and the failing tests' names; if every failure is a 5000 ms timeout on a suite's first test, run
  the whole gate again and say so in the report. Never raise a timeout or skip a test to get a pass. If it
  shows with the machine idle, or on any other test, it is a real failure. Not fixed; no change made.

### T-094 See T-074's alert and label wording on a device
- **Carried from 0.3.0 (Jason, 2026-11-19): 0.3.1.** T-074 shipped merged and gated, not seen on a device.
- **Status:** backlog, 0.3.1.
- **The task:** on the emulator's release build (and his phone if he wants), see what T-074 changed: the
  Serve alert ("Time to serve" with the menu), the stepper labels, and the Earlier and Later shift buttons;
  pictures for him.

### T-095 See T-079 on a device: a lock-screen tap is never lost from the queue
- **Carried from 0.3.0 (Jason, 2026-11-19): 0.3.1.** T-079 shipped merged and gated (`361159a`), not seen
  on a device.
- **Status:** backlog, 0.3.1. Goes well with T-086 (rig tests) and T-078 (taps with the app closed).

### T-096 Jason's look at the two re-shot Live cook pictures (T-081)
- **Jason (Mon 2026-11-23, review page):** both pictures fine.
- **Jason (Mon 2026-11-23):** Claude puts these and T-097's pictures on one private review page.
- **Carried from 0.3.0 (Jason, 2026-11-19): 0.3.1.** `docs/fidelity/rn-12-live-warned.png` and
  `rn-12-live-conflict.png`: the header line, the banner's line break, the wings pull wording.
- **Status:** done (Jason looked 2026-11-23: fine).

### T-097 Jason's look at the tri-tip "Smoke, then sear on the smoker" pictures (T-075)
- **Jason (Mon 2026-11-23, review page):** fine, except the Cook tab lanes (`t075-lanes-climb.png`): the time already past (6a to about 2p) takes most of the chart and what is left is hard to see. That is T-108.
- **Jason (Mon 2026-11-23):** Claude finds the pictures and puts them on the review page with T-096's.
- **Carried from 0.3.0 (Jason, 2026-11-19): 0.3.1.** Seen on the emulator at 115%; the pictures were in his
  stacked review and not answered.
- **Status:** done (Jason looked 2026-11-23). Picture 5, the lanes, is T-108.

### T-098 A picture of the "Serve moved" notice, and Jason's look (T-076)
- **Carried from 0.3.0 (Jason, 2026-11-19): 0.3.1.** The notice was read on the emulator ("Serve moved to
  10:30 AM. The other foods moved with it."); no picture was taken.
- **Status:** backlog, 0.3.1.

### T-099 User guide: the open wording, and the alarm ring log in section 11 (T-066)
- **Jason (Mon 2026-11-23): Claude drafts all the fixes** (the T-066 findings, the ring log in section 11,
  the permission count "a few" in the guide and mockup 03's source text, the repeated "Not listed?" line,
  and the T-084 line once built); he reviews one diff.
- **Jason (Mon 2026-11-30, afternoon): the three open questions, final.** (1) End cook's subtitle in the
  app becomes "Save or discard this cook" (today: "Save to history or discard. Turns off all alerts.",
  `src/screens/cook/CookOptions.tsx`; a screen test failing first; in 0.3.1-beta.3, with T-116). (2)
  INSTALL's Setup line becomes "turn on Griddle, and Oven for holding food, if you have them", written in
  the Play rewrite of INSTALL (T-116). (3) Guide section 6's Smoker line becomes "Smoker: your model (opens
  the picker from Setup) and your temp step. Save smoker.": done 2026-11-30.
- **Jason (Mon 2026-11-23, on the review page):** (1) "The alert on your lock screen" picture
  (`docs/guide/lock-screen-alert.png`, shot 2026-11-18, a 1080x992 crop) is old: re-shoot it from the
  0.3.1-beta.2 build (the T-105 alert) on the emulator, full screen like the others, status bar cropped. (2)
  Every guide picture the same width and in proportion: all are 1080 px wide; six are plain Markdown images
  that show at full size (`fidelity/rn-03-setup-alerts.png`, `rn-12-live-warned.png`, `rn-13-cook-options.png`,
  `rn-15-cook-finished-rate.png`, `rn-18-griddle.png`, and the lock-screen one is `<img>` but short). Make
  all of them `<img ... width="320">` with the height left to the picture. Done on top of the T-099 branch
  once it is merged.
- **(1) done Mon 2026-11-30, 10:33 AM:** `docs/guide/lock-screen-alert.png` re-shot from the 0.3.1-beta.2
  release APK on the emulator `pitplanner` (Android 16, 115%): the emulator locked, the screen on, the clock
  (10:33, Mon, Nov 30) and under it a real step alert, "Brisket: Brisket on the smoker, unwr..." (Android
  cuts the line on the lock screen). 1080x2248 like the other guide pictures, status bar cropped, shown 320
  wide. The alt text and the screenshot note now say what it shows. A first take (the alert expanded, which
  on Android 16 opens the panel with the quick settings tiles, no clock) was turned down by Jason the same
  day and is not used. The picture shows the alert closed, so Done and +15 min are not in it; under it the
  guide now says "Tap the arrow on the alert to show Done and +15 min." (Jason's words, 2026-11-30).
- **Carried from 0.3.0 (Jason, 2026-11-19): 0.3.1.** The open wording findings are under T-066. Section 11
  says nothing about the alarm ring log on the debug screen (his call: leave for 0.3.1). The guide also
  says twice, a paragraph apart, to use "Not listed? Enter it yourself" for a smoker that is not listed.
- **Added by Jason, 2026-11-20 (after T-102): the count of permissions.** Setup step 3 now says "Android
  needs a few permissions for that." (a fourth row, Full-screen alerts, shows while Android has them off).
  Two places still say three and are fixed here, with the guide wording:
  - `docs/USER-GUIDE.md`, section on alerts: "Android only allows that if you say yes to three things."
    (line 62). The same count is in the lines around it: the screenshot note and picture text for Setup
    step 3 ("three rows", "the three permission rows", lines 57 and 59), the picture text for the Alerts
    may not ring sheet (line 174), and section 10, "The three rows are ..." (line 402).
  - Mockup 03's source, `docs/mockups/source/Perms.dc.html` (line 21): "Android needs three permissions
    for that." The mockup's PNG in `docs/mockups/` shows the same sentence.
- **Status:** in progress, 0.3.1. The 23 guide fixes are merged (Jason's OK, 2026-11-23) and every picture is 320 wide.
  Left: re-shoot "The alert on your lock screen" from the beta.2 release build; Jason's three small questions
  (End cook's subtitle in the app, the INSTALL Oven line, guide section 6's Smoker line).

### T-100 Device rig fixes: the 2026-11-17 pass, the button rule, the locked-reboot guard
- **Carried from 0.3.0 (the after-readout checklist's rig items): 0.3.1.** No app change.
- **Status:** in part, 0.3.1 (Mon 2026-11-30, main session, with 0.3.1-beta.3's device checks). T-086 waits
  on the rest. Done: `gear` reads Alerts after the scroll at 130%; `setup`'s test alert and
  `cook-finished`'s Keep are scrolled clear of the pinned buttons before the tap (`70e1aab`; all three pass
  at 115% and 130%); the locked-reboot plan's serve is 65 to 70 minutes out, so its first step is always
  inside the 20 minute guard, and the comment says so. Still to do: the legacy-import fixture's date, the
  MediaStore wait for `shared` and `shared-soon`, the button rule.
- **What:** date the legacy-import fixture's running cook from the clock; wait for the MediaStore row before
  opening a pushed plan file (`shared`, `shared-soon`); scroll to Alerts in `gear` at 130%; scroll a button
  clear of the pinned footer before tapping it (`setup`'s test alert, `cook-finished`'s Keep); then rerun
  those five at 115% and 130%. Jason's rig rule: a tapped button is inside the screen and at least a
  quarter of the screen wide (for the three confirm sheets first, then every tapped button). The
  locked-reboot test's 20 minute guard stops about 3 starts in 10: bring serve nearer or move the guard to
  22 minutes, and correct the comment. Seen again on 2026-11-19: `setup` and `gear` fail at 130% on these
  rig faults, and pass at 115%.

### T-101 Device test: update the release app with a cook running
- **Carried from 0.3.0 (Jason, 2026-11-17; the after-readout checklist): 0.3.1.**
- **Status:** backlog, 0.3.1.
- **What:** install a newer release APK over a running cook and read `dumpsys alarm` without opening the
  app: every alarm still to come is registered again (`RestoreReceiver` on `MY_PACKAGE_REPLACED`). Also the
  0.2.0 window: install over a running 0.2.0 cook, do not open the app, and a step must ring before the
  first open; that ring has never been run.

### T-102 Google Play readiness: the battery permission out, full-screen in the alerts check, a bundle from release.sh
- **Jason (Fri 2026-11-20): first in the 0.3.1 order.** Play Console is set up (app
  `io.github.mecheng70.pitplanner`, US only, a closed test next). A `./gradlew bundleRelease` run by hand on
  2026-11-20 built fine; its merged manifest held three restricted permissions, all from
  `modules/pit-alarms`: `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, `USE_EXACT_ALARM` (with
  `SCHEDULE_EXACT_ALARM` up to API 32) and `USE_FULL_SCREEN_INTENT`.
- **Status:** done (2026-11-20). Shipped as 0.3.1-beta.1: tag `v0.3.1-beta.1` on `87cce25`, the APK
  published on GitHub as a prerelease on his yes
  (https://github.com/MechEng70/pitplanner/releases/tag/v0.3.1-beta.1, SHA-256
  `8cd827048f430c4a17f05dc0f60e1c179ead87c3d42890b5204de69246a591f9`). The bundle, built by him from the
  same commit, is `release/pitplanner-0.3.1-beta.1.aab` (SHA-256
  `cb18b34cc75eca2237be9d8373f63ed10b5efb6eb8e0dd62aabad6ab1a258f9a`) with its mapping file. He uploaded it
  the same day: on Play's closed track, submitted for review at about 12:30 PM (15 changes). Google approved
  it for the closed track and it is live (Jason, 2026-11-21; recorded 2026-11-30). Play's portrait warning
  was acknowledged and goes to beta.2 (T-104).
- **What passed:** the gate (engine 253, gate self-test 159, Jest 1002 in 86 suites, Kotlin 127, Semgrep
  and Snyk clean); the rig's `alarm` and `gear` at 115%; the locked-reboot test on the release APK, 6 of 6;
  his look at the pictures (`tools/device/out/t102-alerts-115-2026-11-20/`); his own check of the battery
  path on his OnePlus. The rig's `setup` fails at 115% with the final battery text: "Send a test alert in
  10 sec" sits under the pinned footer (button top 2057 px, footer top 2088 px) and the rig's tap hits
  Finish setup. His call: fine for beta.1, it is the known 0.3.1 footer item (ROADMAP, "Buttons hidden
  under the pinned footer"; T-100 for the rig). No migration changed, so no upgrade test was run.
- **His decisions (2026-11-20; 1 and 3 as he changed them the same morning, after the first look):**
  1. `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` is removed: Play allows it for a few app types only. Allow on
     "No battery limits" opens Pit Planner's own App info (`Settings.ACTION_APPLICATION_DETAILS_SETTINGS`
     with the app's package; needs no permission) in place of the one-tap question. First asked for:
     Android's list of apps (`ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`); changed to App info. The check
     itself stays (`isIgnoringBatteryOptimizations` needs no permission). The row's text while off, his
     words, final: "Tap Allow, open the app's battery setting and pick no restrictions (Unrestricted or
     Allow background activity, depending on your phone)". While on it stays "Keeps overnight alerts from
     being delayed". How it got there: the Android 15 and Android 16 emulators show App info, "App battery
     usage", "Allow background usage", "Unrestricted" (pictures:
     `tools/device/out/t102-alerts-115-2026-11-20/`), and the text first named those taps; his own check
     on his OnePlus (CPH2583, OxygenOS, Android 16) the same morning found other names: App info, "Battery
     usage", the "Power consumption control" list, "Allow background activity" ("No restrictions on any
     background activity"), with no switch on that screen. SPEC section 3 has both paths.
  2. `USE_EXACT_ALARM`, and `SCHEDULE_EXACT_ALARM` up to API 32, stay exactly as they are.
  3. `USE_FULL_SCREEN_INTENT` stays. The check was already there (`Notifications.canFullScreen`: on API 34
     and up `NotificationManager.canUseFullScreenIntent()`; `status().fullScreen`), and so was the row
     "Full-screen alerts" with Allow, which opens `ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT` for the app.
     His call: the row only, as it was. Full-screen off is not a fault: no banner on Live cook, Start cook
     is not stopped. New: when it is the only thing off, Gear's Alerts row reads "Ready (full-screen alerts
     off)" in the usual color, not "Needs a fix". With full-screen denied an alert still posts as a
     high-priority notification (`Notifications.kt`, `show`; `FullScreenTest.kt`).
  4. `tools/release.sh --bundle`: the same pipeline, checks and signing with `bundleRelease`; writes
     `release/pitplanner-<version>.aab`, copies `mapping.txt` to `release/pitplanner-<version>-mapping.txt`
     and prints the SHA-256. `--verify` works on an `.aab`. The APK path is unchanged. `docs/RELEASING.md`
     says how.
- **His look (2026-11-20, the Android 16 release-build pictures at 115%): passes.** One fix from it: Setup
  step 3's intro says "Android needs a few permissions for that." (it said "three"; a fourth row, Full-screen
  alerts, shows while Android has them off, as on a Play install that Play has not accepted as an alarm
  app). Mockup 03's text still says three. The "Alerts late or missing?" line stays as it is.
- **Tests:** the full gate; Kotlin tests for the new checks; the rig's `alarm` test; the locked-reboot test
  on the emulator with the release build. The phone is not used.
- **Jason's phone (2026-11-20): done by him, by hand.** The battery path on his OnePlus; the names differ
  (decision 1 above) and the row's text was changed to cover both. Not checked on his phone: Allow opening
  App info from the app itself, since 0.3.1-beta.1 is not on it.

### T-103 Alerts survive "Manage app if unused" (Android app hibernation)
- **Jason (Fri 2026-11-20): 0.3.x backlog, right after T-102. Not in 0.3.1-beta.1. Not built.**
- **Status:** backlog, 0.3.x. Step 1 (the spike) first; report before building anything.
- **Why:** his OnePlus shows "Manage app if unused" on by default, and so do the emulators (Android 15 and
  16: App info, "Unused app settings", "Manage app if unused: Remove permissions, delete temporary files,
  stop notifications, and archive the app"). A smoker app often sits unused all winter. If Android removes
  its permissions or archives it, the first spring cook's alarms may not ring.
- **Step 1, a spike:** find out whether alarms firing (`setAlarmClock`, the receivers) or the notifications
  count as use, or only opening the app does. Check Android's docs and test on the emulator. Report before
  building anything.
- **Step 2, only if it is needed:** a row in the Alerts sheet ("Keep permissions if unused" or similar;
  the wording is his) with a button to the setting. Use androidx
  `PackageManagerCompat.getUnusedAppRestrictionsStatus` and
  `IntentCompat.createManageUnusedAppRestrictionsIntent`. Treat it like full-screen alerts: a row only, no
  banner, Start cook not stopped. It is new UI: a SPEC line and a mockup for him first.
- **Added by Jason the same day: a permission that was on and is now off.** Store the last-known state of
  each alert permission (notifications, exact alarms, battery, full-screen). On app open, if one that was
  on is now off, show a one-time message with the fix buttons. The wording is his; his draft: "Android
  turned off some permissions while Pit Planner wasn't used. Turn them back on so alerts ring." It covers
  hibernation and anything else that turns them off. New UI: a mockup and a SPEC line first. Still 0.3.x,
  not in beta.1.

### T-104 Google Play: portrait is not a required feature
- **Jason (Fri 2026-11-20): 0.3.1, small. Not to be built until after Tuesday 2026-11-24.** Goes into
  0.3.1-beta.2, with T-105 (Jason, 2026-11-23).
- **Status:** done, in 0.3.1-beta.2 (with T-105). Built Mon 2026-11-30, main session:
  `plugins/portraitNotRequired.ts` (pure) and `plugins/withPortraitNotRequired.ts`, applied last in
  `app.config.ts`. Tests failing first: `plugins/portraitNotRequired.test.ts` (5) and one in
  `tools/manifest.test.mjs` (both variants hold the line with `required="false"`, the activity still
  portrait). Gate passed (engine 253, gate self-test 166, Jest 1021, Kotlin 167, Semgrep and Snyk clean)
  on the second run; the first failed on 12 Jest timeouts at load 13 with a cold cache, no test changed.
  The `aapt2 dump badging` result on the built bundle is in HANDOFF, "Restart, thirty-first session".
- **On Play (Jason, 2026-11-30):** with 0.3.1-beta.2 uploaded to the closed track, Play counted 7 more
  tablets, 2 TVs and 18 car devices as supported, and none lost.
- **Why:** Play Console warns that `android.hardware.screen.portrait` is a required feature, which keeps the
  app from landscape-only devices. It comes from `orientation: 'portrait'` in `app.config.ts`: the activity
  gets `android:screenOrientation="portrait"`, and Play reads a required feature out of that. The merged
  manifest holds no `uses-feature` line for it today (0.3.1-beta.1's manifest merger report has none).
- **The task:** add `<uses-feature android:name="android.hardware.screen.portrait"
  android:required="false"/>` to the app manifest through a config plugin in `plugins/` (applied in
  `app.config.ts`, like the others). The app stays portrait: `orientation: 'portrait'` does not change.
- **Tests:** a regression test, written failing first: the plugin's own test (as
  `plugins/fontScaleConfigChange.test.ts`), and in `tools/manifest.test.mjs` that both variants' manifests
  hold the line with `required="false"` and the activity is still portrait. After the bundle is built,
  `aapt2 dump badging` on it must not list the feature as required.

### T-105 Step alerts ring out loud on OxygenOS: our own tone, a repeating buzz, a ringing service
- **Jason (Sat 2026-11-21): approved, with a 1 minute ring.** Found by a read-only phone check the same day
  (he allowed adb reads for it). Not built.
- **Jason (Mon 2026-11-23): it goes into 0.3.1-beta.2, the next build, alongside T-104. Not "after the 14
  days".** The same day he changed the volume to alarm volume, with a low-volume check (decision B below,
  which replaces A of 2026-11-21).
- **Status:** in progress, 0.3.1-beta.2 (with T-104). T-105a merged (`bbdf694`), T-105b built (`ed17e31`), the gate
  passed, the emulator checks passed on the dev build (2026-11-23: rig `alarm`, `gear`, `cook` at 115%; the
  ring service starts, holds the foreground about a minute and stops at the cap, `steps_v2`, no crash);
  snackbar pictures on the review page: fine, no changes (Jason, 2026-11-30). 0.3.1-beta.2 built 2026-11-30
  (APK and bundle) and checked on the emulator with the release APK: the upgrade from beta.1 (data kept,
  `steps_v1` deleted on first open, `steps_v2` made silent), a test alert (ring service in the foreground,
  type `systemExempted`, 60 s, then stopped; the alert stayed), a real step on the locked emulator (Done
  from the lock screen ends the ring and the repeat), and the locked-reboot test. Results: HANDOFF,
  "Restart, thirty-first session". Jason's phone check: done 2026-11-30, the tone loops and the buzz repeats,
  also on silent and Do Not Disturb ("Phone check done" below). Uploaded to Play's closed track by Jason and
  in Google's review since 2026-11-30, about 10:35 AM (no GitHub prerelease: Jason, 2026-11-30). The
  foreground service declaration was not asked for at upload; if Google asks, the text is in RELEASING 3c
  and the video link is there too. Approved by Google and published on the closed track 2026-11-30 (Jason).
- **Why:** on his OnePlus CPH2583 (OxygenOS, Android 16, 0.3.1-beta.1 from Play) step alerts make no sound
  and buzz once. Seen on a real step (11:20) and on two test alerts (11:36 locked, 11:37 unlocked); Jason
  heard nothing and felt one buzz each time. Bee Timer, on the same phone, had the same three faults and the
  same fix worked there.
  1. **No sound.** Channel `steps_v1` plays `RingtoneManager.getDefaultUri(TYPE_ALARM)`
     (`content://settings/system/alarm_alert`). On his phone `settings get system alarm_alert` is `null`.
     SystemUI logged `RingtonePlayer: play uri=content://settings/system/alarm_alert ... looping=false`,
     then `MediaPlayer: Error setting data source via ContentResolver ... FileNotFoundException: open failed:
     ENOENT`. `dumpsys audio`: the player (USAGE_ALARM) was created and released 8 to 22 ms later, never
     `event:started`. 0.2.0 had the same channel sound.
  2. **One buzz.** The channel's pattern `[0, 600, 300, 600, 300, 600]` is replaced by OxygenOS:
     `VibratorManagerServiceExtImpl: ... OplusVibrationEffectSegment{mEffectId=399} ... repeat=-1 ...
     mUsage=NOTIFICATION ... reason=Notification (io.github.mecheng70.pitplanner 10419)`.
  3. **Alarm volume.** Even with a tone, the channel plays on USAGE_ALARM, so it follows the alarm volume
     (speaker 4 of 16 on 2026-11-21), which Jason keeps low. Hidden today by fault 1. Decision B
     (2026-11-23) keeps the alarm volume and warns when it is low (below).
  Today a step alert is one notification sound (not looped, no FLAG_INSISTENT), one channel vibration, no
  service, and a re-post every 10 min (6 repeats, then "Cook needs you"). Test alerts post once.
- **The fix (the Bee Timer pattern):**
  - A foreground service that runs only while a step rings, type `systemExempted` (allowed for apps with
    `USE_EXACT_ALARM`), started from `AlarmReceiver` (FIRE, NAG, a +15 min ring and a missed step on
    restore). `directBootAware`, not exported. It stops on Done, +15 min, opening the app on the step,
    swiping the alert away, end of cook, and after 1 minute (Jason, 2026-11-21; the 10-minute repeats stay as
    they are).
  - Sound: `MediaPlayer` looping a tone bundled in `res/raw` (a free-licensed tone, source and licence noted
    in the repo). The system alarm tone is used only if `alarm_alert` is set and the player actually starts;
    otherwise the bundled tone (two 880 Hz beeps, generated, as Bee Timer's `alarm_beep.wav`, so no
    licence question; how it was made noted in the repo). Played at `USAGE_ALARM`, so it follows the alarm
    volume and rings in silent mode and Do Not Disturb (decision below).
  - Vibration: a repeating waveform from the service's `Vibrator`, with alarm usage
    (`VibrationAttributes.USAGE_ALARM` on API 33+), so it keeps going in vibrate and silent mode and is not
    swapped for OxygenOS's single notification effect.
  - A new channel `steps_v2`: high importance, no sound, no vibration; it carries the text, Done / +15 min
    and the full-screen intent. `steps_v1` is deleted on upgrade (channel settings cannot be changed in place).
  - The ring log (T-068) records which tone started (bundled, system, none) for each ring.
  - Low alarm volume (Jason, 2026-11-23, as Bee Timer): on Start cook, if the alarm volume is under 50% of
    its maximum (muted counts), a snackbar at the bottom reads "Alarm volume is low" with **Raise**, for
    about 6 seconds, once per cook start. Raise opens the phone's sound settings
    (`Settings.ACTION_SOUND_SETTINGS`). Coming back from the settings shows nothing; Start cook is never
    blocked. `pit-alarms` gets `getAlarmVolume()` (`{ volume, max }` of `STREAM_ALARM`) and
    `openSoundSettings()`, used through `src/platform/`; the check itself is a pure function in `src/lib/`.
    New UI: there is no snackbar in the app or the mockups yet. Its wording and place are Jason's
    (2026-11-23); its look (theme tokens, the bottom of Live cook) is shown to him at 115% and 130% before
    the release.
  - Manifest: `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SYSTEM_EXEMPTED`, the service. TECH-DESIGN's
    permission row and SPEC section 6 updated.
  - **Google Play (checked 2026-11-23).** Apps targeting Android 14 and up declare each foreground service
    type in Play Console, Policy > App content > Foreground service permissions: per type, the use case, a
    description of the feature, the user impact if the system defers or interrupts it, and a video link
    (developer.android.com, "Foreground service types"; Play Console help 13392821). `systemExempted` is
    allowed for apps holding `USE_EXACT_ALARM` (same page), but Google calls it "reserved for system
    applications and specific system integrations", and Play's help page could not be read in full, so
    whether it asks for a video for this type is not confirmed. Plan: fill in the declaration with a short
    screen video of a test alert ringing, before the bundle is published. Risk: review could question the
    type for an alarm app; the fallbacks are `mediaPlayback` or `specialUse`, each a new build.
  - **`shortService` evaluated and not used (Jason asked, 2026-11-23).** It would start from the alarm fire
    (setAlarmClock gives a 10 s FGS-start allowlist), the Done / +15 min buttons and LOCKED_BOOT_COMPLETED,
    and needs no type permission. Limit: 3 minutes from `startForeground`, then `onTimeout`, and an ANR if
    the service is not stopped; a new `startForeground` extends it only while the app may start a service.
    It fails one trigger: from Android 15, at target 35 and up, AOSP's BOOT_COMPLETED allowlist
    (`ActivityManagerConstants.DEFAULT_FGS_BOOT_COMPLETED_ALLOWLIST`: connectedDevice, health,
    remoteMessaging, systemExempted, specialUse, location) leaves out `shortService`, so the missed-step ring
    after a reboot would throw. Google's Android 15 page lists only the types that are refused, and
    `shortService` is not among them, so the docs and the code disagree; the code is what runs. Android 14's
    `systemExempted` text names this use: "Apps holding SCHEDULE_EXACT_ALARM or USE_EXACT_ALARM permission
    and are using Foreground Service to continue alarms in the background, including haptics-only alarms."
    Play's declaration page names neither type; it says to declare "any foreground service types that you
    use", so a `shortService` would be declared too. Kept: `systemExempted`.
  - **What Play's form asks, per type** (support.google.com/googleplay/android-developer/answer/13392821):
    a use case from a list, or typed in if none fits; "a description of the app functionality that is using
    each foreground service type"; the user impact if the task is deferred (does not start at once) or
    interrupted (paused or restarted); "a link to a video demonstrating each foreground service feature",
    showing the steps a user takes to trigger it. The main session drafts the text at release time.
- **Built (T-105a, merged 2026-11-23, `bbdf694`; Opus agent).** One change from the list above, by the main
  session: opening the app does not stop the ring, because an overnight step's full-screen intent opens the
  app itself and would cut the ring to a blip. Done or +15 min in the app (or on the alert), a swipe, End
  cook and the 1 minute cap stop it. A re-plan that drops a ringing repeat lets it ring out its minute.
- **Decided: alarm volume (B; Jason, 2026-11-23; replaces A, ringer volume, of 2026-11-21).** `USAGE_ALARM`,
  as Bee Timer: the tone rings in silent mode and Do Not Disturb, at the alarm volume. The buzz has alarm
  usage too. When the alarm volume is low, the app says so once at Start cook (above). SPEC section 6 and
  USER-GUIDE section 10 say so. Not chosen: A, ringer volume (`USAGE_NOTIFICATION_RINGTONE`, no sound on
  silent or vibrate). A choice between the two is T-106 (0.5.0).
- **Tests (written failing first):**
  - JUnit: tone choice, a pure function: `alarm_alert` null, or set but the player fails, gives the bundled
    tone (regression for fault 1); set and started gives the system tone.
  - Robolectric: `steps_v2` has no sound and no vibration, `steps_v1` is deleted; FIRE and NAG start the
    service; Done, +15 min, acknowledge from the app, `cancelAll` and the cap stop it; a test alert rings and
    stops at the cap; the waveform repeats and has alarm usage (regression for fault 2); the audio usage
    is `USAGE_ALARM` (regression for fault 3, with the next two).
  - Jest: the low-volume check, a pure function: 49% warns, 50% does not, 0 warns, a max of 0 does not
    crash (regression for fault 3). A screen test, failing first: Start cook with the alarm volume low shows
    "Alarm volume is low" once, Raise calls `openSoundSettings`, normal volume shows nothing, and coming
    back to the app shows nothing.
  - Kotlin: `getAlarmVolume` reads `STREAM_ALARM`.
  - `tools/manifest.test.mjs`: both variants hold the two permissions and the service (`systemExempted`,
    not exported, `directBootAware`).
  - `tools/device/locked-reboot.sh` on `pitplanner-lock`: the step due before the first unlock starts the
    service, no crash. The emulator has no audio, so whether the player starts is a phone check.
- **Phone check (Jason at the phone, about 10 min, after the build is on it):** with `alarm_alert` left
  `null` and the volumes as he keeps them:
  1. Test alert, locked, then unlocked: the tone is heard and loops, the buzz repeats, until he swipes it or
     the cap. Logs: Pit Planner's player reaches `event:started` in `dumpsys audio`; the vibrator log shows
     the app's waveform with alarm usage, not `mEffectId=399`.
  2. The same with the phone on silent, then on Do Not Disturb: the tone and the buzz still ring, at the
     alarm volume.
  3. A step with its repeat: Done on the lock screen stops sound and buzz at once.
  4. A restart with a step due before the first unlock: it rings. The bundled tone is in the APK, which
     can be read before the first unlock, unlike the system tone. If it rings, README and USER-GUIDE
     section 10 ("no alert until the first unlock") are revised.
  5. Start cook with the alarm volume under half (as he keeps it): "Alarm volume is low" shows once;
     Raise opens the sound settings; back in the app nothing shows again.
- **Phone check done (Jason, Mon 2026-11-30):** OnePlus CPH2583, 0.3.1-beta.2 installed by him with
  `adb install -r` over the Play copy, data kept. Steps 1 and 2 pass: a test alert, unlocked and locked: the
  tone looped and the buzz repeated; on silent and on Do Not Disturb it still rang. Step 5 was not tested on
  the phone: "Alarm volume is low" did not show because his alarm volume is above half, which is what it
  should do. Not in his report: step 3 (a real step and its repeat, Done on the lock screen) and step 4 (a
  restart with a step due before the first unlock); both passed on the emulator's release build the same
  day (HANDOFF, "Restart, thirty-first session"). No log reads were made on the phone (`PHONE-BLOCKED`
  holds).

### T-106 Alerts sheet: alert volume (alarm or ringer) and how long a step rings
- **Jason (Sat 2026-11-21): 0.5.0.** Follows T-105, which ships alarm volume (with the low-volume check)
  and a 1 minute ring as fixed defaults (Jason, 2026-11-23).
- **Status:** backlog, 0.5.0. Blocked on: T-105, then a SPEC line, a mockup and his wording (new UI).
- **The task:** two settings on the Alerts sheet. Volume: alarm volume (the T-105 default, `USAGE_ALARM`,
  rings through silent mode and Do Not Disturb) or ringer volume (`USAGE_NOTIFICATION_RINGTONE`, no sound
  with the phone on silent or vibrate; the low-volume check then reads the ring volume, or is dropped: his
  call). Ring length: how long a step rings before it stops (1 minute default; the choices are his). Stored in the alarm store so the receivers read them with
  the app closed and before the first unlock.
- **Tests:** Robolectric: the service uses the stored usage and length, and the defaults when none is
  stored. A screen test for the two rows, failing first. Phone check: ringer volume is silent with the
  phone on silent; alarm volume still rings.

### T-107 Plan changes during a cook update the cook
- **Jason (Mon 2026-11-23): 0.5.0** (moved from ROADMAP's Later), or a future Pro version. Came out of T-084.
- **Status:** backlog, 0.5.0. Design and a mockup first; nothing built.
- **What:** a change on Plan while a cook runs (a food added or removed, the smoker temp changed) can be
  applied to the running cook: the engine re-plans from now with the steps already done kept, and the
  alarms are set again. T-084 (0.3.1) only says the cook does not change and offers Continue or Start over.
- **Open:** which changes can be applied; what happens to a food already on when it is removed; how the
  user chooses (the T-084 pop-up gets a third choice, or a separate action).

### T-108 Cook tab lanes start at now, not at the cook's first step
- **Jason (Mon 2026-11-23): 0.3.x.** From his look at `tools/device/out/checks-2026-11-17/t075-lanes-climb.png`
  (T-097): at 2:40 PM the chart still runs from the brisket's 6:40 AM start, so wings, breasts and tri-tip
  sit in a sliver at the right. Not in 0.3.1-beta.2 (T-104 and T-105 only).
- **Status:** done, merged Mon 2026-11-30 (`5d24553`, at-merge work `015e775`); in 0.3.1-beta.3. The gate
  passed. **Jason looked at all the pictures (115% and 130%) on the review page and approved them,
  2026-11-30.** Label, final
  (Jason, 2026-11-30): "{day}, {start} to {end}" when the window ends before serve, "{day}, {start} to
  serve" otherwise: as built.
- **At merge, done 2026-11-30:** SPEC section 3 has the rule. The "wrappe" label: `Lanes.tsx` lays each
  phase label out with room to spare and shows it only when its own width fits its segment (hidden until
  both are measured), regression tests failing first in `Lanes.test.tsx`. `engine/cookview.test.ts` still
  asserted the old window and two tick lists and failed the gate's step 4: the branch was built without the
  engine suite (worktree agents run Jest only). It now states the T-108 rule: the whole cook without a time;
  10:23 AM gives 10 AM to 4 PM; ticks 10a 12p 2p 5p (4p would touch 5p at 130%); half hours in a window of
  2 hours or less. **Device, 2026-11-30 (emulator, dev build):** the rig's `cook`, `live-warnings` and
  `food-details` pass at 115% and 130%. Seen: "Today, 10:45 AM to 4:45 PM" early in the test cook (ticks
  10:45a 1p 4:45p), "Today, 11 AM to serve" in the conflict cook's last hour; at 130% "wrapped" is whole
  and the narrow "smoke" label is left out. Pictures: `tools/device/out/t108-2026-11-30/` and the review
  page (https://claude.ai/artifact/V76Mzq9AYMUHP4UA3ipYRz). **For the next agent brief: `npm run test:engine` in the worktree when `src/lib/cookView.ts`
  changes.**
- **Built (2026-11-23):** `laneWindow(plan, now)` starts at 15 min before now, down to the quarter hour, never
  before the hour of the first step (early in a cook it looks as today) and never later than an hour before
  serve (the agent's addition, so the last hour and after serve stay readable; not the 3 hour minimum Jason
  turned down). `laneTicks`: the start at the left, serve at the right, whole hours between (half hours when
  the window is 2 hr or less), any that would touch at 130% left out. Done foods keep their empty lane. A
  smoker-overlap band wholly outside the window is not drawn. The label reads "Today, 2:15 PM to serve".
  Jest 1041 in the worktree; 10 + 5 + 5 new tests, red then green.
- **At merge (main session):** SPEC section 3, the Live cook line: replace "from the hour of the first step to
  serve, so the whole cook shows" with the T-108 rule (text in the agent's report, summarised above).
  Pictures: `pitplanner://dev/plan?seed=cooking` (10:23 AM: "Today, 10 AM to serve", ticks 10a 12p 2p 5p)
  and `?seed=conflict` (the last hour: 4p 4:30p 5p), at 115% and 130%, against
  `tools/device/out/checks-2026-11-17/t075-lanes-climb.png`. Jason judges: no tick labels touch, the now
  line shows inside the left edge, every food keeps its row.
- **Jason (Mon 2026-11-23, after picture 5 again): cap the window at 6 hours.** From 15 min before now to at
  most 6 hours after the window's start, or serve if sooner, so early in a long cook the next steps are bigger
  and serve comes into view as time passes (not chosen: 4 hours, or no cap). Sent to the same agent on its
  branch the same evening; the label for a window that ends before serve is proposed to Jason.
- **Cap built (2026-11-23, `3af747b` on the same branch; Jest 1044 in the worktree):** the window ends at serve
  or 6 hours after its start, whichever is sooner; start rule unchanged. A 6 hour window ticks every 2 hours
  (hourly ticks collide at 130%). Label: "{day}, {start} to serve", or "{day}, {start} to {end}" when it ends
  before serve ("Today, 6 AM to 12 PM"; the evening before "Tomorrow, 6 AM to 12 PM"). Known gap: a window
  across midnight puts the day word on the start only ("Today, 10 PM to 4 AM"). For Jason with the T-108
  pictures: the label wording. At merge the SPEC text is the agent's updated one (in its report: start rule,
  the 6 hour end, ticks every 2 hours for 6 hours, the two labels). `seed=cooking` at 10:23 AM now shows
  10 AM to 4 PM, "Today, 10 AM to 4 PM".
- **Seen 2026-11-23 (before T-108, the snackbar pictures at 130%):** a lane segment's label is cut off
  ("wrappe" for "wrapped") when the segment is narrow. Not a number, but check it in the T-108 pictures.
- **At merge, added 2026-11-30 (Jason: at 130% the Brisket lane label truncates to "wrappe"):** the branch
  does not fix it. Checked 2026-11-30: its `Lanes.tsx` change is the overlap band only; the label is still
  one line, clipped at the segment's edge with no ellipsis, shown when the segment is at least 10% of the
  chart (`LABEL_MIN`), whatever the font size. The shorter window makes segments wider, so it may not show
  in the T-108 pictures, but a narrow segment can still cut a word. At merge: a screen test failing first
  (a label that does not fit at 130% is not drawn cut), then the fix (hide a label that does not fit, by
  measured width or a font-scale-aware minimum), and the Brisket lane checked in the 130% picture. How a
  label that does not fit should look (hidden, or a shorter word) is Jason's call against mockup 12.
- **Decided (Jason, 2026-11-23):** during a cook the chart starts a little before now (about 15 min) and
  ends at serve. Steps already past drop off the left. Early in a cook it looks as today; late in a cook
  what is left fills the width. Not chosen: a 3 hour minimum, swipe to scroll, or leaving it to T-040.
  This replaces SPEC section 3's "from the hour of the first step to serve, so the whole cook shows"
  (Jason, 2026-11-15) for Live cook; SPEC changes when it is built.
- **To settle in the build (main session, then his look):** the tick labels for a short window (hours or
  half hours); a lane whose food is done (kept empty or dropped); the now line at the left edge; Full
  timeline and Plan's chart are not changed (Plan has no "now"). SPEC section 3 (Cook tab) gets a line.
- **Tests:** screen tests failing first: the window starts 15 min before now and ends at serve; a step that
  ended before the window is not drawn; ticks fit the window. A picture at 115% and 130% for his look.

### T-109 Plan tab: the Fire smoker tile must not split its time ("11:10 P" / "M" at 115%)
- **Jason (Mon 2026-11-30): 0.3.1-beta.3.** The time must not split; check 130% too.
- **Status:** done, merged Mon 2026-11-30 (`f56316c`; Opus agent, `4406d20`); in 0.3.1-beta.3. Gate passed.
  The value was already one unbreakable word; the tile was simply narrower than "11:10 PM" (a third of the
  row), and Android breaks a word wider than its line inside the word. Fix, in `src/components/kit/surfaces.tsx`:
  when a value in an equal row comes back on more than one line, the row becomes the kit's wrapping row (each
  tile at least as wide as its content, growing to fill the row; a tile that does not fit goes to the next
  row), which is what the kit's comment already promised. When every value fits, three equal tiles as before.
  Tests failing first (`surfaces.test.tsx`, `PlanScreen.test.tsx`). **For Jason's look:** with a long time the
  three tiles are no longer equal widths (pictures on the build's review page).
- **Seen:** 2026-11-30 on the emulator (Android 16, 115%, the 0.3.1-beta.2 release build), Plan tab, the
  three tiles under Add food: with a time of four digits the Fire smoker tile shows "11:10 P" and "M" on a
  second line (`tools/device/out/seen-2026-11-30/plan-fire-tile-115.png`, git-ignored). "9:53 AM" fits on
  one line at 115%. Not checked that day: 130%, and the other two tiles ("~14 lb", "None").
- **The rule it breaks:** the system font size is honored and numbers are never cut or split
  (100%, 115%, 130%).
- **The task:** a screen test failing first (the tile's time stays on one line at 115% and 130%, for
  "11:10 PM" and "12:00 AM"), then the fix in the tile, against mockup 05 (`docs/mockups`). No new UI
  element. How the tile gives the time room (a smaller step in size, the label above, the space between
  the hour and "PM" kept together) is shown to Jason in pictures at 115% and 130% before it is merged.
- **Device check:** Plan at 115% and 130% with a fire time of "11:10 PM"; the three tiles side by side, no
  time split, nothing cut.

**Pro, 0.3.1-beta.3 (the launch build; Jason, 2026-11-30): T-110 to T-122.** Plan, decisions, draft words and the question list: `docs/proposals/2026-11-30-pro-plan.md`. Mockups:
`docs/proposals/2026-11-30-pro-plan/` (nine states at 115% and 130%). **Jason answered on 2026-11-30: yes to all 21 recommended answers, with three changes** (the plan's top: `INTERNET` goes only if the merged release manifest is then free of it; the address question is settled; the upgrade sheet's first line is "Every food: ..."). The build started the same day. Order: T-110; then T-111 beside T-114, T-115, T-117, T-118 (one after another: they
share the kit and the sheet); then T-112, T-113, T-119, T-116; T-120 and T-121 with Jason; T-122 at launch.
Every task: tests failing first, the gate after the merge, pictures at 115% and 130% of each new state for
Jason before it counts as done. No UI element beyond the approved mockups.

### T-110 Pro rules and the entitlement check: one `isPro` behind `src/platform/`
- **Jason (Mon 2026-11-30): 0.3.1-beta.3.** Free: Brisket and Chicken wings, the Pit Boss models in the
  picker, "Enter it yourself", griddle, oven, history, learned rates. Pro: the other six foods and the other
  makes in the picker.
- **Status:** done, merged Mon 2026-11-30 (`101020c`; Opus agent, `8cf28d0`); in 0.3.1-beta.3. Gate passed.
  As built: the saved state is ONE `kv` row, `pro` (`repos.pro`), holding the whole `ProState`; no purchase
  token is stored anywhere (the native module keeps it). `reducePro` never clears `grandfathered`. The store
  takes `billing` as a prop (`src/lib` may not import `src/platform/pro.ts`: the layer rule); `app/_layout.tsx`
  passes `playBilling`. One extra store action, `devPro`, lets the dev link swap the billing and the state
  (`pitplanner://dev/pro?state=free|pro|grandfathered|pending|offline|restore-none|reset`, dev builds only).
- **The task:** (1) data: `"pro": true` on the six foods in `data/foods.json` and on the fifteen
  non-Pit Boss smokers in `data/cookers.json`; the engine ignores the flag. (2) `src/lib/pro.ts`, pure:
  `isProFood`, `isProCooker`, `planNeedsPro(items)` (the Pro foods on a plan, in plan order),
  `entitled({ grandfathered, purchased })`, and the saved state's shape. (3) `src/platform/types.ts`: a
  `ProService` (`isPro`, `subscribe`, `price`, `buy`, `restore`, `redeem`) and a `BillingService` the
  native module will fill; `src/platform/pro.ts` joins the billing service and the `kv` state; a fake in
  `src/platform/fakes.ts`. (4) the store (`src/lib/store.tsx`) holds `pro` and loads it at start; the `kv`
  repo gets the four keys (`pro.grandfathered`, `pro.checked`, `pro.purchased`, `pro.verifiedAt`). (5) a
  dev link, `pitplanner://dev/pro?state=free|pro|pending|offline` (dev builds only), for the device rig.
- **Files:** `data/foods.json`, `data/cookers.json`, `src/lib/pro.ts` and test, `src/platform/types.ts`,
  `src/platform/pro.ts` and test, `src/platform/fakes.ts` and `fakes.test.ts`, `src/db/repos/kv.ts` and
  `repos.test.ts`, `src/lib/store.tsx`, `app/dev/pro.tsx`, an engine test that the flag changes no plan
  (`engine/plan.test.ts`). No migration: `kv` exists.
- **Tests first:** the six and the two by name; the fifteen and the three by brand; a plan with tri-tip and
  pork butt needs Pro and names them; entitled when grandfathered or purchased, not otherwise; the state
  survives a restart (repo test); a build of every food still times the same with the flag present (engine).
- **Size and who:** M, an Opus agent.

### T-111 `pit-billing`: Google Play Billing in our own Expo module
- **Jason (Mon 2026-11-30): 0.3.1-beta.3.** Proposed: Google Play Billing directly, Play Billing Library 8
  or later, no third-party service. His decision (question 1).
- **Status:** done, merged Mon 2026-11-30 (`db2ab6e`; Fable agent, `df44344`); in 0.3.1-beta.3. Gate passed:
  the module compiled and its 53 JUnit tests ran through Gradle at merge (Kotlin 220 in all), Semgrep and Snyk
  clean with the new dependencies. Never run against Google Play: that is T-121.
- **As built:** `com.android.billingclient:billing:9.1.0` (released 2026-06-18; read on developer.android.com
  2026-11-30; 8.3.0 is the last 8.x and the module compiles against it unchanged). Every rule is in plain
  Kotlin behind a small interface (`Billing.kt`); `PlayStore.kt` is the only file that touches the library.
  The purchase token never leaves the native side and is never logged. `buy()` asks Play what is owned before
  opening the sheet; "already owned" is not taken on Play's word but read again, so a pending payment is never
  reported as bought; a first connection Play does not answer in 15 s is given up. `src/platform/billing.ts`
  binds the module to `BillingService` (every failure is an answer, never a rejection).
- **Found, for Jason:** (1) the library's dependency `transport-backend-cct` declares `INTERNET` and
  `ACCESS_NETWORK_STATE`, so the release keeps `INTERNET` whatever our own manifest says, and
  `ACCESS_NETWORK_STATE` is new. (2) The library carries Google's own reporting (`datatransport`, log source
  `PLAY_BILLING_LIBRARY`); what it sends was not examined. Both matter for the privacy policy and Data safety
  (T-120). (3) The price and the offer come from the product's "backwards compatible" purchase option: if the
  Play Console product has none, the app sees no price and Get Pro answers "can't reach Google Play".
- **The task:** a new Expo module, Kotlin, behind the `BillingService` interface of T-110 (iOS later, same
  interface). Connect to Play (with reconnection), read the product `pitplanner_pro` (its formatted price),
  launch the purchase from the current activity, acknowledge a bought purchase at once and any
  unacknowledged one seen at start (Play refunds after three days without it), list owned purchases, and
  send an event when a purchase changes (bought, pending, canceled, error with Play's code). Pending
  purchases enabled. No network code of our own, no server, nothing logged but the state and Play's code
  (never the token) in the debug file. Read the current minimum library version and its migration notes on
  developer.android.com on the day; write the version and the date into TECH-DESIGN.
- **Files:** `modules/pit-billing/**` (new: `expo-module.config.json`, `android/build.gradle`,
  `android/src/main/**`, `android/src/test/**`, `src/index.ts`), `package.json` and `package-lock.json`
  (the local module), `src/platform/billing.ts` (binds the module to `BillingService`),
  `tools/manifest.test.mjs` (the billing permission comes from the module; nothing blocks it),
  `tools/release.sh` only if its permission list needs the new line, `docs/design/TECH-DESIGN.md` (section
  4, platform services; section 10, security), `docs/design/SECURITY-EXCEPTIONS.md` only if a scanner
  finding needs an entry, `tools/test-android.sh` (the new module's unit tests join the gate).
- **Tests first:** JUnit with a fake billing client: a bought purchase is acknowledged once; an
  unacknowledged one is acknowledged at start; pending is not acknowledged and not reported as owned;
  canceled and each error code map to their result; a lost connection reconnects; the product missing
  gives "not available", not a crash. Jest: `billing.ts` maps the module's results to the interface.
- **Device:** only with T-121 (license testing needs the product in Play Console).
- **Size and who:** L. Native and security-sensitive: a Fable agent, or Opus with the main session's review
  of every line that touches a purchase.

### T-112 Buy, restore, redeem, pending, offline and refund, wired to the module
- **Status:** done Mon 2026-11-30 (main session; `75263ba`, binding `playBilling` earlier the same day); in
  0.3.1-beta.3. Gate passed. `recheckPro` in the store, `useProCheck` at launch and on resume
  (`src/lib/proWiring.ts`). Only a purchase or a pending payment is checked; only a clear answer changes
  anything. Not done here: the debug file has no line of its own for Pro (it would read the `pro` row); the
  real purchase paths are T-121.
- **The task:** `src/platform/pro.ts` on the real billing service. Buy: Play's sheet; bought turns Pro on
  and saves it; pending shows "Payment pending. Pro turns on when Google Play finishes it."; canceled
  changes nothing. Restore: found, not found, no answer, each with its line. Redeem a code: opens
  `https://play.google.com/redeem`; the purchase is picked up when the app comes back to the front. On
  launch and on resume: ask Play what is owned; a clear "not owned" turns a purchase off (a refund), an
  error or no network changes nothing; a running cook is never stopped. Offline: `isPro` from the saved
  state. Grandfathered installs never ask Play for anything unless the user taps Restore or Get Pro.
- **Files:** `src/platform/pro.ts` and test, `src/lib/pro.ts` and test (the state transitions as a pure
  function: event in, state out), `src/lib/proWiring.ts` (launch and resume, like `updateWiring.ts` was),
  `src/platform/resume.ts` if it needs a hook, `src/lib/debugReport.ts` and test (the debug file says
  free, bought or grandfathered, never the token).
- **Tests first:** every transition of the table in the plan ("How it works", Billing): bought, pending
  then bought, canceled, error, restore found, restore none, restore offline, refund seen, refund not
  believed on an error, offline start with Pro saved, a second device (owned at first query).
- **Size and who:** M, the main session (it joins two agents' work).

### T-113 Everyone with the app before Pro gets Pro
- **Jason (Mon 2026-11-30):** existing installs by the data they already have; testers by promo code.
- **Status:** done Mon 2026-11-30 (main session; `75263ba`); in 0.3.1-beta.3. Gate passed. At the first
  open of a Pro build (`loadPro` in `src/lib/store.tsx`), an install whose database holds a cooker or a past
  cook is marked Pro for good; a new install is marked asked and stays free. The `pro` row is left out of
  Export my data; a restore reads only units and flags, so a data file never turns Pro on.
- **Device check done (Mon 2026-11-30, release APK 0.3.1-beta.3, 301303, emulator `pitplanner` at 115%):**
  installed over 0.3.1-beta.2 with its data (three cookers, a brisket rate, a plan): Gear's row reads "On.
  You had Pit Planner before Pro. Thank you.", the version line 0.3.1-beta.3, the saved row
  `grandfathered: true`, Add food shows no Pro tag and Tri-tip opens its details, no crash. A clean
  install (emulator `pitplanner-lock`, data cleared, Setup with a griddle and an oven, a wings cook started):
  Gear's row reads "All foods and every smoker" (no price: the emulator has no Google Play account), the
  saved row `grandfathered: false, checked: true`; Get Pro and Restore purchase answer "Can't reach Google
  Play. Try again when you're online." and change nothing; no crash. Dev build, rig: an empty database reads "All foods and every smoker"; the
  dev build's own database, which had data, reads "On. You had Pit Planner before Pro. Thank you."
- **The task:** on the first open of a Pro build (`pro.checked` not set), after the 0.2.0 import has run:
  `pro.grandfathered` is set when the database holds a cooker, a past cook or imported 0.2.0 data; then
  `pro.checked` is set either way. Never asked again. Restore from a file does not set it. Export my data
  does not carry it. The pure rule lives in `src/lib/pro.ts`; the read of the facts in the repos.
- **Files:** `src/lib/pro.ts` and test, `src/lib/proWiring.ts`, `src/db/repos/kv.ts`,
  `src/db/legacyImport.ts` only to order the check after the import (its test says so),
  `src/db/export.ts` and `restore.ts` tests (the mark is not exported, a restore does not set it),
  `tools/device/upgrade020.sh` (the upgrade from 0.2.0 ends with Pro on).
- **Tests first:** an install with a cooker: Pro; with only a past cook: Pro; fresh: free, and still free
  after Setup, after a restore from a file and after a restart; a 0.2.0 import: Pro; the check runs once.
- **Device:** the emulator's upgrade from 0.3.1-beta.2 (data kept, Pro on, no tag anywhere) and a fresh
  install (free).
- **Size and who:** S, an Opus agent.

### T-114 The upgrade sheet and the locks in Add food
- **Status:** done, merged Mon 2026-11-30 (kit `69ca5d7`, the store-connected sheet `6564440`, Add food
  `5af7129` merged after T-117); in 0.3.1-beta.3. Gate passed after each. `ProTag`, `ListRow` and `PickRow`
  with `pro` and `dimmed`, `Sheet` with `footerColumn`, `UpgradeSheet` (pure) and `ProUpgrade` (on the store:
  the one place every lock opens). After a purchase the sheet shows the note and one Done button (no mockup
  for that state: title, note, Done).
- **The task:** kit: a trailing tag on `ListRow` (the small outline chip of the mockup), a column footer in
  `Sheet` (three stacked buttons and the small print). `UpgradeSheet` (title, the first line for the thing
  tapped, three lines, Get Pro with Play's price, Restore purchase, Redeem a code, the small print; the
  notes for pending, restore none and no Play). `FoodPick`: Pro foods dimmed with the tag, `wrap` on their
  rows, a tap opens the sheet; with Pro on, the list is as today.
- **Files:** `src/components/kit/rows.tsx` and test, `src/components/kit/sheet.tsx` and test,
  `src/screens/shared/UpgradeSheet.tsx` and test (new), `src/screens/plan/FoodPick.tsx` and test,
  `app/dev/kit.tsx` (the tag in the gallery), `tools/device/run.sh` and `targets.tsv` (a `pro` check).
- **Tests first:** free: six rows carry the tag and open the sheet, two open Food details; Pro: no tag, all
  eight open Food details; the sheet's words for a food; each note; Get Pro calls `buy` once on a double
  tap; no price shown when Play gave none; nothing is cut at 130% (the row wraps words, never the tag).
- **Size and who:** M, an Opus agent.

### T-115 The locks in the smoker picker (Setup and Gear)
- **Status:** done, merged Mon 2026-11-30 (Opus agent, `ff8a473`); in 0.3.1-beta.3. Gate passed. Only
  `SmokerPicker.tsx` changed: Setup and Gear reach the lock through it. A saved smoker of another make is
  never tagged in Gear; in the picker its row shows as chosen and tagged.
- **The task:** `PickRow` gets the trailing tag. `SmokerPicker`: Pit Boss rows as today; other makes dimmed
  with the tag, a tap opens `UpgradeSheet` with "<model> is a Pro smoker."; "Not listed? Enter it yourself"
  as today. In Setup the sheet closes back to the picker. A saved smoker of another make keeps working and
  is not tagged in Gear (question 9).
- **Files:** `src/components/kit/rows.tsx` and test, `src/screens/setup/SmokerPicker.tsx` and test,
  `src/screens/setup/Setup.test.tsx`, `src/screens/gear/CookerSheets.test.tsx`, `tools/device/run.sh`.
- **Tests first:** free: fifteen rows tagged and opening the sheet, three picking as today, search and the
  type chips still filter both kinds; Pro: no tag; Setup can be finished free with a Pit Boss and with
  Enter it yourself.
- **Size and who:** M, an Opus agent, after T-114.

### T-116 INSTALL, README, the guide's section 9 and SPEC move from GitHub to Play; the T-099 wording
- **Jason (Mon 2026-11-30): 0.3.1-beta.3.** With his final T-099 wording.
- **Status:** done, merged Mon 2026-11-30 (`afec831`; Sonnet agent, `263c5c3`); in 0.3.1-beta.3. Gate
  passed. INSTALL, README, the guide and SPEC describe Google Play only; End cook's subtitle is "Save or
  discard this cook"; INSTALL's Setup line is Jason's. The guide has a new section 7, "Pit Planner Pro", so
  the sections after it moved by one (Updates is 10, If an alarm does not ring 11, Help 12). Left: the three
  pictures of its Pro section (slots are in the guide as comments) and the README privacy line was reworded
  by the main session (no "no analytics" claim beyond the app's own code).
- **The task:** `docs/INSTALL.md` rewritten for Google Play (find it, install, updates come from Play,
  moving from a GitHub install: install from Play over it, the data stays), with the Setup line "turn on
  Griddle, and Oven for holding food, if you have them". `README.md`: where to get it, the Privacy section
  (no GitHub request; Pro is bought through Google Play). `docs/USER-GUIDE.md` section 9 (Updates) and any
  line that says GitHub; a short Pro section (what is free, what Pro adds, Restore, Redeem a code) with
  pictures from the built screens. `SPEC.md`: section 10 (distribution and updates), section 12's GitHub
  item, a Pro section (the rules of T-110 to T-118). In the app: End cook's subtitle becomes "Save or
  discard this cook" (`src/screens/cook/CookOptions.tsx`), a screen test failing first.
- **Files:** `docs/INSTALL.md`, `README.md`, `docs/USER-GUIDE.md`, `docs/guide/*.png` (new pictures),
  `SPEC.md`, `src/screens/cook/CookOptions.tsx`, `CookOptions.test.tsx`, `tools/device/run.sh` if it
  quotes the subtitle.
- **Size and who:** M, a Sonnet agent for the text, the main session for the pictures and the review.

### T-117 A shared plan with Pro foods: Start cook asks for Pro
- **Jason (Mon 2026-11-30):** a free user sees all of it; Start cook asks for Pro.
- **Status:** done, merged Mon 2026-11-30 (Opus agent, `72fb244`); in 0.3.1-beta.3. Gate passed. Plan tags
  a Pro food for a free user; Start cook opens "This plan has Pro foods" before anything else and starts the
  cook right after a purchase or a restore. 24 existing tests that used a Pro food as an ordinary menu item
  were given a Pro store.
- **The task:** Plan's food card shows the tag beside a Pro food's name for a free user (the name and the
  tag wrap as a pair; at 130% "Chicken breasts" puts the tag on its own line). Start cook with a Pro food
  on the plan and no Pro: the sheet "This plan has Pro foods" naming them, with Get Pro, Restore purchase
  and Not now, before the usual start check; after a purchase the start goes on. Opening a shared plan,
  Food details and the times are not locked. "Cook this again" from history goes through the same gate.
- **Files:** `src/screens/plan/PlanScreen.tsx` and test, `src/screens/plan/PlanTab.tsx` and
  `StartCook.test.tsx`, `src/screens/shared/UpgradeSheet.tsx` (the Start cook wording), `SharedPlanSheet`
  and `OpenedPlan` tests (nothing locked there), `tools/device/run.sh` (`shared`).
- **Tests first:** free, a shared plan with tri-tip and pork butt: all rows and times show, the two carry
  the tag, Start cook opens the sheet and sets no alarm; Not now leaves the plan as it is; with Pro the
  usual start check comes; a plan of brisket and wings starts free; a double tap opens one sheet.
- **Size and who:** M, an Opus agent, after T-114.

### T-118 Gear's Pro row; "Buy me a bag of pellets" comes out
- **Jason (Mon 2026-11-30):** the pellets link comes out.
- **Status:** done, merged Mon 2026-11-30 (Opus agent, `28859b1`); in 0.3.1-beta.3. Gate passed. Gear's
  last App row is "Pit Planner Pro" in three states; the pellets link is gone from Gear and Cook finished.
- **The task:** Gear's App group: the pellets row becomes "Pit Planner Pro" (free: "All foods and every
  smoker, $4.99" with Play's price, opens the sheet; Pro: "On. Thank you."; grandfathered: his wording).
  The gold avatar tone. Cook finished loses its pellets link. `SUPPORT_URL` goes from both files.
- **Files:** `src/screens/gear/GearScreen.tsx` and test, `src/screens/cook/FinishScreen.tsx` and test,
  `src/components/kit/surfaces.tsx` or `icons.tsx` (the avatar tone) and test, `tools/device/run.sh`
  (`gear`, `cook-finished`), `docs/USER-GUIDE.md` lines that name the pellets row (with T-116).
- **Tests first:** the three states of the row; no "Buy me a bag of pellets" anywhere; the price wraps
  whole at 130%.
- **Size and who:** S, an Opus agent, after T-114.

### T-119 The in-app update check moves off GitHub releases
- **Jason (Mon 2026-11-30): 0.3.1-beta.3.**
- **Status:** done, merged Mon 2026-11-30 (Opus agent, `0765874`; `engine/update.test.ts` deleted by the
  main session on Jason's yes, `85059bb`); in 0.3.1-beta.3. Gate passed. The update check, its Gear row, its
  saved state, `src/platform/http.ts` and the import of 0.2.0's saved update link are gone; an old `update`
  row in an existing database is ignored.
- **The internet permission stays (Jason's rule of 2026-11-30):** the billing library's dependency declares
  `INTERNET`, so removing ours would not take it out of the release. `tools/manifest.test.mjs` says why. To
  confirm on the first bundle of 0.3.1-beta.3 with `--verify`: `INTERNET`, `ACCESS_NETWORK_STATE` and
  `com.android.vending.BILLING` in the `permission:` lines. The store listing makes no claim about internet
  access.
- **The task (as recommended):** remove the GitHub check: `src/lib/update.ts`, `updateWiring.ts`, the
  "Update available" row in Gear, `state.update` in the store and its saved value, `src/platform/http.ts`
  if nothing else uses it. Remove `android.permission.INTERNET` from the release (blocked like the storage
  permissions; the dev build keeps it for Metro). Google Play updates the app.
- **Jason's answer (2026-11-30) on the permission:** remove `INTERNET` only if the release build's merged
  manifest is then free of it (check the bundle with `--verify`). If the billing library brings it back,
  keep it and say so. No "no internet access" claim in the store listing either way. So the update check
  comes out first; the permission is decided by the main session after T-111 is merged, from the release
  manifest merger report.
- **Files:** `src/lib/update.ts`, `updateLink.test.ts`, `updateWiring.ts`, `src/lib/store.tsx`,
  `src/screens/gear/GearScreen.tsx` and test, `src/platform/http.ts` and test, `app.config.ts`
  (`blockedPermissions`), `tools/manifest.test.mjs` (today it asserts the release keeps INTERNET: that test
  is changed first, to assert it is gone and VIBRATE stays), `tools/device/run.sh` (`gear`),
  `docs/design/TECH-DESIGN.md` (the permission table), `docs/design/SECURITY-EXCEPTIONS.md` if an entry
  named the request.
- **Tests first:** the manifest test; Gear has no update row in any state; nothing imports `http.ts`; the
  bundle's `--verify` permission list has no INTERNET and has Play's billing permission.
- **Size and who:** S, an Opus agent.

### T-120 Play Console: the product, the store listing, the privacy policy and Data safety
- **Jason (Mon 2026-11-30):** one-time $4.99, personal Play account, United States only.
- **Status:** waiting on Jason (around 2026-12-08: License testing, Data safety, the content rating redo, the
  store listing, the promo codes CSV, then send beta.3 for review with the privacy policy and the tag;
  0.3.1-beta.3). Done by Jason on 2026-12-01: 0.3.1-beta.3 (301303) uploaded and saved on the closed track,
  not sent; `pitplanner_pro` Active (purchase option `pro-buy`, USD 4.99, United States only); 25 promo
  codes made; the new bank account verified and made the payout account. Was: todo, blocked on a build with
  billing uploaded to the closed track.
- **Left, gone over with the reviewer in Play Console (2026-12-01):** (1) License testing with Jason's own
  account only. (2) The Data safety form (Purchase history and Diagnostics: collected, not shared, required,
  App functionality). (3) The content rating redone for in-app purchases. (4) The store listing: the default
  listing (last edited 2026-11-20) ends with "Free." and its FOODS section lists the Pro foods as if free;
  "Free." is replaced with the free and Pro paragraph of the plan ("Store listing: lines to add") and the
  rest is kept; the reviewer edits it in Play Console with Jason. (5) The promo codes CSV downloaded and
  kept outside the repo, if not done. (6) Send beta.3 for review from Publishing overview; the same day, on
  Jason's word, the `pro-privacy` branch goes live and `v0.3.1-beta.3` is tagged on `73f82eb` and pushed
  (`docs/RELEASING.md` 6). (7) After day 14 (about 2026-12-10) and beta.3 approved: apply for production,
  then promote 0.3.1-beta.3 (never beta.2), then T-122.
- **Ready for it (Mon 2026-11-30, evening):** the bundle (T-121, "Before the upload"); the privacy policy
  change with Jason's edits (the Pro item; then Children and Deleting your data, reworded to match the
  Data safety form), committed in the site repo on the local branch `pro-privacy` (`cfcf877`, two commits),
  not merged and not pushed: it goes live the day beta.3 is sent for review, on Jason's word, with the
  effective date set to that day; Data safety now also declares App info and performance, Diagnostics
  (the plan's "Data safety form"); the tester email for the day beta.3 is approved
  (`docs/proposals/2026-11-30-tester-email.md`, with a `[CODE]` placeholder). Jason's order: payments
  profile; upload beta.3, not sent; create and activate `pitplanner_pro`; one promo code per tester; send
  beta.3 for review and push the privacy branch; the tester email; the license test.
- **The task:** the steps and the texts in the plan ("Play Console: what Jason does"): payments profile;
  the product `pitplanner_pro` (name, description, price, country), activated; the store listing lines;
  the privacy policy lines; the Data safety answers, checked against the live form. Recorded in
  `docs/RELEASING.md` (a Pro section: what must be true in Play Console before a release).
- **Files:** `docs/RELEASING.md`, `docs/proposals/2026-11-30-pro-plan.md` (the texts as finally used).
- **Size and who:** Jason about 30 min in Play Console; the main session for the docs.

### T-121 License testing on the closed track, promo codes, the release steps
- **Status:** waiting on Jason (License testing with his own account around 2026-12-08, then beta.3 live on
  the closed track; 0.3.1-beta.3). Done by Jason on 2026-12-01: 25 promo codes made, kept outside the repo.
  Was: todo, blocked on T-120 (Jason's upload and the product).
- **Before the upload (Mon 2026-11-30, main session):** the release build 0.3.1-beta.3 (301303) from
  `73f82eb`: APK and bundle, `--verify` passes on both. Permissions against 0.3.1-beta.2: two added,
  `com.android.vending.BILLING` and `android.permission.ACCESS_NETWORK_STATE`; none removed; `INTERNET`
  stays. Emulator, release APK: the upgrade from beta.2 with data is Pro and a clean install is free
  (T-113, "Device check done"); the locked-reboot test with the wings plan passes 6 of 6 (the step due at
  6:50 PM rang while still locked); on a clean install Get Pro without Google Play says so and does not
  crash, so the billing module survives R8. Pictures of every Pro state at 115% and 130% are on the review
  page. Not covered by any of this: a real purchase.
- **The task:** Jason adds the testing Google accounts under License testing and makes one promo code per
  tester. On the closed-track build, on his phone, about 20 min, each step listed for him first: buy with
  the test card (Pro on, the six foods open), close and reopen (still on), airplane mode (still on),
  refund the test purchase in Play Console (Pro off at the next start with network, a running cook not
  stopped), Restore purchase (found; then on an account without it: "No purchase found"), a slow test card
  (pending, then on), redeem a promo code on a fresh install. `docs/RELEASING.md`: the Pro checks join the
  release steps; the emulator cannot buy (no Play account), so it covers the fake states only.
- **Files:** `docs/RELEASING.md`, `docs/alarm-testing.md` is not touched; results in TASKS and HANDOFF.
- **Size and who:** M, the main session and Jason.

### T-122 GitHub at launch: the APKs come off the releases
- **Jason (Mon 2026-11-30):** no APKs on GitHub; the removal is on his yes, at launch.
- **Status:** todo, launch day. Blocked on: 0.3.1 in production on Play, and Jason's explicit yes that day.
- **The task (as recommended, question 15):** delete the APK files from every GitHub release (0.1.0 to
  0.3.1-beta.1), or the releases themselves if he says so; the tags stay. Before deleting: the list of what
  will go, shown to him; the local copies in `release/` are kept. After: README and INSTALL say Play only
  (T-116). This is destructive and outward-facing: nothing is touched before his yes naming it.
- **Files:** none in the repo beyond a line in `docs/RELEASING.md` and HANDOFF.
- **Size and who:** S, the main session.

### T-127 Custom colors (Pro): the user can change any app color
- **Jason (Wed 2026-12-02):** custom colors are Pro and come later, after 0.4.0. The user can change any app
  color. Light mode itself is free (T-087, 0.4.0).
- **Status:** Not started (Pro). Phase: Later, no version yet. Blocked on: T-087, then mockups and his wording.
- **What:** a Pro screen where each color role of the app can be changed, kept as data on the phone.
- **What T-087 has to leave behind for this (so the screens are not swept twice):** every color in the app
  reached through a named role, resolved in one place; no role used for two meanings; a contrast guard that
  can check any set of colors, the user's included. `docs/proposals/2026-12-02-light-theme-sizing.md`,
  section 7.
- **Open:** which colors are offered (every role, or a short list); what happens when a choice fails the
  contrast guard; whether the choices travel in Export my data; the notification and alarm screen colors.
- **Numbering:** T-123 to T-126 are taken on local branches (the 0.3.2 stack and `proposals-2026-12-01`).
- **Size and who:** not sized.

### T-130 Pictures in the six color sets: the inventory, the rig's capture run and the website's palette switcher
- **Jason (Thu 2026-12-03):** with 0.4.0 the website gets a palette switcher (A, B, C) next to its light and
  dark switch. The site's own colors and all its screenshots change with it: all 6 sets (A, B, C x light,
  dark). Not before 0.4.0 ships (B and C are Pro). The store listing keeps A dark (Play shows one set). The
  user guide in the repo keeps A dark (his to confirm). This replaces "guide, store and site pictures dark
  only" (T-087, the sizing's answer 4).
- **Rule (Jason):** shipped pictures come from the rig, never by recoloring screenshots. Why: anti-aliased
  edges and semi-transparent layers do not map, one dark color plays two roles in light mode, and dark to
  light is an inversion.
- **Status:** Planned, 0.4.0. Inventory and plan written 2026-12-03, nothing built:
  `docs/proposals/2026-12-03-picture-inventory.md`. Blocked on: T-087 (light mode and the palettes built in
  the app), the rig's pinned clock on `main`, and 0.4.0 shipped before the site shows B and C.
- **Counts:** 88 tracked pictures in the app repo outside `legacy/`, 17 served by the site. App screenshots in
  use: 26 (21 guide, 5 fidelity) and 15 on the site, 27 different states. All 6 sets: the site's 15, so 90
  files. A dark only: the guide's 26, the store listing's (count not in the repo) and `og.png`; all are redone
  once, since every picture today shows the dropped palette. A release run is 97 captures (14 states x 6, 13
  in A dark).
- **What is built when it starts:** one command (`tools/device/shots.sh`) from a table of the 27 states, with
  the pinned clock, the palette set by a dev link and the mode by `cmd uimode night`, the status bar cropped,
  half-size WebP for the site, names that carry the file's hash and a manifest the site reads (no file is ever
  replaced under its name); the 9 pictures made by hand today become rig steps. The site: 6 variable blocks,
  a palette switcher beside the theme switch (saved), only the chosen set's images load, JS off shows A in the
  system's mode.
- **Size and who:** about 5 agent sessions (range 4 to 7), about 10 to 14% of a week; rig work for a Fable or
  Opus agent, the site for an Opus agent on Jason's word, the runs for the main session.
- **For Jason:** the guide keeps A dark (to confirm); the store's screenshot count and whether a feature
  graphic exists; the icon (sizing question 3); the site's notification picture has no known source. Optional
  preview of B dark and C dark before 0.4.0: the reviewer recommends real rig shots from a throwaway branch
  with `tokens.ts` set to B dark and C dark, not a recolor script (the file's section 5).
- **Numbering:** T-128 and T-129 are taken on `ha-0.4.0`.

### T-131 Home Assistant: after a redirect on the socket, Gear says what is wrong, not "Connected"
- **Jason (Thu 2026-12-03):** recorded as a 0.4.0 task, proposed. No code fix without his word.
- **Status:** Proposed, 0.4.0 (on `ha-0.4.0` when built). Not started.
- **What was seen** (emulator, 2026-12-03, PP HA Test 0.4.0-alpha.3 against a stand-in server; the connect code
  is unchanged since alpha.2): the stand-in answered `/api/` with the token normally (200) and the socket's
  handshake with a 302. The connect sheet said "Something answered at that address, but not Home Assistant.
  Check the address.", as it should. But the token check had passed, so the address and the token were saved,
  and Gear's row read "Connected" with no sensors. Live data can not flow in that state: the socket never
  opens.
- **What it should do:** the row and the connected sheet say what is wrong (the address answers, the live
  connection does not), in his wording, instead of a plain "Connected". To decide with him: whether the
  address and token are saved at all when the socket fails at connect; the text; whether the same state
  covers a socket that fails later (today's "Home Assistant offline" banner).
- **Files (when built):** `src/lib/ha/session.ts` or `connection.ts`, `src/lib/ha/connectText.ts`,
  `src/screens/gear/HaSheets.tsx`, `HaConnected.tsx`, `GearScreen.tsx`'s row line, their tests. A mockup or
  his wording first (new text on a screen).
- **Numbering:** T-128 and T-129 are taken on `ha-0.4.0`.
- **Size and who:** S to M, an Opus agent, tests first.

### T-132 The Pro chip gets its own color role
- **Jason (Thu 2026-12-03, morning):** recorded as a 0.4.0 task, proposed.
- **Jason (Thu 2026-12-03, about 1:55 PM): build it, and it goes into the launch build (T-138).** "pro" on
  Gear's Pit Planner Pro row is orange-red on amber in A light and reads like an error. A calm role per set;
  his suggestion: the accent tint with the text color that sits on it; 4.5:1 in all six sets. On `ha-0.4.0`
  first, then ported with the theme commits. Not in alpha.5 (his call: no rebuild).
- **Status:** **built** 2026-12-03 on branch `a5-prochip` (`f6dfe7a`), tests written failing first; ported to
  `release-0.3.1-beta.4` (`ee5e255`). On `ha-0.4.0` as the same commit
  (fast-forward, 2026-12-03); the gate there: 6 of 6, 2813 Jest (6 fewer: the warning color is no longer
  checked on the gold container, which is gone).
- **What was seen** (alpha.3 to alpha.5): the letters were drawn in Text's warning tone on the gold circle
  (5.9:1 in A dark, 4.92 in A light: they passed; it was the wrong meaning).
- **What it does now:** the gold pair is the Pro chip's own pair, `proContainer` and `onProContainer`
  (classes `bg-pro-container`, `text-pro-on-container`). In every set they are that set's `accentContainer`
  and `onAccentContainer`: A dark #4a3a17 / #fbd98a (8.06:1), A light #f6dfa6 / #5c3d00 (7.55), B dark
  #164152 / #a8e6fa (8.04), B light #c3e3f6 / #01446a (7.68), C dark #214532 / #bdf0d2 (8.44), C light
  #bfe3d0 / #0f4a32 (7.39). The contrast table holds the pair at 4.5:1 in all six; a test says the pair is
  the accent tint in every set and never the warning color. Nothing else used the gold pair, so it is gone.
  This replaces the morning's proposal (`onGoldContainer`: amber in A, the warning amber in B and C).
- **Files:** `src/theme/palettes.ts`, `tailwind.config.js`, `global.css`, `src/components/kit/surfaces.tsx`,
  `src/components/ui/text.tsx`, `src/screens/gear/GearScreen.tsx`, `app/dev/kit.tsx`, their tests.
- **Picture:** Gear's Pro row in all six sets, with the beta.4 pictures (T-138).

### T-133 A step alert does not wake the screen while an earlier alert sits unanswered (Android 16.0)
- **Jason (Thu 2026-12-03):** investigate before 0.3.1-beta.3 goes for review; fix nothing without his word.
- **Jason's call (2026-12-03): 0.3.1-beta.3 is not held for this.** If his phone shows the problem, the fix
  (a group key per alert, or the best of the doc's options) goes into 0.3.2 as a proposed task, and is tested
  on Android 15, on Android 16.0 and on his phone before it ships.
- **Jason, later the same day: the repeat's fix is a 0.3.2 task now, not waiting for his phone (T-134,
  proposed).** The repeat not waking the screen is confirmed on Android 15 and 16.0. beta.3 is still not held:
  the repeat rings. The second-alert bundling on 16.0 still waits for the phone test, unless T-134's change
  turns out to cover it.
- **Status:** Proposed (investigated 2026-12-03; no fix decided; not in 0.3.1). Next: the phone test, by hand,
  about 6 minutes (HANDOFF, "Testing needed from you"); if the phone shows it, a 0.3.2 task is proposed.
- **Finding:** real, and Android 16.0's doing, not the app's. A second alert that arrives while the first is
  unanswered in the shade and past its ringing minute is bundled by Android 16.0 into an automatic group and
  marked silent; the lock screen's code then drops its full-screen launch (`FSI suppressed: suppressive
  setSilent notification`). It still rings for its minute. It wakes the screen as usual after Done or a swipe
  on the first alert, and while the first is still ringing. Android 15: not affected (control run). Android 16
  from its September 2025 update: fixed by a reading of the source, not tested. Only with full-screen alerts
  allowed.
- **0.3.1-beta.3: affected the same way** (shown on the release build 301303 on the Android 16.0 emulator); the
  module's code is unchanged since beta.2. The reviewer's view: it does not need to hold beta.3.
- **Runs, lines and the code read:** `docs/proposals/2026-12-03-second-alert-no-wake.md` (9 runs in a table,
  the options if he wants a change, the phone test) and the two notes in the folder of the same name.
- **The 10-minute repeat (run 2026-12-03, 10:45 to 11:10 AM; one alert left alone 12 minutes, PIN lock, the
  launch build's code):** on Android 16.0 and on Android 15 alike the repeat rang (the ring service started
  at 6:30:00 and ran its minute) and did not wake the screen; Android logged no full-screen decision for it.
  It is not the bundling: a repeat updates the alert already in the shade, and Android looks at a full-screen
  intent once, when an alert first appears. So "repeats are full-screen at any hour" has no effect while the
  first alert is still there. In beta.3 and every version with repeats. A fix for it (take the old alert down
  and post the repeat as new) would go with the group key, if he wants one.
- **Not tested:** Android 16 from QPR1 on; a repeat after the first alert was swiped away.
- **Files (if a change is decided):** `modules/pit-alarms/android/.../Notifications.kt` (a group key per
  alert) with JUnit, or more if the alarm gets a screen of its own (review page P14).

### T-134 A repeat of an unanswered alert wakes the screen again
- **Jason (Thu 2026-12-03):** a 0.3.2 task, proposed. Not contingent on his phone: the fault is confirmed on
  Android 15 and 16.0 (T-133). Tested on Android 15, Android 16.0 and his phone before it merges. 0.3.1-beta.3
  is not held: the repeat rings.
- **Status:** Proposed, 0.3.2. Not started. No code before his word.
- **What is wrong:** a 10-minute repeat ("Still waiting: ...") rings but does not light the screen. The repeat
  updates the alert that is already in the shade, and Android looks at an alert's full-screen intent once,
  when the alert first appears. Runs and log lines: `docs/proposals/2026-12-03-second-alert-no-wake.md`, "The
  10-minute repeat".
- **Likely fix (his words):** post each repeat as a new alert: cancel, then notify, with a new id or the same
  id after the cancel, so the full-screen intent fires again. In `Receivers.kt` (the NAG branch) and
  `Notifications.kt`; the ring service holds the alert as its foreground notification, so the order of cancel,
  post and `startForeground` has to be tried (`RingService.kt`).
- **To check with it:** whether the same change also covers the Android 16.0 second-alert bundling (T-133): a
  re-posted repeat beside another unanswered alert is the second notification of the app again, so it may
  need the group key per alert as well. Also: Done and +15 min on the re-posted alert still reach the same
  step (the keys, not the notification id, carry that); a swipe still stops only the ring; the six repeats
  and the last "Cook needs you" alert; nothing flickers in the shade.
- **Tests:** JUnit first (a repeat is a cancel and a new post; its full-screen intent is set; Done, +15 min and
  swipe on it); then the emulator runs of T-133 again on Android 15 and 16.0 (one alert left 12 minutes; two
  alerts 3 minutes apart with the first left alone), then his phone.
- **Files (when built):** `modules/pit-alarms/android/.../Receivers.kt`, `Notifications.kt`, `RingService.kt`
  and their tests.
- **Size and who:** S to M, a Fable or Opus agent (native), the emulator runs by the main session.

### T-135 Adjust steps follow the food
- **Jason (Thu 2026-12-03, after his griddle cook with chicken breasts):** "15 minutes just does not work" for
  chicken breasts and wings. A 0.3.2 task, proposed, mockup first.
- **Status:** Proposed, 0.3.2. Not started. The step values are confirmed (2026-12-03). Next: the mockups, then his yes.
- **Today:** one step for every food. `src/screens/cook/CookOptions.tsx` has `const STEP = 15` for "Running
  behind or ahead"; the step card's Adjust opens the same sheet.
- **What:**
  - A per-food adjust step in `data/foods.json` (data, not code). **Confirmed by Jason (2026-12-03):** wings
    2 min, chicken breasts 2 min, tri-tip 5 min; brisket, St. Louis ribs, baby back ribs, pork butt and whole
    turkey 15 min. Still 0.3.2, mockup first, no build now. A user's own step per food is T-139 (later).
  - "Running behind or ahead" in Cook options uses the step of the next step's food. The Adjust button on a
    step card uses that step's food.
  - A cook that mixes foods (brisket and breasts): his suggestion is that the next step's food decides. So
    the stepper moves in 15 min while the brisket's wrap is next and in 2 min while the breasts' flip is next.
    To settle in the mockup: a step that belongs to no food (Fire the smoker, Serve) takes the smallest step
    of the foods still cooking, or the largest; what the buttons read when the step changes while the sheet
    is open; whether the shift already entered (say +30 min) stays when the step changes.
- **Not in this task unless he says so:** the alert's "+15 min" button and "Not yet, check again in 30 min"
  (both fixed today; the same complaint may apply to them for wings and breasts). The 5 min step of the Cook
  finished "fix the time" sheet.
- **Mockups first:** Cook options and the step card's Adjust with a 2-minute step for breasts, at 115% and
  130%.
- **Files (when built):** `data/foods.json`, `engine/rules.ts` (the schema) with a unit test, `src/lib/rules.ts`,
  `src/screens/cook/CookOptions.tsx`, `CookScreen.tsx`, their tests, SPEC.
- **Size and who:** S to M, an Opus agent, tests first.

### T-136 Probe battery on Live cook
- **Jason's idea (Thu 2026-12-03):** a 0.4.0 task, proposed, mockup first. The found screen already reads a
  wireless probe's battery from Home Assistant.
- **Status:** Proposed, 0.4.0 (on `ha-0.4.0` when built). Not started. Next: the mockups, then his yes.
- **What:**
  - Wireless probes only: no icon for a wired probe.
  - A small battery icon by the probe's name on its Live cook tile. Under 20% it turns the warning color
    with the word "Low"; at 10% or under, "Charge soon". Never color alone.
  - "Probes for this cook" at Start cook flags a probe under 20%.
  - A battery reading older than the stale rule, or from a probe that is offline, shows nothing. Seen on his
    phone: Probe 3 read 1% on 2026-12-02 while it was low and offline, and 77% on 2026-12-03 after charging in
    its base.
- **How it fits with T-128 (change a food's probe during a cook):** the picker T-128 opens from a tile is the
  natural place to show each probe's battery too, and a "Low" tile is a reason to swap; the two share the
  tile's tap area and its second line, so their mockups are drawn together. T-136 alone adds nothing to tap.
- **Mockups first:** Live cook's tiles at normal, Low and Charge soon, and the Start cook flag, at 115% and
  130% (the tile row already wraps at 115% with a long second line: `tools/device/out/t050-2026-12-02/`).
- **Files (when built):** `src/lib/ha/live.ts` (the battery entity beside the temp, its age), `engine/probe.ts`
  if the stale rule is shared, `src/screens/cook/ProbeTiles.tsx`, `src/screens/plan/ProbesSheet.tsx`, the kit's
  icons, their tests, `docs/HA-INTEGRATION.md`.
- **Size and who:** M, an Opus agent, tests first; the phone check is his (a probe's real battery).

### T-137 A probe tile shows how close the food is to its target temp
- **Jason's idea (Thu 2026-12-03):** chicken at 165F, a "getting close" look at 155F, another at 160F. Later
  (after 0.4.0), proposed.
- **Status:** Proposed. Phase: Later, no version. Not started.
- **Needs first:** a target temp per step in `data/foods.json`. There is none today, and alpha.2 left
  `nextTempEvent` out for that reason (T-050). Chicken 165F (the FSIS default, decided 2026-11-19); the
  brisket's wrap check about 165F and its finish about 200 to 205F; the rest from the food research. The
  thresholds are relative to each step's target and live in the data.
- **What:** a look on the tile only, as the food nears the step's target. Never color alone: color plus words
  ("10F to go", "Almost", "Done"), in both themes and all palettes (T-087's roles and its contrast test).
- **Not part of this task, an open question for him:** an alarm driven by temperature. Alerts ring by time
  today, and such an alarm would have to work with the app closed, which reading Home Assistant from the app
  does not do.
- **Also to settle:** a range as a target (200 to 205F); what shows when the probe is in a different food than
  the step's; Celsius; how it sits with the battery (T-136) and the stale line on the same tile.
- **Mockups first.** Size and who: not sized.

### T-138 0.3.1-beta.4: the launch build gets the palettes and light mode
- **Jason (Thu 2026-12-03):** the launch build becomes 0.3.1-beta.4 = beta.3 + palettes A, B, C + light mode
  + the Colors and Mode picker. No Home Assistant, no 0.3.2 stack, no alarm-wake fix (T-134).
- **Gates, or beta.3 goes to review unchanged:** (1) alpha.5 passes his phone check; (2) beta.4 reaches the
  closed testers by about 2026-12-06, for a few days of use before review around 2026-12-08.
- **After launch, in this order:** 0.3.2 (T-084, T-085, T-088, T-123, T-126, T-134, T-135), then 0.4.0 (Home
  Assistant and its tasks).
- **Status:** **in progress** since 2026-12-03, about 2:05 PM, on his word ("alpha.5 is good. Start the beta.4
  port now", T-132 included). His word came before alpha.5 was on his phone (installed 2:15 PM), so it is
  not the phone check gate 1 names; Claude said so and started, the port being local. Nothing is pushed,
  tagged or uploaded by Claude: he uploads the bundle himself. Today's usage budget is 65% of the week for
  this (his call, one day); if the port cannot finish under it, stop at a clean point and say what is left.
- **The port (2026-12-03, an Opus agent, about 2:05 to 2:15 PM):** `release-0.3.1-beta.4` is the tag plus 18
  commits, tip `ee5e255`; on it tsc, Prettier and ESLint clean and Jest 1866 of 1866 (the agent's runs; the
  gate is the main session's). The gate on the branch (main session, 2:36 PM, at `a547f9f`): 6 of 6, Jest
  1866, the Android tests included, so the new Kotlin file compiles and is found. Before it: a first run
  failed Snyk on four findings in build tooling (cross-spawn, ws), fixed on `main` on 2026-12-01 after the
  tag, so that lockfile commit (`d62e687`) is picked onto the branch as `a547f9f` (the lockfile now equals
  `main`'s); a second run had one Jest timeout under load in a test the port does not touch
  (`SmokerPicker.test.tsx`) and was rerun once, as his rule says.
  - **Ported** (source on `ha-0.4.0`, then the new commit): `2fce439` `1b27177`, `9615756` `7dd84ce`,
    `4fe9355` `cf8510c`, `036bc0c` `9f62e60`, `f9426af` `67b7f1c`, `9dd1fb9` `1faeb23`, `ed36973` `2198a2b`,
    `836693b` `f37b4ef`, `b7f41d7` `3bc73d9`, `594329b` `5a08087`, `700e317` `f41c33b`, `5790d10` `97db7c6`,
    `8513e0e` `d3a08e8`, `165edbd` `2e3f255`, `c61ba17` `9b78598`, `0cc5209` `d28824a`, `7baa0da` `3b72428`,
    and T-132 `f6dfe7a` `ee5e255`.
  - **Left out:** the Home Assistant commits (`43f7d0f`, `6804732`, `efe0f9e`, `bb5ed03`) and everything
    under them; in the ported commits by hand: the cook-test variant (its tests, `COOK_TEST` and
    `proUnlocked` in `_layout.tsx`), the 0.3.2 stack's pieces (`is24Hour` in Kotlin and `index.ts`,
    `ClockSetting`, the keyboard-taps sheet test), Home Assistant's pieces (Gear's `ha` prop, sheets and
    imports, `HaLeftovers`, the secure-store plugin, the scan test's allow-list entry, which is now empty).
    beta.3's own "Home Assistant, Coming later" row stays as it is.
  - **One stop, and the decision (main session; Jason told, his to reverse):** the native light-mode commit
    (`700e317`) puts its hooks in `PitAlarmsPackage.kt` and needs appcompat on the module's class path; both
    first came with the no-redirect work (T-046) on `ha-0.4.0`. On the release branch the file is new with
    the theme hooks only (no redirect code), and `build.gradle` gets the one line
    `implementation 'com.facebook.react:react-android'` (React Native itself, already in the app; no new
    library in the APK). No Home Assistant code is ported.
  - **Looked for the other way round:** nothing at the tag that the sweeps never saw (no hex colors in
    `src/` or `app/` outside the palette data, no opacity suffixes, no accent used as text; no screen exists
    only at the tag).
- **Gate 1 passed (Jason, 2026-12-03, about 2:20 PM):** his phone check of alpha.5.
- **The release build and its checks (2026-12-03, main session):** `release/pitplanner-0.3.1-beta.4.apk` in
  the worktree `.claude/worktrees/beta4`, built from `d5e36f8` (the port, the lockfile fix, the return into
  the picker), 0.3.1-beta.4 (301304), the release certificate, the gate inside the build 6 of 6; SHA-256
  `d7b3f9dae19d31061d5836c01cee458a4c1a847bb49af6c726b731ebae09c0c9`. The bundle: `release/pitplanner-0.3.1-beta.4.aab` there, built 3:34 PM from the same commit, the gate inside 6 of
  6 (no timeout), SHA-256 `3748b362877c5603c35e26a4a14a1f919872ea4490ba4d8949e2cb34f56f1f57`, with its mapping file and manifest report;
  the same 12 permissions as beta.3's bundle. The signing settings were linked into the worktree for the two
  builds and the link removed after.
  On the emulators with the APK: over 0.3.1-beta.3 with its data Pro stays on ("On. You had Pit Planner
  before Pro. Thank you."); a cook's 9 alarms identical through 6 palette and Mode changes, the same
  process, the app back in the Colors sheet each time and not at a later cold start; 13 restarts with that
  cook running and A dark forced on a phone set to light: alarms back 3 to 7 s after boot before the app
  was opened, Pro on at the first screen, 13 of 13 (`release-reboots-13.txt`); a clean install on the
  Android 14 emulator is free, opens light on a phone set to light, shows Pro on B and C, and B opens the
  Pit Planner Pro sheet. Contrast on the six sets is the gate's test. Not checked on an emulator: a Mode
  change on the free install (taps missed; not gated in code, covered by the picker's tests) and alarms
  through the update itself (the cook there had none left). Pictures, `tools/device/out/beta4-2026-12-03/`:
  30 of the release build in the six sets, `pro-row-six-sets-115.png` (T-132), `picker-reopened-b-light-115.png`,
  the upgrade and clean-install views. Seen: after the picker is closed Gear sits with the Colors row at the
  bottom edge, its second line under the tab bar's fade.
- **The store's six, shot and shown to him (2026-12-03, 3:41 PM; his change of about 3:32 PM: today, right
  after the bundle):** `tools/device/out/store-0.3.1-beta.4/` (git-ignored; nothing uses them until he says):
  `pitplanner-0.3.1-beta.4-store-01-plan.png`, `-02-live-cook.png`, `-03-add-food-pro.png`,
  `-04-food-details.png`, `-05-cook-options.png`, `-06-colors.png` and `contact-sheet.png`. A dark, the
  release build, status bar cropped. Play's rules, looked up that day (2 to 8 phone screenshots, PNG or
  JPEG, 8 MB at most, each side 320 to 3,840 px, the long side at most 2.3 times the short one, no
  transparency, not stretched; 9:16 at 1080 x 1920 or more recommended): each file is an RGB PNG of
  1269 x 2256 (exactly 9:16), 146 to 198 KB, the 1080 x 2248 capture centered on A dark's background with
  94 px at each side. 01, 02, 04 and 05 are from the install that has Pro (the emulator's clock set to
  Saturday 6:23 AM for the cook and put back); 03 and 06 are from the free install on the Android 14
  emulator, so they show the Pro tags. His to judge: 05 has an "Undo" row (the fire step had just been marked
  done), 06 has Mode on Dark, 04 names the Pit Boss 820, and whether he wants the margins.
- **Two reshot on his word (2026-12-03, about 3:50 PM; he keeps 02, 03, 04 and 06):** the same build and
  rules. `pitplanner-0.3.1-beta.4-store-01-plan-v2.png`: one food on the menu (brisket), so the Fire smoker,
  Pellets and Conflicts tiles show whole with their values above Start cook. `-05-cook-options-v2.png`:
  before any step is done (no Undo row), +30 min set, so "Keep serve at 5:00 PM, use up hold time", "Move
  serve to 5:30 PM, tell the family" and the hold line ("Brisket hold drops from 1 hr to 30 min. Still OK.")
  show. `contact-sheet-v2.png` has the six in order. The first 01, 05 and contact sheet are in `replaced/`
  there. All six checked again: RGB PNG, 1269 x 2256, 146 to 191 KB.
  **Seen in 05-v2, the app's doing:** at the emulator's 115% text size the second choice's small line reads
  "tell the"; "family" is cut off (the label wraps and the button does not grow). The same code as beta.3.
  It is T-142 now (0.3.2).
- **05 reshot at 100% text size on his word (2026-12-03, 4:00 PM):** the emulator's text size set to 100%
  for this one picture and put back to 115% after (read back: 1.15). The same state: +30 min, Keep serve
  selected, no Undo row. At 100% "tell the family" shows whole, so 05 stays and the set is six:
  `-01-plan-v2`, `-02-live-cook`, `-03-add-food-pro`, `-04-food-details`, `-05-cook-options-v3`,
  `-06-colors`, and `contact-sheet-v3.png`. 05-v2 and the v2 contact sheet are in `replaced/`. All six
  checked again: RGB PNG, 1269 x 2256, 146 to 190 KB. 05 is the only one at 100%; the other five are at 115%.
- **Jason (2026-12-03, about 4:15 PM), for Friday, first:** the store's 01 to 04 and 06 are shot again at 100%
  text size, the same states, names `-v4`, a new contact sheet, so all six match 05-v3. Then the site's 15,
  also at 100%. The emulator's text size goes back to 115% after each run (`settings put system font_scale`,
  read back).
- **A Mode change on the free install, seen while shooting (Friday's item, done early):** Dark on the free
  install restarted the app, came back into the picker and drew A dark; back to System the same.
- **Left, in Jason's order (2026-12-03, about 3:30 PM):** the store's six screenshots (done, above), shown to him
  first (the listing's own screens are not in the repo, so his list: Plan, Live cook with the timeline, Add
  food with the Pro tags, a food's details, Cook options, the Colors picker; A dark, release build, Play's
  size rules checked); Friday 12-04 the site's 15 pictures (`pro-site` branch, new names, a bumped `?v=`,
  no merge, no push), then the emulator check of a Mode change on a free install; next week the guide's 26.
  His: the upload, and the tag with his yes. The release notes and the Play text: `docs/release-notes/0.3.1-beta.4.md`.
- **The build, once he says so:**
  1. A release branch from the tag `v0.3.1-beta.3` (`73f82eb`), `release-0.3.1-beta.4`. The theme work is
     ported from `ha-0.4.0`: the palettes, light mode, the picker and its Mode row, the saved choice read at
     startup through `index.js`, restart-to-apply, the native palette and mode storage and the alert accent,
     the window and splash background, the contrast test, the oven label and the lane roles. Left out: every
     Home Assistant file, text, task and test, and the cook-test variant's changes. The port list and the
     left-out list go in the report. If a theme commit depends on Home Assistant code: stop and tell him.
  2. Version 0.3.1-beta.4, version code 301304. Pro, billing, grandfathering as in beta.3; B and C are Pro
     (a free user who taps one gets Gear's upgrade sheet).
  3. The gate. On the emulator with the release build: Pro at a cold start (13 reboots with a stored
     purchase), a running cook's alarms through reboots and through palette and Mode changes, contrast on all
     6 sets, the free path (B and C show Pro and open the upgrade sheet), grandfathering on an upgrade over
     beta.3 with data.
  4. Pictures from the release build, A dark, status bar cropped: the store listing screenshots (the same
     screens as today's listing, new names; he sees this set before anything else uses it), the user guide's
     pictures, the site's 15 screenshots (on the site repo's `pro-site` branch only, new file names, a bumped
     `?v=`; not merged, not pushed).
  5. `npm run release --bundle`: the AAB and the APK for 301304, paths and SHA-256.
  6. His Play steps for beta.4 in HANDOFF: upload to Closed testing - Alpha (it replaces beta.3 there, still
     not sent), the release notes text, the 12-08 list, send beta.4 for review, promote beta.4 (never beta.2
     or beta.3) to production; a line for the tester email about the new colors and light mode.
- **Files:** the port touches `src/theme/**`, `tailwind.config.js`, `global.css`, `index.js`, `package.json`,
  `app/_layout.tsx`, `app.config.ts`, `modules/pit-alarms/**`, `src/platform/palette.ts`, the kit, the screens'
  color reads, Gear and the picker, their tests; `docs/guide/*.png`, README, RELEASING, the release notes.
- **Size and who:** L. The port by the main session with agents where files do not overlap; the device checks
  and pictures by the main session.

### T-139 A user can change a food's adjust step
- **Jason (Thu 2026-12-03):** a Later task, proposed. Wait until someone asks for it.
- **Status:** Proposed, later. Not started. Needs T-135 first.
- **What:** in a settings screen, a user sets the adjust step of a food. It is an override on that food's
  default in `data/foods.json` (T-135), kept on the phone like the rate overrides; without one the default
  applies.
- **Before any build:** where the setting lives (no screen for it is in the mockups or SPEC: ask Jason),
  the allowed steps, whether a backup file carries it. A stored override needs a new migration.
- **Size and who:** S to M once T-135 is in. Mockup first.

### T-140 Home Assistant: "Set up", "Live" and a switch to pause it
- **Jason (Thu 2026-12-03):** a 0.4.0 task, proposed, mockup first. Not for beta.4.
- **Status:** Proposed, 0.4.0. Not started. Next: the mockups, then his yes.
- **Why:** the Home Assistant sheet's "Status: Connected" reads as an open connection, but the app connects
  only while Live cook or the Home Assistant sheet is on screen.
- **What:**
  1. Status wording: "Set up" when the app is linked and idle; "Live" with "Updated N s ago" only while it
     is reading.
  2. A "Use Home Assistant" switch at the top of the sheet. Off pauses it: no probe sheet at Start cook, no
     tiles on Live cook, no offline banner. The token, the address and the sensors stay. Gear's row says
     "Paused". Disconnect stays as the full removal.
- **Mockups first:** the sheet set up, live and paused; Gear's row paused; Start cook with Home Assistant
  paused.
- **To settle in the mockups:** Gear's row line when set up and idle (it reads "Connected, N sensors"
  today); what a cook already running with probes does when the switch goes off; whether T-131 (Gear reads
  "Connected" after a redirect on the socket) is answered by the same wording.
- **Files (when built):** the Home Assistant sheets and Gear's row on `ha-0.4.0`, `src/lib/ha/**` for the
  paused state (a stored setting), Start cook's probe step, Live cook's tiles and banner, their tests, SPEC.
- **Size and who:** M. Mockups by the main session; the build by an Opus agent, tests first.

### T-141 After the reopened Colors picker closes, the Colors row is clear of the tab bar
- **Jason (Thu 2026-12-03):** recorded for 0.3.2. beta.4 is not rebuilt for it.
- **Status:** To do, 0.3.2. Not started.
- **What was seen** (0.3.1-beta.4's release build on the emulator, 2026-12-03;
  `tools/device/out/beta4-2026-12-03/gear-after-picker-closed-b-light-115.png`): after a palette or Mode
  change the app comes back into the Colors picker (T-087). When that picker is closed, Gear sits with the
  Colors row at the bottom edge, its second line under the tab bar's fade.
- **What it should do:** scroll the row clear of the fade, so the whole row shows above the tab bar.
- **Where:** `src/screens/gear/GearScreen.tsx` (`InView`, which uses the kit's `useReveal` with a 16 dp
  margin; the margin does not count the tab bar's fade). A test first: the scroll offset leaves the row's
  bottom above the fade.
- **Size and who:** S, an Opus agent or the main session, with the other 0.3.2 work.

### T-142 Cook options: the serve choice buttons grow when their small line wraps
- **Jason (Thu 2026-12-03):** a 0.3.2 task. Belongs with the 130% layout work (the 130% footer layout listed
  for 0.3.2). Not for beta.4.
- **Status:** To do, 0.3.2. Not started.
- **What was seen** (0.3.1-beta.4's release build on the emulator at 115% text size, 2026-12-03; the same
  code as beta.3; `tools/device/out/store-0.3.1-beta.4/replaced/pitplanner-0.3.1-beta.4-store-05-cook-options-v2.png`):
  in Cook options with a shift set, the two choice buttons are "Keep serve at 5:00 PM, use up hold time" and
  "Move serve to 5:30 PM, tell the family". The second one's small line wraps and shows "tell the"; "family"
  is cut off, because the button does not grow. At 100% it fits on one line.
- **What it should do:** the buttons grow to fit their text, both the same height, nothing cut. Check at
  115% and 130% (the font size rule: nothing is cut at any size).
- **Where:** `src/screens/cook/CookOptions.tsx` and its test; a screen test first that fails at 115% and
  130% today. Emulator pictures at both sizes.
- **Size and who:** S, with the 130% layout work, an Opus agent, tests first.

### T-143 Take the real fixes for `domutils` and `plist`
- **Jason (Wed 2026-12-23):** a 0.3.2 task, with the three exceptions SE-005, SE-006 and SE-007.
- **Status:** To do, 0.3.2. Waits for `react-native-svg` and Expo to ship them.
- **What:** `domutils` 4.1.0 or later (through `react-native-svg`'s `css-select`) and `plist` 5.0.1 or later
  (through Expo's `@expo/config-plugins`, `xcode` and `simple-plist`). Neither package is in the app.
- **When:** at each `react-native-svg` or Expo upgrade, and before the ignores expire on 2027-02-21.
- **Done when:** `npm ls domutils plist` shows the fixed versions, the matching `.snyk` ignores are deleted,
  SE-005 to SE-007 are marked closed with the commit, and the gate passes.
- **Size and who:** S, the main session.
