# Light theme: sizing (2026-12-02)

Read-only count of what a light mode touches. Light follows the phone, is free, ships in 0.4.0 with Home
Assistant (T-087). Custom colors (Pro) come later. All counts are from `main` unless a branch is named. The
commands are at the end.

## Answers (Jason, 2026-12-02 and 2026-12-03)

The numbers below are to section 9's questions.

Added 2026-12-03 (his decisions; the values, the mapping of all 35 tokens, the clashes and the contrast are in
`docs/proposals/2026-12-03-palettes.md`):

- **7. Palette: three palettes, not one.** A "Charcoal and Amber" (the new default, free), B "Night and Blue
  Flame" (Pro), C "Smoke and Sage" (Pro). Today's brown-black and soft orange is dropped, not kept as an
  option, so the site's light palette is not the direction. The recommendation under 7 below is replaced: a
  separate `accentText` role is the darker accent for text in light; filled buttons keep `accent`.
- **1, extended. The setting is Colors (A, B, C) x Mode (System, Light, Dark): 6 color sets.** The picker is
  swatch tiles with a mini preview, not a plain drop-down; B and C show a Pro tag for free users.
- **4, replaced. Pictures.** With 0.4.0 the website gets a palette switcher (A, B, C) next to its light and
  dark switch; its own colors and all its screenshots change with it, in all 6 sets, not before 0.4.0 ships.
  The store listing keeps A dark (Play shows one set). The user guide in the repo keeps A dark (his to
  confirm). Shipped pictures come from the rig, never from recolored screenshots: anti-aliased edges and
  semi-transparent layers do not map, one dark color plays two roles in light mode, and dark to light is an
  inversion. Task 10 of section 8 is no longer 0 pictures: the inventory and the capture plan are
  `docs/proposals/2026-12-03-picture-inventory.md` (T-130).
- **Custom colors (T-127)** stay Pro and later, on the same roles.
- **Size, with 6 sets and the Kotlin side:** about 10 to 11 agent sessions for the code (range 9 to 14), about
  25% of a week's usage (range 20 to 32%). Was 8 to 9 sessions (range 8 to 12) and about 20%. Added: the role
  table and the contrast test hold 6 sets (+0.5); the picker with swatch tiles, Pro tags, the way to Pro and
  the fall back to A when Pro is off (+1, in place of the plain row); the notification accent follows the
  chosen set, kept in the alarm module's own store because an alert is built while the app is not running,
  with JUnit (+0.5 to 1); the window background and the bar icons follow the set at run time (+0.5); done
  already with the A dark preview in 0.4.0-alpha.3: the A dark values and the pure contrast function (-0.5).
  The pictures are sized apart, in the picture inventory.
- **Still open:** 3 (icon and splash; the A dark preview leaves the icon alone), 6, 8.

Answered:

- **1. Follow the phone, plus a System / Light / Dark choice in Gear.** Task 11 of section 8 is in. The row in
  Gear needs a mockup and his wording (Gear is one of the four mockups of answer 5). No migration: the choice is
  kept with the other settings.
- **2. The full-screen alarm follows the theme.** Not always dark. No screen-level override.
- **4. The guide and the store pictures stay dark only.** Task 10 is 0 pictures. Not said: the site's 15 rig
  pictures, and how many store screenshots there are. **Replaced on 2026-12-03, above:** the site shows all 6
  sets, the store and the guide keep A dark.
- **5. Mockups for 4 screens first, in light: Plan, Cook, Gear and a sheet.** Not all 20.

Not answered yet. The reviewer's recommendations, **proposed, not confirmed**:

- **3. Icon and splash:** keep the icon; the splash follows the theme only if that is cheap.
- **6. Splitting the shared roles:** no visible change in dark.
- **7. Palette:** text accents use a darker orange where the 4.5:1 contrast test needs it; filled buttons may
  keep the ember. **Answered on 2026-12-03, above:** three palettes, the ember is dropped.
- **8. Timing:** start after 0.3.2 merges and after the 4 mockups are answered.

What the answers of 2026-12-02 did to section 8: the code is tasks 1 to 6, 8 and 11, about 8 to 9 agent
sessions (range 8 to 12); the mockups are 4 screens, not 20; the pictures are 0. The usage estimate stays at
about 20% of a week. With the answers of 2026-12-03: 10 to 11 sessions (range 9 to 14), about 25% of a week,
and the pictures are their own job (T-130).

Headline:

- 0 hard-coded colors in screens and the kit. All 35 color values live in `src/theme/tokens.ts`.
- 38 source files use colors (86 token reads and 119 Tailwind theme classes). Only 5 kit files build styles at
  import time, which a theme switch has to change.
- 21 guide pictures, 20 mockups, 5 fidelity pictures, 29 site pictures, 23 proposal mockups, 1 other.
- Estimate: about 8 agent sessions for the code (range 7 to 11), plus the main session's mockups, device pass
  and pictures. About 20% of a week's usage (range 15 to 25%). Confidence: medium on the code, low on the
  mockups.
- Counted by a Sonnet agent, read only; the main session reran the color, Kotlin and picture counts (they
  agree) and corrected section 8 and two claims (marked "Main session").

## 1. Colors in code

Scope: `app/`, `src/` (the kit is inside `src/components/kit/`). A color is a hex value (3, 4, 6 or 8 digits),
`rgb()`, `rgba()`, `hsl()`, `hsla()`, a quoted named color, or a Tailwind arbitrary color class
(`bg-[#...]`). Comment lines are skipped.

| Measure | Source | Tests |
|---|---|---|
| Occurrences | 36 | 3 |
| Files | 2 | 1 |
| Distinct values | 35 | 3 |

- Source: 35 of the 36 are in `src/theme/tokens.ts` (33 hex, 2 `rgba()`). The 36th is the template string in
  `src/theme/color.ts` (`withAlpha`), which is code, not a value. Real literal values outside the token file:
  0.
- Tests: all 3 are in `src/theme/tokens.test.ts`: `'transparent'`, `'rgba(255, 143, 74, 0.16)'`, `'orange'`
  (the last is a bad-input case for `withAlpha`).
- Both counts: `'transparent'` counts as a color in tests only (1 of 3; 2 without it). In source it appears
  only in `tailwind.config.js` (1) and as the class `border-transparent` (2 uses). Not counted above.
- Tailwind arbitrary color classes (`bg-[#...]`): 0. (Arbitrary size classes exist, such as `rounded-[10px]`.)
- Outside `app/` and `src/`: `app.config.ts` has 0 literals (it imports `colors.bg`). `tailwind.config.js`
  has 1 (`transparent`). Kotlin and XML are in section 3.

A theme module already exists:

- `src/theme/tokens.ts`: 27 `colors` plus 8 `statusColors` = 35 color tokens. `src/theme/color.ts`
  (`withAlpha`, `#rrggbb` only) and `src/theme/navTheme.ts` read it.
- `tailwind.config.js` builds the NativeWind palette from it (it replaces Tailwind's palette, so only token
  names exist as classes). `app.config.ts` reads it for the splash, status and icon background.
- All 35 tokens are used somewhere. No unnamed color exists.

Share through the theme (outside `tokens.ts`):

| Way a color is used | Count | Files |
|---|---|---|
| Token reads (`colors.x`, `statusColors.x`) | 86 | 24 |
| Tailwind theme classes (`bg-surface`, `text-ink-2`, ...) | 119 | 24 |
| Literals | 0 | 0 |
| Files with either | 38 | |

So 205 of 205 color uses go through the theme (100%). Of the 86 token reads, 16 call lines are `withAlpha`
(ripples, pressed states, the band fill, the lane divider).

Per-file table of literals (every file that has any; there are only 3):

| File | Occurrences | Distinct |
|---|---|---|
| `src/theme/tokens.ts` | 35 | 35 |
| `src/theme/color.ts` (template string, not a value) | 1 | 0 |
| `src/theme/tokens.test.ts` (test) | 3 | 3 |
| others: 0 files, 0 values | 0 | 0 |

Token reads by file (where the code, not the classes, names a color; top 10 of 24): `input.tsx` 18, `text.tsx`
12, `surfaces.tsx` 7, `button.tsx` 5, `rows.tsx` 5, `icons.tsx` 4, `setup.tsx` 3, then 2 or 1 each.

What this means for the work: the hard part is not hunting literals. It is that the theme is one fixed set of
values read at import time:

- `tailwind.config.js` bakes the hex values into the classes at build time.
- 9 module-level constants and 5 `StyleSheet.create` blocks (kit: `sheet.tsx`, `controls.tsx`, `input.tsx`,
  `Lanes.tsx`, `surfaces.tsx`) read `colors.x` once at import. They will not change when the phone changes.
- 8 `RIPPLE` and `BAND_FILL` style constants use `withAlpha(colors.x)` at import.
- `navTheme.ts` is a constant (`dark: true`).
- `app/(tabs)/_layout.tsx` and `app/_layout.tsx` read `colors.bg` and `navTheme` directly.
- `tokens.test.ts` compares the tokens with `legacy/src/ui/ui.css`, which T-039 deletes. That test needs a
  frozen copy of the dark values anyway.

## 2. Roles

The token file already names the roles. Grouped (35 values, 12 groups):

| Role | Tokens (dark value) | Uses (reads / classes) |
|---|---|---|
| Background | `bg` #131211, `bgDeep` #0a0909 | 2 / 14 (`bg-bg` 5, `bg-background` 9) |
| Nav bar | `nav` #1b1917 | 0 / 1 |
| Card | `surface` #1f1d1b | 2 / 10 |
| Raised card | `surface2` #2a2725, `surface3` #2e2b28 | 0 / 13 |
| Open field | `fieldOpen` #171514 | 1 / 1 |
| Outline and divider | `outline` #4a4541, `outline2` #5a544f, `divider` #3a3633 | 2 / 21 |
| Text | `text` #f1ebe5 | 14 / 1 |
| Text 1 and 2 (body, muted) | `text1` #d8cfc7, `text2` #b5aba2 | 16 / 3 |
| Tertiary text | `text3` #8a8079 | 3 / 2 |
| Accent | `accent` #ff8f4a, `accentHi` #ffb07f | 19 / 14 |
| On-accent | `onAccent` #23130a | 5 / 1 |
| Accent container (tonal) | `accentContainer` #4a2e1c, `onAccentContainer` #ffd3b5, `emberSoft` #3a2619, `result` #2b1d14 | 3 / 14 |
| Griddle | `griddle` #8ec2f0, `griddleContainer` #1c2b38 | 2 / 2 |
| Success | `ok` #9bd18b, `okContainer` #1f2a1c | 3 / 3 |
| Warning | `warn` #ffd27a, `warnContainer` #2e221a, `goldContainer` #3a3018 | 4 / 6 |
| Error | `error` #ff9a86, `errorContainer` #3a1c18, `onErrorContainer` #ffd9d2 | 2 / 4 |
| Overlay (scrim) | `scrim` rgba(10,9,9,.6), `scrimMenu` rgba(10,9,9,.7) | 0 / 2 |
| Timeline bars | `accent` (smoke), `laneSmoke2` #c9733f, `laneHot` #f2603f, `griddle`, `surface3`/`outline2` (oven), `text3` dashed (hold) | 0 / 4 |

Values with no role: none. Every value has a token name. What does not fit cleanly is how some roles are used.
These are role overloads that must be settled before a user can recolor anything:

- Pro dimmed: not a color token. Dimmed Pro items and disabled buttons use opacity and `text3`, not a role.
  Needs its own role (or a stated rule) so a custom color cannot break it.
- `bg-ink` (`text` used as a fill) in `Lanes.tsx` line 125: the "now" line. Text color used as a graphic. Wants a
  `nowLine` role.
- `border-ink-3` (`text3`) in `Lanes.tsx` line 42: the dashed hold bar. Wants a `laneHold` role.
- `bg-outline-2` in `Lanes.tsx` line 41 (oven bar) and `sheet.tsx` line 313 (the sheet handle): one value, two
  meanings (a lane bar and a grabber).
- `ember-on-container` as a border in `Lanes.tsx` line 116 (the shared-time band) and `BAND_FILL`
  (`onAccentContainer` at 8%): a text role used as a graphic.
- `bgDeep` at 35% as the lane divider (`Lanes.tsx` line 215): a background role used as a line.
- `text` at 8% and 12% as ripple and pressed overlay (7 `RIPPLE` constants, `controls.tsx`): needs an `onSurfaceRipple`
  style (it must be dark-on-light in light mode, so `text` alpha works, but only if it resolves per theme).
- `onAccent` as the foreground of `destructive` in `tailwind.config.js`: on-error is the same value by luck.
- `accentHi` is used for the nav primary and the focus ring. In light mode it is likely not "higher".
- `bg-bg` and `bg-background` are two class names for one value (5 and 9 uses). `app/dev/spike.tsx` uses
  `bg-ember-soft` (a dev screen).
- Container pairs: `okContainer` has no `onOkContainer`, `warnContainer` and `goldContainer` have no on-color.
  Today the text on them is `ok`, `warn`, `text`. In light mode those pairs need contrast checks per pair.

## 3. Native and other surfaces

| Surface | File | Hard-coded now | What light needs |
|---|---|---|---|
| App theme and Play default | `app.config.ts` line 66 | `userInterfaceStyle: 'dark'` | `'automatic'`. This also makes the native window follow the phone. |
| App background (native window) | `app.config.ts` lines 67 and 76 | `backgroundColor: colors.bg` (root and adaptive icon) | Root background per scheme via `expo-system-ui` (installed) or expo-router. Adaptive icon background: see question 3. |
| Splash screen | `app.config.ts` line 87 (`expo-splash-screen`) | `backgroundColor: colors.bg`, image `icon-foreground.png`, width 200 | Add the plugin's `dark` variant (so light is the default, dark an override). The flame must show on both. `assets/splash.png` and `assets/splash-dark.png` exist but are not referenced (0 hits in `app.config.ts`). |
| Status bar | `app/_layout.tsx` line 100, plugin `['expo-status-bar', { style: 'light' }]` | light icons | `style="auto"` or by scheme. The plugin value is the cold-start state. |
| Navigation bar (gesture bar) | not found: no `expo-navigation-bar` in `package.json`, no `navigationBar` in `app.config.ts` | follows system | Check on the device that the 24 dp gesture area looks right on a light background (edge-to-edge). |
| Navigation theme | `src/theme/navTheme.ts` | `DarkTheme`, `dark: true`, tokens | A function of the scheme (`DefaultTheme` base). `app/_layout.tsx` line 108 and `app/(tabs)/_layout.tsx` line 47 read it. |
| App icon (legacy and adaptive) | `assets/icon-only.png`, `icon-foreground.png`, `icon-background.png`, `assets/brand/app-icon*.svg` | the dark brown `#131211` and flame `#FF8F4A` (SVGs: 5 and 9 uses) | Launcher icons do not follow a theme (themed icons need a monochrome layer, not present). Decide to keep (question 3). |
| Notification small icon | `modules/pit-alarms/android/src/main/res/drawable/ic_stat_pit.xml` | `#FFFFFFFF` flame | Nothing. Android tints it; it must stay white. |
| Notification accent color | `Notifications.kt` line 84, `setColor(0xFFFF8F4A.toInt())` | the dark accent | The system draws it on the notification's own (system) background. It works in both modes. Decide if it should be the light accent (question 3). Contrast of `#ff8f4a` on a light shade is poor, but it is used as an icon tint only. |
| Ring service and alarm | `RingService.kt`, `AlarmSound.kt` | none (searched `Color`, `0xFF...`, `#hex`, `Theme`) | Nothing. |
| Full-screen alarm "screen" | `Notifications.kt` line 104, `setFullScreenIntent(open, true)` | opens the app (the launcher activity) | It is the JS app itself, so it follows the JS theme. There is no Kotlin layout, no `colors.xml`, no `themes.xml`, no `styles.xml` in `modules/` (`res/` has only `drawable/` and `raw/`). The lock-screen look is whichever scheme the phone is in; see question 2. |
| Other Kotlin modules | `pit-billing`, `pit-legacy`, `pit-share` | none (no color, no UI) | Nothing. |
| Config plugins | `plugins/*.ts` | none (no color) | Nothing. |
| Date and time pickers | `@react-native-community/datetimepicker` is a dependency | not used in `app/` or `src/` (0 imports) | Nothing now. If one is added, it follows the system theme. |
| Share sheet, file pickers, system dialogs | `expo-sharing`, `expo-document-picker`, `pit-share`, system permission screens | system-drawn | They follow the phone already. They are dark/light mismatched with the app only while the app is dark-only; light mode fixes that. |
| `react-native-svg` icons | `src/components/kit/icons.tsx` | none; an icon takes `color` or its container | Reads the same token reads as above (4 reads). |
| Reusables components | `src/components/ui/button.tsx`, `text.tsx` | token reads (5 and 12) | Same conversion as the kit. |

## 4. Pictures

| Group | Files | Made by | Redo cost |
|---|---|---|---|
| `docs/mockups/*.png` | 20 PNG (390x844 at 2x) | hand-made canvas, exported (link in `README.md`) | Hand. A light canvas set is a design job. |
| `docs/mockups/source/*.dc.html` | 20 (plus `canvas.json`) | the canvas artboards, need the canvas runtime | Hand. |
| `docs/guide/*.png` | 21 PNG, 26 `<img>` in `USER-GUIDE.md` | device rig (emulator, dev build, 115%, seeded data, status bar cropped; T-066) | Cheap: a rig run with the phone in light. |
| `docs/fidelity/*.png` | 5 PNG | device rig (`tools/device/run.sh` writes them) | Cheap. |
| `docs/screenshots/` | 1 JPG (`pitboss_001.jpg`) | a photo/screenshot, not the app | Not applicable. |
| Store listing screenshots | not found in the repo (searched `docs/`, `tools/`, `scripts/`, `release/`, repo-wide for `listing`, `feature graphic`, `play`; the listing text lives in Play Console, see `docs/HANDOFF.md` line 30 and `docs/design/TASKS.md` T-120) | Jason, in Play Console | Count unknown. Ask Jason. |
| Site pictures (`pitplanner-site`) | 29: `img/` 15 WebP, `review-shots/` 12 PNG, `icon.png`, `og.png` | `img/` are WebP of rig pictures (1 untracked: `hero-plan.webp`); `review-shots/` are page screenshots of the site | Cheap for `img/` (rig, then convert to WebP); `review-shots/` are not app pictures. `og.png` and `icon.png` are brand art. |
| Proposal mockups under `docs/proposals/` | 23 PNG and 23 HTML (in `2026-11-17-temp-step/` and `2026-11-30-pro-plan/`) | hand-written HTML rendered to PNG | Not redone: they are records of decisions. |

Pictures that a "show both" choice would redo: 21 guide + 5 fidelity (rig) + 15 site WebP (rig) = 41 cheap;
20 mockups + 20 source HTML = hand. If the guide and site stay dark only: 0 redone.

The site already has a light and dark palette in `style.css` (26 distinct color values, light is
`:root[data-theme="light"]`, 0 `prefers-color-scheme`). Its light colors can seed the app's light palette:
`--bg #f7f4f1`, `--card #fff`, `--text #1a1a1a`, `--muted #5c5c5c`, `--accent #a8481a`, `--on-accent #fff`,
`--line #ddd5ce`, `--track #f0ebe6`. The light accent is darker than the dark accent (#e8742c) because of
contrast.

## 5. Tests

Tests that name colors (token reads, hex, rgba or color classes in the test): 16 test files, 61 lines.

| File | Lines |
|---|---|
| `src/theme/tokens.test.ts` | 13 |
| `src/components/kit/rows.test.tsx` | 12 |
| `src/components/kit/surfaces.test.tsx` | 6 |
| `src/screens/cook/CookScreen.test.tsx` | 5 |
| `src/components/ui/text.test.tsx` | 4 |
| `src/components/kit/controls.test.tsx` | 4 |
| `src/components/kit/setup.test.tsx`, `src/lib/utils.test.ts` | 3 each |
| `src/components/kit/screen.test.tsx`, `menu.test.tsx`, `num.test.tsx`, `src/screens/gear/GearScreen.test.tsx` | 2 each |
| `PlanScreen.test.tsx`, `CookerSheets.test.tsx`, `SmokerPicker.test.tsx` | 1 each |

- Most assert by token (`expect(icon.props.stroke).toBe(colors.accent)`) or by class name. A token read in a
  test breaks when `colors` becomes a function of the scheme. Class name asserts (`bg-ember`) survive if the
  class names stay. Keep the class names; that keeps most of the 61 lines unchanged.
- `Lanes.test.tsx` imports `BAND_FILL` (a style constant): it changes with section 1's import-time constants.
- `src/components/kit/menu.test.tsx` line 80 asserts that the Tailwind theme has a `field` color.
- Snapshot tests: none (0 `toMatchSnapshot`, 0 `__snapshots__` in the repo, outside `node_modules`).
- Device rig `tools/device/`: no color or pixel checks. `check.mjs` and `ui.mjs` compare `uiautomator`
  bounds; pictures are taken and read by eye. Nothing breaks. New: a run in light, which needs
  `adb shell cmd uimode night yes|no` (not run here; needs the emulator). Rig time doubles for both
  schemes if both are run (today it runs 115% and 130%; 4 runs instead of 2).
- `src/theme/tokens.test.ts` does not test contrast. It tests: the tokens equal `legacy/src/ui/ui.css`
  `:root` (1 test); the type scale; the status container values; line heights; radii; that the Tailwind theme
  exposes exactly the token colors; `withAlpha`. It needs a rewrite for both themes because `legacy/` goes in
  T-039.
- A contrast test to add (pure TypeScript, no device): every text role on every surface role in both themes at
  4.5:1; 3:1 for large text (22 dp and up, or 18.66 dp bold) and for icons and graphic bars. Pairs to cover:
  - `text`, `text1`, `text2` on `bg`, `surface`, `surface2`, `surface3`, `fieldOpen`, `nav`.
  - `text3` on the same (probably the weakest; it is a tertiary role, so at least 3:1 and a written rule).
  - `onAccent` on `accent` (primary button). `accent`/`accentHi` as text on `bg` and `surface`.
  - `onAccentContainer` on `accentContainer`, `emberSoft`, `result`.
  - `ok`, `warn`, `error`, `griddle` as text on their containers and on `surface`; `onErrorContainer` on
    `errorContainer`.
  - Graphic bars (3:1) against `surface2`: `accent`, `laneSmoke2`, `laneHot`, `griddle`, `outline2`, the dashed
    hold bar and the now line.
  - Roughly 60 to 80 pairs per theme. It becomes the guard for custom colors in section 7.

## 6. Overlap with the open branches

A "light-theme file" is: `src/theme/*`, `tailwind.config.js`, `global.css`, `app.config.ts`, `src/components/kit/*`
and `src/components/ui/*` (non-test), and any non-test source file in `app/` or `src/` that reads a token or a
color class (38 files on `main`), plus the native color files (`Notifications.kt`, `ic_stat_pit.xml`).
Each branch diff is against `main` and includes the branches under it.

| Branch | Files changed | Light-theme files changed | Of which tests with color lines |
|---|---|---|---|
| `build-0.3.2-t123-clock` | 86 | 1 | 0 |
| `build-0.3.2-t088-conflict-fixes` | 95 | 2 | 0 |
| `build-0.3.2-t084-plan-during-cook` | 101 | 3 | 0 |
| `build-0.3.2-t085-late-taps` | 111 | 3 | 0 |
| `build-0.3.2-finish-durations` | 116 | 3 | 0 |
| `build-0.3.2-t126-kit-nums` | 120 | 4 | 2 |
| `build-0.3.2-rig-clock` | 125 | 4 | 3 |
| `build-0.3.2-rig-db-aside` | 126 | 4 | 3 |
| `build-0.3.2-kit-keyboard-tap` | 128 | 5 | 3 |
| `ha-0.4.0` | 237 | 9 | 7 |

The files, at the top of the stack (`ha-0.4.0` adds `app.config.ts`, `surfaces.tsx`, `DebugScreen.tsx` and
`UpgradeSheet.tsx` to the five below):

- `app/_layout.tsx` (first in `t123-clock`)
- `src/screens/cook/CookScreen.tsx` (from `t088`)
- `src/screens/plan/PlanScreen.tsx` (from `t084`)
- `src/components/kit/num.tsx` (from `t126`)
- `src/components/kit/sheet.tsx` (from `kit-keyboard-tap`)

None of the branches touches `src/theme/*`, `tailwind.config.js`, `global.css`, `Notifications.kt`, or
`ic_stat_pit.xml`.

`ha-0.4.0` and color literals: 0 added (0 hex, 0 `rgb()`, 0 named, 0 arbitrary classes in added lines).
It adds 33 new source files under `app/` and `src/` (the new HA screens), of which 6 read tokens or color
classes: `WarningBanner.tsx`, `HaAddSensor.tsx`, `HaConnected.tsx`, `HaFound.tsx`, `HaSheets.tsx`,
`ProbesSheet.tsx` (31 token or class lines in all of its added lines). After HA merges, color-using source
files go from 38 to 44.

Recommendation:

- Start after 0.3.2 merges, as Jason expects, and sweep the screens after `ha-0.4.0` merges, because the
  light-theme job rewrites the kit and 6 more files on the HA branch. The numbers support this: 5 files
  overlap with the 0.3.2 stack and 9 with `ha`, so a late start has a small, known set of conflicts, and an early
  sweep would conflict with the 6 new HA files.
- The first two tasks of section 8 (the role table and resolver in `src/theme/`, the contrast test) touch 0
  files that any branch changes, so they can start now in their own worktree if Jason wants the time. Main
  session: task 3 is not free of overlap, as first written. It puts the provider in `app/_layout.tsx`, which
  `build-0.3.2-t123-clock` and `ha-0.4.0` both change (small, one place each).
- Keep the HA screens on the same role names (no literals, no `colors.x` at module level), so that the sweep
  for them is small.

## 7. Design for custom colors later

Principles: one role table in data, resolved in one place, read by JS styles, NativeWind classes and native code
from the same table.

Role table (one row per role, in `src/theme/`, pure TypeScript, no imports):

- A role has a name, and a value per scheme: `{ dark: '#131211', light: '#f7f4f1' }`. About 35 rows today
  (the 35 values of section 2), plus the new roles from section 2 (`nowLine`, `laneHold`, `grabber`, `ripple`, `ripple-pressed`,
  `onOkContainer`, `onWarnContainer`, `proDim`). A role is a meaning, not a look: one meaning per role.
- Alpha is a field, not code: ripples and the band fill are roles with a base role and an alpha
  (`{ from: 'text', alpha: 0.12 }`), so `withAlpha` calls at import go away.
- Pairs are data too: each text role lists which surfaces it is allowed on. The contrast test reads that.
- A user's colors are a partial map `{ role: hex }` on top of the table. The theme is
  `resolve(scheme, userOverrides)`, one pure function. Missing keys fall back to the table.

Where the theme is resolved (one place): a `ThemeProvider` at the root (`app/_layout.tsx`) that reads
`useColorScheme()` (and later the user's overrides) and calls `resolve()`.

How NativeWind follows it. The repo has `nativewind` 4.2.7, `tailwindcss` 3.4, and `react-native-css-interop`
exports `vars`, `colorScheme` and `useColorScheme` (checked in `node_modules/nativewind/dist/index.d.ts`).
`tailwind.config.js` does not set `darkMode`. So both ways work:

1. CSS variables: `tailwind.config.js` maps each role to `rgb(var(--role) / <alpha-value>)` (the Reusables
   pattern), `global.css` holds light and dark values, and the provider sets `vars({...})` on a root view from
   `resolve()`. The same class names stay (`bg-surface`, `text-ink-2`), so the 119 class uses and most of the
   61 test lines do not change. User colors work through the same `vars()` call. This is the route to take.
2. `dark:` variants on every class. Not recommended: it would touch the 119 classes and could not take user colors.

Details to settle by trying it on the device, which this count did not do: whether `vars()` values update
live in nested modal roots (the kit `Sheet` and `Menu` use `Modal`, `statusBarTranslucent`), and whether
`withAlpha`-style alpha classes (`/20`) work with `<alpha-value>` in 4.2.7. Plan a spike.

JS reads (`colors.x` in StyleSheets, icon props, 86 reads): replace with a `useTheme()` hook that returns the
resolved table. Style constants built at import (9 consts, 5 `StyleSheet.create` blocks, 16 `withAlpha` calls)
move into the component or a `useThemedStyles` helper.

Contrast guard: the pure contrast function and the allowed-pair data from section 5. Runs in the unit tests for
both built-in themes, and at run time when a user picks a color: show the ratio, block or warn below 4.5:1
(3:1 for large text and graphics). Same function, same table.

What light mode must do now so custom colors needs no second sweep:

1. No literal left in a screen (already true: 0). Keep a lint or test rule that fails on any new hex, `rgb()`,
   `bg-[#`, or named color outside `src/theme/`.
2. No `colors.x` at import time. Every color read goes through the hook or a class.
3. One meaning per role. Split the overloads in section 2 (now line, hold bar, grabber, ripple, band, Pro dimmed)
   in the first pass, before the sweep.
4. Every text-on-surface pair has a named role pair (including `okContainer`, `warnContainer`, `goldContainer`).
5. Native reads the same table: `Notifications.kt` accent, the splash and the icon background come from the
   table when the build runs (`app.config.ts` already imports `tokens.ts`) or, for run-time values, are passed to the
   module. Notification color changes at run time need a module call (not in scope for light mode; note it as
   open for Pro).
6. Names are stable: keep every current class name, so a saved override keeps working.
7. The tokens test is rewritten to be the table's test (shape, both schemes complete, no duplicates, contrast).

## 8. Size

Task list (S about half a session or less, M one session, L two):

| # | Task | Files or area | Size |
|---|---|---|---|
| 1 | Role table (both schemes), `resolve()`, split the overloaded roles, new light palette from the site's light colors | `src/theme/*` (new `roles.ts`), `tokens.ts` | M |
| 2 | Contrast test (both schemes, about 60 to 80 pairs) and a no-literal-outside-theme rule; rewrite `tokens.test.ts` off `legacy/` | `src/theme/*.test.ts`, `eslint` or a node test | M |
| 3 | NativeWind on CSS variables, `ThemeProvider`, `useTheme()`; spike on `Modal` roots and alpha classes | `tailwind.config.js`, `global.css`, `app/_layout.tsx`, `navTheme.ts`, `app/(tabs)/_layout.tsx` | M |
| 4 | Convert the kit and Reusables: 9 module constants, 5 `StyleSheet.create` blocks, 16 `withAlpha` calls, icons | `src/components/kit/*` (11 files), `src/components/ui/*` | L |
| 5 | Convert the screens (about 19 files, mostly 1 to 2 reads each) and the 6 HA files after `ha` merges | `src/screens/*`, `app/*` | M |
| 6 | Native and config: `userInterfaceStyle`, splash dark variant, status bar, root background, nav bar check, notification accent decision | `app.config.ts`, `app/_layout.tsx`, `Notifications.kt` | S |
| 7 | Mockups first (CLAUDE.md): light versions of the screens Jason wants to see | `docs/mockups/` (hand, canvas) | L (design judgment; Jason's canvas) |
| 8 | Update 16 test files, add light-mode render tests (a few components in both schemes) | `src/**/*.test.tsx` | M |
| 9 | Device rig in light: both schemes via `cmd uimode night`, read pictures at 115% and 130% for every screen | `tools/device/`, emulator | M |
| 10 | Pictures: re-shoot guide (21), fidelity (5) and site `img/` (15) in light if wanted | `docs/guide/`, `docs/fidelity/`, site repo | S to M (0 if dark only) |
| 11 | Gear System, Light, Dark choice, if wanted (a setting kept with the other settings in the kv table, `src/db/repos/settings.ts`: no migration. Main session: checked; the first draft said a migration) | `src/screens/gear/`, `src/db/repos/settings.ts`, store, a mockup | S to M |

Agent sessions (main session's count; the first draft took parallel work off the total, which saves days, not
sessions):

- Code, Opus agents from a clear spec: tasks 1 to 6 and 8 = 1 + 1 + 1 + 2 + 1 + 0.5 + 1 = 7.5, so about 8.
  Range 7 (the CSS variable route works at the first try) to 11 (the `vars()` spike fails in modals and the
  kit needs a second pass; the Gear choice adds up to 1).
- Main session, not agent sessions: the light palette and mockups with Jason's review (task 7), the device
  pass in both schemes at 115% and 130% (task 9), the pictures (task 10), every gate and merge.
- Tasks 1 and 2 can run in parallel, and 6 beside 4. Tasks 4 and 5 share the kit and go one after the other.
- T-087's estimate of 2026-11-18 was "about four working sessions". This count is higher because the kit
  reads colors at import (9 constants, 5 style blocks, 16 `withAlpha` calls), which the first look did not
  count, and because the roles are split now for custom colors.

What I could not estimate:

- Whether NativeWind 4.2.7 `vars()` updates cleanly inside React Native `Modal` and for every class in use. This needs the spike.
- The time to design a good light palette: the site's light colors are a start, but app colors (ember on
  warm brown surfaces) in light need looking at, and 35 values need contrast checks. The amount of back-and-forth
  with Jason on mockups is unknown.
- Device time: 2 schemes x 2 font scales x all tests is more emulator minutes. Not measured.
- The store listing screenshot count (not in the repo).
- Anything that looks fine in code but wrong on screen (shadows, `opacity` fades, dimmed states: 7 `opacity-` uses
  not reviewed for light).

Confidence: medium. High on the code counts (counted by script, rerunnable). Medium on the session count: it
could drop to 7 if the CSS variable route works at the first try and Jason takes light mockups for a few key
screens only, and rise to 11 or more if `vars()` has problems in modals, the palette needs rounds, or both guide
and store pictures are redone.

Weekly usage estimate (main session): about 20% of a week, range 15 to 25%. That is one working day's budget
by the 20% a day rule, spread over the days the work takes. From today's numbers: the T-050 build (one Opus
agent, 19 minutes, with the main session's review and gate) and this count (one Sonnet agent) moved the week
from 26% to 28%. So a built and gated task costs 1.5 to 2.5 points: 8 of them is 12 to 20 points, and the
mockups, device pass and pictures add 3 to 5. Confidence: low to medium. The mockup rounds with Jason are the
part that can not be estimated.

## 9. Questions for Jason

1. Follow the phone only, or also a System / Light / Dark choice in Gear? (The choice adds a setting, one row
   in Gear that is not in the mockups, and up to 1 session. No migration. The phone-only route needs none.)
2. The full-screen alarm: it is the app itself over the lock screen, so it follows the phone. Is that fine in
   light, or should it always be dark? (Always dark means a screen-level override only for that case.)
3. The icon and splash: keep the dark-brown icon and splash in both modes? Launcher icons do not follow the theme.
   The splash can have a light variant. The notification accent (`#ff8f4a`) stays either way unless you say.
4. The guide and the store: pictures in light, dark, or both? Dark only is 0 pictures; both is about 41 more
   cheap rig pictures. The store listing screenshot count is not in the repo: how many are there?
5. Mockups: do you want light versions of all 20, or a handful (Plan, Cook, Gear, a sheet) to judge the palette
   first? Light is a new UI, so CLAUDE.md says mockups come first.
6. The role overloads in section 2 (the now line, the hold bar, the sheet grabber, Pro dimmed) will get their own
   color names. Any visual change you do not want in dark while they are split? (None is planned.)
7. Is the site's light palette (`#f7f4f1` background, `#a8481a` accent) the direction for the app, or should the
   app's light mode keep the dark mode's `#ff8f4a` ember feel on a light surface?
8. Timing: start tasks 1 and 2 (the role table and the contrast test, no overlap with any branch) now in a
   worktree, or wait for 0.3.2 to merge? Recommended: wait for the mockup answers (5 and 7) first, since the
   palette is in task 1.

## How these numbers were counted

Run from the repo root, branch `main`, with a scratch Python script (not kept). Its patterns:

```
hex:    #(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b
fn:     \b(?:rgba?|hsla?)\(\s*[^)]*\)
named:  ['"`](white|black|transparent|red|blue|green|gray|grey|orange|yellow)['"`]
tw:     \b(?:bg|text|border|ring|fill|stroke|shadow|from|to|via|outline|divide|placeholder|decoration|accent|caret)-\[(?:#|rgb|hsl)[^\]]*\]
```

It walks `app` and `src` (`.ts .tsx .js .jsx .css`), skips lines that start with `//`, `*` or `/*`, and puts a
file in "test" when the path contains `.test.` or `__tests__`. Section 1 (token reads, classes):

```
# token reads (86 occurrences, 24 files)
grep -rEoh "\b(colors|statusColors)\.[a-zA-Z0-9]+" app src --include='*.tsx' --include='*.ts' --exclude='*.test.*' | wc -l
grep -rEl  "\b(colors|statusColors)\.[a-zA-Z0-9]+" app src --include='*.tsx' --include='*.ts' --exclude='*.test.*' | grep -v theme/ | wc -l
# Tailwind theme classes (119 occurrences, 24 files)
NAMES='bg|surface|field|nav|outline|divider|ink|ember|result|griddle|ok|warn|gold|error|scrim|lane|background|foreground|card|popover|primary|secondary|muted|accent|destructive|border|input|ring|transparent'
grep -rEoh "\b(bg|text|border|ring|fill|stroke|shadow|from|to|via|outline|divide|placeholder|decoration|border-[trblxy]|caret)-($NAMES)(-[a-z0-9]+)*(/[0-9]+)?\b" app src --include='*.tsx' --include='*.ts' --exclude='*.test.*' | grep -vE '^text-(xs|sm|base)' | wc -l
# union of color-using source files on main (38)
PAT="\b(colors|statusColors)\.[a-zA-Z0-9]+|\b(bg|text|border|ring|fill|stroke|shadow)-($NAMES)\b|theme/tokens|theme/color|withAlpha"
git grep -lE "$PAT" main -- app src ':!*.test.*' | wc -l
# withAlpha, module-level constants
grep -rn "withAlpha" app src --include='*.tsx' --include='*.ts' | grep -v "test\.\|theme/"
grep -rnE "^(export )?const [A-Za-z_]+.*(colors|statusColors)\." app src --include='*.tsx' --include='*.ts' --exclude='*.test.*' --exclude-dir=theme | wc -l
# per-token reads
for t in bg bgDeep ... laneHot; do grep -rhoE "\b(colors|statusColors)\.$t\b" app src ... | wc -l; done
```

Section 4:

```
ls docs/mockups/*.png | wc -l                 # 20
ls docs/mockups/source/*.html | wc -l         # 20
ls docs/guide | wc -l                         # 21 (all PNG)
ls docs/fidelity | wc -l                      # 5
ls docs/screenshots                           # 1 JPG
find docs/proposals -type f | sed 's/.*\.//' | sort | uniq -c   # 23 html, 23 png, 8 md, 1 patch
grep -c "<img" docs/USER-GUIDE.md             # 26
cd ../pitplanner-site && find . -path ./.git -prune -o -type f \( -name '*.png' -o -name '*.webp' -o -name '*.jpg' \) -print | wc -l   # 29
grep -oE "#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)" style.css | sort -u | wc -l   # 26
grep -rli "store listing\|feature graphic" docs scripts tools README.md
```

Section 5:

```
grep -rlE "tokens|colors\.|#[0-9a-fA-F]{6}|rgba?\(|(bg|text|border)-(ember|surface|ink|bg|outline|ok|warn|error|griddle|result|scrim|nav|field|primary)" app src --include='*.test.*'
# per file: grep -cE "colors\.|statusColors|#[0-9a-fA-F]{6}|rgba?\(|(bg|text|border)-(ember|surface|ink|bg|outline|ok|warn|error|griddle|result|scrim|nav|field|primary)" FILE   (sum 61, 16 files)
grep -rln "toMatchSnapshot\|toMatchInlineSnapshot" app src tools engine modules
find . -name __snapshots__ -not -path './node_modules/*' -not -path './legacy/*' -not -path './.claude/*'
grep -nE "olor|pixel" tools/device/*.py tools/device/*.mjs tools/device/*.sh | grep -v test
```

Section 6:

```
git diff --name-only main...<branch> | wc -l                  # for each of the 10 branches
git grep -lE "$PAT" main -- app src ':!*.test.*'              # the 38 color-using files (colorfiles.txt)
# overlap = branch files that are (a) in src/theme/, src/components/kit/ or src/components/ui/ and not tests,
# (b) in that 38-file list, or (c) one of: tailwind.config.js, global.css, app.config.ts,
#     modules/pit-alarms/android/src/main/res/drawable/ic_stat_pit.xml, modules/pit-alarms/.../Notifications.kt
# tests with color lines: changed *.test.* files on the branch whose branch version matches $PAT
git diff -U0 main...ha-0.4.0 -- app src modules plugins app.config.ts tailwind.config.js | grep -E "^\+[^+]" \
  | grep -nE "#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?)\(|['\"](white|black|red|blue|green|gray|grey|orange|yellow|transparent)['\"]|(bg|text|border)-\[(#|rgb)"   # 0 lines
git diff --name-only --diff-filter=A main...ha-0.4.0 -- app src | grep -v '\.test\.'       # 33 new files
# of those, the ones with $PAT on ha-0.4.0: 6
```
