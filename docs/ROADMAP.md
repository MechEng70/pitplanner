# Pit Planner: roadmap after 0.3.0

**0.3.0 was released on Thursday 2026-11-19** (https://github.com/MechEng70/pitplanner/releases/tag/v0.3.0).
Nothing of 0.3.0 is open: what was left is done or is an item below.

One page of what comes after 0.3.0, for Jason to triage after Sunday's readout. Written 2026-11-17.
`docs/design/TASKS.md` stays the source of truth: if this page and TASKS disagree, TASKS wins. No task numbers
were created for this page.

Each item: task ID (or "no task"), what, why, blocked on.

## 0.3.x

Bug fixes, plus the two exceptions Jason set (T-078 and the Celsius work).

**Goal:** bug fixes, and the looks and device checks carried from 0.3.0.

Not on this page: T-066 (the user guide) is 0.3.0 (Jason, 2026-11-17). Its text is merged; the screenshots come
from the fidelity PNGs after the device checks. If they are not ready for Monday's release they go to 0.3.1.

- **T-102** Google Play readiness: **done, shipped as 0.3.1-beta.1 on 2026-11-20** (a GitHub prerelease, and
  on Google Play's closed track, US only; Google approved it and it is live: Jason, 2026-11-21). The battery permission Play restricts is
  removed and "No battery limits" opens Pit Planner's App info; full-screen alerts off is a row only, never
  a fault; `tools/release.sh --bundle` builds the bundle Play takes. Details: TASKS T-102.
- **T-103** Alerts survive "Manage app if unused" (Android app hibernation) (Jason, 2026-11-20; 0.3.x,
  after T-102; not in 0.3.1-beta.1). A spike first: do alarms firing or notifications count as use, or only
  opening the app? Then, only if needed, a row in the Alerts sheet with a button to the setting (a row only,
  like full-screen alerts). With it: remember each alert permission's last state and, on app open, say
  once when one that was on is now off, with the fix buttons. Why: the setting is on by default on his OnePlus and on the emulators, and a
  smoker app can sit unused all winter. Blocked on: the spike's report; then a SPEC line, a mockup and his
  wording.
- **0.3.1-beta.2** (T-104 and T-105) is on Play's closed track: approved and published 2026-11-30. No
  GitHub release from this build on (Jason, 2026-11-30).
- **T-104** Google Play: portrait is not a required feature: **done 2026-11-30, in 0.3.1-beta.2** with
  T-105 (Jason, 2026-11-20; 0.3.1, small). On upload Play counted 7 more tablets, 2 TVs and 18 car devices
  as supported, none lost. A config plugin adds `uses-feature
  android.hardware.screen.portrait` with `required="false"`; the app stays portrait; a regression test.
  Why: Play warns that the feature is required (from `orientation: 'portrait'`), which blocks
  landscape-only devices. Blocked on: nothing.
- **T-105** Step alerts ring out loud on OxygenOS (Jason, 2026-11-21; **in 0.3.1-beta.2, with T-104**:
  Jason, 2026-11-23). On his OnePlus a step alert makes no sound (the system alarm tone is unset) and buzzes
  once (OxygenOS swaps the vibration). Fix: a foreground service while a step rings, a looping bundled tone
  at alarm volume (rings in silent and Do Not Disturb), a repeating buzz, a silent channel for the text and
  buttons, 1 minute per ring, and "Alarm volume is low" with Raise once at Start cook when the alarm volume
  is under half (Jason, 2026-11-23). Why: the alarm is the part that must not fail. Blocked on: Jason's
  go-ahead on the beta.2 plan (HANDOFF); Play's foreground service declaration filled in before the upload.
- **No task.** Celsius step: store the smoker temp step's unit so a units switch cannot change its meaning,
  and give the engine a real Celsius grid.
  With it (Jason, 2026-11-17, left out of T-082): a Celsius user who types a step such as 20C under Other
  sees it on the card ("Sets in 20C steps."; today it is stored as 36F on the F grid and the card shows
  nothing selected and no line); and the Cook screen, the shared plan sheet and Cook history show a C-step
  smoker's exact C values instead of the 2C rounding (today they can read 86C where the temp menu reads 85C).
  The same places also round a dial smoker's marks to 2C in Celsius (the Cook screen header, lane notes, the
  shared plan sheet, Cook history, and alert and warning text such as "Fire the smoker to ..."); T-082 fixed
  the card, the temp menu and Plan only.
  Why: a step set in C must stay a C step. Blocked on: nothing for the engine; see the next item.
  Source: Jason, 2026-11-17 (T-082 entry in TASKS).
- **No task.** Celsius step choices: 1C / 2C / 5C / 10C / Other. Fahrenheit stays 5 / 10 / 15 / 25 / Other.
  Why: Celsius grills set in other steps than Fahrenheit ones. Blocked on: a mockup first, and sources for the
  steps (1C is sourced: Z Grills Australia wireless controller, https://help.zgrills.com.au/?p=3624; the
  others are not). Depends on the item above.
- **No task.** The 1C to 4C manual-form bug: the manual smoker form stores a Celsius step as a whole number of
  F, so 1C to 4C steps drift off the grid (1C as 2F, 2C as 4F).
  Why: wrong steps on a Celsius smoker. No tester uses Celsius. Blocked on: nothing. Two `test.failing` cases
  are in `src/screens/setup/SmokerPicker.test.tsx` and should pass after the fix.
- **No task.** Wings at 400F on a smoker that tops out lower: offer the method only when the smoker's max
  reaches its temp, greyed with the reason otherwise, as tri-tip's smoker sear does (T-075).
  Why: today the plan can ask for 400F on a smoker that cannot reach it.
  Blocked on: Jason's wording for the grey reason (T-075's "Needs {sear}F" is the model). Source: BACKLOG,
  Jason 2026-11-16. This is the wings item Jason named on 2026-11-17.
- **No task.** Smaller APK: per-ABI APKs instead of one fat APK (proposal, Jason 2026-11-17). 0.3.0-beta.1 is
  101.2 MB: x86 25.7, x86_64 25.0, arm64-v8a 24.4, armeabi-v7a 16.9, the JS bundle 3.6, dex 2.6. An arm64
  APK for phones is about 34 MB; an x86_64 APK from the same build is kept for the test rig (the upgrade and
  locked-reboot tests install the release APK on x86_64 emulators). The release script, its verify step, the
  update check's download link (it takes the first `.apk` asset today) and INSTALL.md change together.
  Dropping x86 is safe; dropping 32-bit ARM waits on his testers' phone models. R8 minify is on; resource
  shrinking is off and worth under 1 MB. Why: download size. Blocked on: the testers' phone models; nothing
  before the freeze.
- **Carried from 0.3.0 (Jason, 2026-11-19).** 0.3.0 shipped with every task done; twelve were merged and
  gated with a look or a device check still open, and each of those is now its own item:
  - **T-094** See T-074's alert and label wording on a device. Why: shipped not seen on a device.
  - **T-095** See T-079 (a lock-screen tap never lost from the queue) on a device. Why: the same.
  - **T-096** His look at the two re-shot Live cook pictures (T-081). Done 2026-11-23: fine.
  - **T-097** His look at the tri-tip smoke-then-sear pictures (T-075). Done 2026-11-23: fine except the
    lanes, which is T-108.
  - **T-098** A picture of the "Serve moved" notice and his look (T-076).
  - **T-099** User guide: the open wording, and the alarm ring log in section 11 (T-066). Claude drafts every
    fix; Jason reviews one diff (Jason, 2026-11-23).
  - **T-100** Device rig fixes: the 2026-11-17 pass, the button rule, the locked-reboot guard. Why: `setup`
    and `gear` fail at 130% on rig faults, not on the app. T-086 waits on it.
  - **T-101** Device test: update the release app with a cook running, and the 0.2.0 window.
- **No task.** Plural food names, the rest (Jason, 2026-11-17; 0.3.1): a plural flag on the planned item so
  the lane and hold notes agree ("Chicken wings hold 20 min", "Chicken wings come off before the pit climbs");
  it changes what a running cook saves, so cooks saved before keep the old wording. With it: singular forms
  for a count of 1 ("1 chicken breast needs a griddle"), and "their" where the hold note says "its" if that
  could not be done in 0.3.0. The plan and shared-plan warnings and the Cook screen's "are behind" are fixed
  for 0.3.0 on a branch. Why: grammar. Blocked on: nothing.
- **No task.** Sheet footer buttons in the kit (Jason, 2026-11-17; 0.3.1): a block button inside a sheet
  footer row shares the row, fixed once in `src/components/ui/button.tsx`; the three local fixes of 0.3.0
  ("Replace your data?", "Start over?", "Alerts may not ring") then use it. Why: one rule instead of three
  copies. Blocked on: nothing.
  With it (Jason, 2026-11-17): the kit's stepper lower-cases its whole label for the screen-reader labels
  "Less ..." and "More ..." (`src/components/kit/controls.tsx:251`), so a screen reader says "Less st. louis
  ribs count" in Cook history's edit sheet; keep a food name's own capitals there too. Not shown on screen.
- **No task.** Lane chart label (Jason, 2026-11-17; 0.3.1, cosmetic): a short bar shows a cut label, for
  example the tri-tip's smoke bar reads only "s". Drop a label that does not fit, or shorten it. Why: it
  reads as a glitch. Blocked on: nothing.
- **No task.** A failed start says so (Jason, 2026-11-18; 0.3.1): "Couldn't start the cook. Try again."
  Why: today nothing is shown. The other half is not 0.3.1: after a failed start the double-tap guard stays
  set and Start cook does nothing until the app is restarted; that fix (and the "cook started" log line
  written only after the save) goes into 0.3.0 in Sunday's fix window with the share guard (Jason,
  2026-11-18; `docs/after-readout-checklist.md`, "A start that fails shows nothing"). Blocked on: nothing
  after that fix; the words are his.
- **Launch plan change (Jason, 2026-12-03): the launch build becomes 0.3.1-beta.4 = beta.3 + palettes A, B, C
  + light mode + the Colors and Mode picker (T-138, with T-087's work ported from `ha-0.4.0`). No Home
  Assistant, no 0.3.2 stack, no alarm-wake fix.** Two gates, or beta.3 goes to review unchanged: alpha.5 passes
  his phone check; beta.4 reaches the closed testers by about 12-06, for a few days of use before review
  around 12-08. After launch: 0.3.2 (T-084, T-085, T-088, T-123, T-126, T-134, T-135, T-141, T-142,
  T-143), then 0.4.0 (Home Assistant and its tasks).
- **0.3.1-beta.3 is the launch build (Jason, 2026-11-30). Built and merged the same day (T-109 to T-119), gate
  green on main. The release build (301303) was made and checked on the emulators the same evening; not
  uploaded. Left: his look at the pictures, his upload, T-120, T-121, T-122.** the final 0.3.1 goes to production on Google
  Play from it. In it: Pro and billing (T-110 to T-115, T-117, T-118, T-120, T-121; plan:
  `docs/proposals/2026-11-30-pro-plan.md`), T-089 and T-108 (merged 2026-11-30), T-109, the T-099 wording
  and the docs moved to Play (T-116), the update check off GitHub (T-119), and at launch the APKs off GitHub
  (T-122). T-084, T-085, T-088 and the 130% footer layout are 0.3.2.
- **T-110** **Done 2026-11-30, in 0.3.1-beta.3.** Pro rules and the entitlement check, `isPro` behind `src/platform/` (Jason, 2026-11-30;
  0.3.1-beta.3). Why: one place decides what is free. Blocked on: his answers to the plan's questions.
- **T-111** **Done 2026-11-30, in 0.3.1-beta.3.** `pit-billing`: Google Play Billing in our own Expo module (0.3.1-beta.3). Why: no third-party
  service, so nothing but Play is involved. Blocked on: his yes to the library and the product ID.
- **T-112** **Done 2026-11-30, in 0.3.1-beta.3.** Buy, restore, redeem a code, pending, offline and refund, wired to the module (0.3.1-beta.3).
  Blocked on: T-110, T-111.
- **T-113** **Done 2026-11-30, in 0.3.1-beta.3.** Everyone with the app before Pro gets Pro, by the data the install already has (0.3.1-beta.3).
  Blocked on: T-110, his answer on the rule.
- **T-114** **Done 2026-11-30, in 0.3.1-beta.3.** The upgrade sheet and the locks in Add food (0.3.1-beta.3). Blocked on: T-110, his OK of the
  mockups and words.
- **T-115** **Done 2026-11-30, in 0.3.1-beta.3.** The locks in the smoker picker, in Setup and in Gear (0.3.1-beta.3). Blocked on: T-114.
- **T-116** **Done 2026-11-30, in 0.3.1-beta.3.** INSTALL, README, guide section 9 and SPEC move from GitHub installs to Play, with the T-099
  wording (0.3.1-beta.3). Blocked on: T-119.
- **T-117** **Done 2026-11-30, in 0.3.1-beta.3.** A shared plan with Pro foods: Start cook asks for Pro (0.3.1-beta.3). Blocked on: T-114.
- **T-118** **Done 2026-11-30, in 0.3.1-beta.3.** Gear's Pro row; "Buy me a bag of pellets" comes out of Gear and Cook finished (0.3.1-beta.3).
  Blocked on: T-114.
- **T-119** **Done 2026-11-30, in 0.3.1-beta.3.** The in-app update check moves off GitHub releases (0.3.1-beta.3). Why: no more GitHub releases.
  Blocked on: his answers on the check and the internet permission.
- **T-120** Play Console: the product, the store listing, the privacy policy and Data safety (0.3.1-beta.3;
  Jason, with Claude's text). Blocked on: a build with billing uploaded to the closed track.
- **T-121** License testing on the closed track, promo codes for the testers, the release steps
  (0.3.1-beta.3). Blocked on: T-112, T-120.
- **T-122** GitHub at launch: the APKs come off the releases (0.3.1; on Jason's yes that day). Why: no APKs
  on GitHub, and an old APK is the one way around the Pro rule. Blocked on: launch day and his yes.
- **T-109** **Done 2026-11-30, in 0.3.1-beta.3.** Plan tab: the Fire smoker tile must not split its time (Jason, 2026-11-30; 0.3.1-beta.3). At 115%
  "11:10 PM" shows as "11:10 P" and "M". Why: numbers are never cut or split at any font size. Blocked on:
  nothing; pictures at 115% and 130% for him before the merge.
- **T-108** Cook tab lanes start at now, not at the cook's first step: **merged 2026-11-30, in
  0.3.1-beta.3** (Jason, 2026-11-23): about 15 min before now to serve or 6 hours on, past steps drop off; a
  label is shown whole or not at all. Why: late in a long cook what is left is a sliver at the right.
  Blocked on: his look at the pictures (115% and 130%).
- **T-078** Lock-screen taps re-plan with the app closed (headless JS).
  Why: other alarms keep old times until the app opens (T-076 limit).
  Blocked on: a half-day spike on the emulator, then a report to Jason before any build. Also his answer on
  whether the app still jumps to the Cook tab after a tap.
- **T-086** Rig tests on the emulator for Not yet, Back up to temp with Move serve, and the Adjust tap
  (Jason, 2026-11-18; 0.3.1). Why: the rehearsal did not tap them and only Jest covers them. Blocked on: the
  rig fixes of the 2026-11-17 full pass.
- **T-089** Remove the brine options that change nothing: **merged 2026-11-30, in 0.3.1-beta.3** (Jason, 2026-11-19). Why: "Dry brine
  ahead" and "Wet brine 1-2 hr" add no time, step or alert, and no brine or prep reminders are planned (prep
  stays out of the app); the 0.3.0 notes say they will be removed in the next update. Decided (Jason,
  2026-11-23): the engine's prep entries go too; old plans, files and cooks still load and the choice is
  ignored. Blocked on: nothing.
- **T-091** Public roadmap on GitHub, after 0.3.0 ships (Jason, 2026-11-19; docs only): a Mermaid timeline
  at the top of this file (Jason, 2026-11-23; the README links to it), order not dates, only the next
  release dated. Content agreed word for word in TASKS T-091, with T-107 moved to 0.5.0.
- **T-092** StartCook's double-tap tests await properly (Jason, 2026-11-19; 0.3.1; tests only). Why: they
  print six "overlapping act() calls" errors while passing. Blocked on: nothing; the tests must keep proving
  one cook and one alarm set from two quick taps.
- **T-093** The gate counts console.error lines and shows the count with the totals (Jason, 2026-11-19;
  0.3.1; tooling). Why: a captured gate log holds no console output from passing suites, so such warnings
  are never read. A count, not a failure; in the terminal and in a captured log alike.
- **T-031** (the two-phone part) Share a plan between two real phones, both ways (Jason, 2026-11-18; moved
  from 0.3.0 to 0.3.1: no other phones were tested for 0.3.0). Blocked on: which second phone; his wife's
  phone is not part of any test (Jason, 2026-11-19).
- **The Samsung tester's locked-reboot check** (parity P4, T-072; Jason, 2026-11-18; moved to 0.3.1). Why:
  alarms after a restart with the phone still locked are proven on a OnePlus and the emulator only.
  Blocked on: asking the tester.
- **Risk:** Play review may question the `systemExempted` ring service of T-105 (Google calls the type
  reserved for system apps; alarm apps are allowed it). A different type means a new build.
- **Risk:** nothing here has a date. 0.3.x is for fixes; Home Assistant (0.4.0) starts after it by Jason's rule.
- **Risk:** half of the items wait on Jason's wording or look, so the order depends on when he has time.

## 0.3.2

Right after launch (Jason, 2026-11-30).

**Goal:** the fixes and looks that were moved out of the launch build.

- **T-084** Plan edited while a cook runs (Jason, 2026-11-18; 0.3.2 since 2026-11-30): the running cook does not change and
  nothing says so. Decided (Jason, 2026-11-23): a fixed line on Plan while a cook runs, and on the first
  change a pop-up with Continue or Start over (discards the running cook and starts the edited plan).
  Updating the running cook itself is T-107 (0.5.0). Why: he changed the smoker temp on Plan and expected
  the cook to follow. Blocked on: nothing; screen tests first, then a picture for him.
- **T-085** Done records the tap, not when the step happened (Jason, 2026-11-18; 0.3.2 since 2026-11-30): a late
  tap on "on the smoker" or on the pull skews the learned rate. Proposal: Cook finished shows the times the
  rate is based on, flags a rate-feeding step tapped more than about 15 min after it rang, and lets the user
  fix the time or Keep the old rate; early taps not flagged (approved by Jason, 2026-11-23). Why: the rate
  should come from what happened. Blocked on: a mockup and his wording.
- **T-088** A smoker conflict made mid-cook by Not yet: the banner offers a fix, pull early into the hold
  or turn up later (Jason, 2026-11-19; both fixes, Jason, 2026-11-23; 0.3.2 since 2026-11-30). Why: the banner names the
  conflict and offers only OK. Blocked on: a mockup with Claude's draft wording, then his OK.
- **No task.** Buttons hidden under the pinned footer at 130% (Jason, 2026-11-18; 0.3.2 since 2026-11-30): change the layout
  so Setup's "Send a test alert in 10 sec" and Cook finished's Use / Keep buttons are not under the pinned
  buttons when the screen opens (`tools/device/out/1.3/setup-alerts.png`, `cook-finished-rate.png`). On Cook
  finished the cook can be saved today without the rate choice being seen. The parked sheet-buttons branch
  (`a8c0f87e3e0ab96ed`) covers neither screen. Why: a button the user cannot see. Blocked on: the new layout
  shown to Jason first.
- **Risk:** each of these waits on a mockup or Jason's wording, so none can start the day after launch
  without his time.

## 0.4.0

Home Assistant phase 1: read-only, a pasted token. Nothing here starts before 0.3.0 ships.

**Goal:** the app reads Jason's Home Assistant probes and shows live temperatures on the Cook screen. Read
only, with a pasted token.

**State on 2026-12-02:** T-044 to T-050 are built and gated on the local branch `ha-0.4.0`, not merged; the
"Blocked on" notes below are from before that. The cook-test app (0.4.0-alpha.2) is on Jason's phone and the
.local address test passed. TASKS on that branch has the status lines.

- **T-042** Mock the six Home Assistant screens. Why: new UI needs an approved look. Blocked on: Jason's OK on
  the mockups.
- **T-044** Home Assistant auth logic (pure). Why: the sign-in rests on it. Blocked on: the token call checks
  in `docs/ha-entities.md`.
- **T-045** Sign-in on the phone with a pasted token. Why: connects the app to his Home Assistant. Blocked on:
  T-042, T-044 (its entry also lists T-043, which is dropped).
- **T-046** Home Assistant WebSocket client. Why: live data. Blocked on: T-044.
- **T-047** Discovery and add a sensor. Why: finds his smoker and probes. Blocked on: T-045, T-046.
- **T-048** Gear: Home Assistant connected. Why: shows and manages the link. Blocked on: T-047.
- **T-049** A probe per food at Start cook. Why: each food needs its probe. Blocked on: T-047.
- **T-050** `engine/probe.ts` and live temps on Live cook. Why: the point of the phase. Blocked on: T-046,
  T-049, T-020 (done). Jason's device tests.
- **T-087** Light theme that follows your phone (Jason, 2026-12-02: free, it follows the phone's light or dark
  setting, and it ships in 0.4.0 with Home Assistant; until then it was "after 0.4.0, as its own small
  release"). With a System / Light / Dark choice in Gear; the full-screen alarm follows the theme (his answers,
  2026-12-02). Three color palettes with it (Jason, 2026-12-03): A "Charcoal and Amber" (the new default,
  free), B "Night and Blue Flame" and C "Smoke and Sage" (Pro); today's brown-black and orange is dropped; the
  store listing and the guide keep A dark, the website shows all 6 sets with 0.4.0 (T-130). Why: the app is
  dark only. Blocked on: his OK on the A dark and A light mockups and the picker (2026-12-03). Sizing and
  answers: `docs/proposals/2026-12-02-light-theme-sizing.md`; the palettes:
  `docs/proposals/2026-12-03-palettes.md`. About 10 to 11 agent sessions, 25% of a week.
- **T-130** Pictures in the six color sets (Jason, 2026-12-03): the website gets a palette switcher with
  0.4.0 and shows its screenshots in all 6 sets, shot by the rig, never recolored; the store listing and the
  guide keep A dark. Why: B and C are Pro and should be seen before buying. Blocked on: T-087. Planned;
  inventory and plan: `docs/proposals/2026-12-03-picture-inventory.md`.
- **T-131** Home Assistant: after a redirect on the socket, Gear says what is wrong, not "Connected" (seen
  2026-12-03 on the emulator). Why: "Connected" with no live data misleads. Proposed; his word and wording
  first.
- **T-135** Adjust steps follow the food (0.3.2, proposed; Jason, 2026-12-03: "15 minutes just does not work"
  for chicken breasts and wings). A per-food step in the data: 2 min for wings and breasts, 15 for the long
  cooks, 5 for tri-tip (confirmed by Jason, 2026-12-03). Mockup first.
- **T-136** Probe battery on Live cook (0.4.0, proposed; Jason's idea, 2026-12-03). Wireless probes: an icon
  on the tile, "Low" under 20%, "Charge soon" at 10% or under; a flag at Start cook. Mockup first, drawn with
  T-128.
- **T-137** A probe tile shows how close the food is to its target temp (Later, proposed; Jason's idea,
  2026-12-03). Needs target temps per step in the data first. A look, not an alarm.
- **T-143** Take the real fixes for `domutils` and `plist` (0.3.2; Jason, 2026-12-23). When `react-native-svg` and
  Expo ship them, before the exceptions SE-005 to SE-007 expire on 2027-02-21.
- **T-142** Cook options: the serve choice buttons grow when their small line wraps (0.3.2; Jason, 2026-12-03).
  At 115% "tell the family" is cut to "tell the" (the same in beta.3). With the 130% layout work; checked at
  115% and 130%.
- **T-141** After the reopened Colors picker closes, the Colors row is clear of the tab bar (0.3.2; Jason,
  2026-12-03). It sits under the tab bar's fade today. beta.4 is not rebuilt for it.
- **T-140** Home Assistant: "Set up", "Live" and a switch to pause it (0.4.0, proposed; Jason, 2026-12-03).
  "Connected" reads as an open connection, but the app connects only while Live cook or the sheet is on
  screen. A "Use Home Assistant" switch pauses it and keeps the setup; Gear's row says "Paused". Mockup first.
- **T-139** A user can change a food's adjust step (Later, proposed; Jason, 2026-12-03). An override on the
  food's default from T-135, set in a settings screen. Waits until someone asks for it.
- **T-134** A repeat of an unanswered alert wakes the screen again (0.3.2, proposed; Jason, 2026-12-03). Why:
  on Android 15 and 16.0 the 10-minute repeat rings with the screen dark (T-133). Likely fix: post each repeat
  as a new alert. Tested on Android 15, 16.0 and his phone before it merges.
- **T-133** A step alert does not wake the screen while an earlier alert sits unanswered, on Android 16.0
  (found and investigated 2026-12-03; it still rings). Why: an overnight alert should light the screen.
  Proposed, version not set; the phone test and his decision first.
- **T-132** The Pro chip gets its own color role (alpha.3 draws "pro" in the warning orange). Why: orange
  means a warning in palette A. Proposed; small, with T-087's role table.
- **Risk:** the pitplanner user is not an admin. If Home Assistant refuses it any call the app needs, the
  design changes before code is written. Step 0 finds this out.
- **Risk:** the token is a long-lived secret on the phone. It must stay in secure storage and out of backups
  and logs.
- **Risk:** the last task needs a real cook with real probes to test, so it needs a Saturday of Jason's.

## 0.5.0

**Goal:** fish on the menu, the receiver of a shared plan picks their own cookers, and Chef iQ probes work
without Home Assistant.

- **T-070** Open shared plan: the receiver picks their cookers.
  Why: parity D1 as 0.2.0 offered it; 0.3.0 handles it in Food details after import.
  Blocked on: Jason's OK on the design (new UI).
- **T-071** Fish: salmon, sea bass, catfish.
  Why: asked by Jason 2026-11-15; his answers of 2026-11-16 are in the entry.
  Blocked on: a thickness input proposed to him first, and the recipe sources he will keep for times.
- **T-080** Chef iQ probes direct over Bluetooth, no Home Assistant.
  Why: probe temps without Home Assistant. Blocked on: an approved mockup (the scan permission row in Setup
  alerts), T-050, T-049, and a real probe.
- **T-090** Request a catalog addition (Jason, 2026-11-19; 0.5.0): after a cooker entered by hand is saved,
  "Send this model to the developer" opens the share sheet with only that cooker's fields. Decided (Jason,
  2026-11-23): offered once after saving and kept in Gear; smokers, griddles and ovens; hand-entered
  smokers show at the top of Pick your smoker. Blocked on: a mockup first.
- **T-107** Plan changes during a cook update the cook (Jason, 2026-11-23; moved from Later, came out of
  T-084): a food added or removed, or the smoker temp changed on Plan, applied to the running cook. Why: the
  natural thing to expect after a plan change. Blocked on: a design and a mockup.
- **T-106** Alerts sheet: alert volume (alarm or ringer) and how long a step rings (Jason, 2026-11-21;
  0.5.0). Why: T-105 ships alarm volume and 1 minute as fixed defaults (Jason, 2026-11-23). Blocked on: T-105, a SPEC line, a
  mockup and his wording.
- **Risk:** no source for timing fish by thickness has been found. Cooking numbers need a source before they
  go in the data.
- **Risk:** the Bluetooth task cannot start until 0.4.0 has the probe screens, so any 0.4.0 slip moves it.
- **Risk:** it needs a real Chef iQ probe, which only Jason has.
- **Risk:** the docs say "0.5.0 or later" for five more tasks. The version of those is not decided.

## Later

No version yet, or "0.5.0 or later".

- **T-127** Custom colors (Pro): the user can change any app color (Jason, 2026-12-02). Why: a Pro extra on
  top of the free light theme. Blocked on: T-087 (0.4.0), which is built on named color roles so this needs no
  second sweep; then mockups and his wording. Not started.
- **T-057** Clear the build-tool Snyk findings (SE-001). Why: the Snyk scope limit must go. Blocked on:
  nothing, but held until 0.3.0 ships (Jason, 2026-11-17). Deadline 2027-02-01 (SE-001 agrees).
- **T-039** Remove `legacy/`. Why: dead reference code. Held, date to be set (Jason, 2026-11-30). Blocked on:
  the date, and his word that day that 0.3.0 had no rollback.
- **T-051** Publish `sensor.pit_planner_cook` (HA phase 2). Why: automations outside the app. Blocked on: T-050.
- **T-052** Home Assistant blueprint. Why: ready-made notification. Blocked on: T-051.
- **T-053** Probe suggestions and pit-drop prompt (HA phase 3). Why: Next up offers Done, never automatic.
  Blocked on: T-050.
- **T-054** Probe times feed rate learning. Why: better rates. Blocked on: T-053.
- **T-055** Confirmed set-temp button (HA phase 4, optional). Why: the most grill control the app will ever
  have. Blocked on: Jason opting in, T-053.
- **T-060** Low and slow for tough cuts (brisket heated faster than the plan). Why: Jason's cook of
  2026-11-14. Blocked on: Jason choosing one of four candidates, sourced numbers, and two facts only he has
  (what the smoker went back up to 250F for; which Pit Boss probe pairs with which Chef iQ probe).
- **T-062** A name of the user's own for a food. Why: Jason wants "Dad's brisket". Blocked on: a mockup.
- **T-040** Lane chart full screen. Why: Jason's idea, landscape view. Blocked on: a mockup, then his OK.
- **T-041** Oven warming drawer: use it or drop it. Why: a stored field nothing uses. Blocked on: Jason's
  decision (offer it as a hold place at or above 140F, or remove it).
- **T-036** (Setup part) Restore from a file on a new phone's first screen. Why: a new phone has no data.
  Blocked on: Jason's decision on a version. 0.3.0 has it in Gear only. Source: BACKLOG, TASKS T-036,
  Jason 2026-11-16.
- **T-022** (note) Running behind, Keep serve: name every food that would come off after serve and select
  Move serve then. Why: today only the most-changed hold is named, as in 0.2.0. Blocked on: Jason's call
  (he said "maybe a future update").
- **T-056** Keep native access behind the interfaces (iOS readiness). Why: lets iOS be added later. Blocked
  on: T-015, T-030 (done) and T-045 (0.4.0).

## Untriaged

No task, no version. Nothing here is scheduled.

- **T-128** (proposed, on `ha-0.4.0`'s TASKS) Change a food's probe during a cook (Jason's phone session,
  2026-12-02). Why: today only at Start cook. The reviewer recommends 0.4.0. Blocked on: his decision, then a
  mockup.
- **T-129** (proposed, on `ha-0.4.0`'s TASKS) Pit tile: a quiet note when the smoker's set temp differs from
  the plan's (seen: set 180F, plan 225F). Later. Blocked on: his decision, then a mockup.
- **No task.** Pit Planner Pro (Jason, 2026-11-23): a paid tier to cover the store fees; beta testers get Pro
  forever; the first Play Store version has some limits; Pro hidden from GitHub, which publishes the free app
  only. Why: Apple's $99 a year and Google's $25. Decided (Jason, 2026-11-30): Pro goes in 0.3.1-beta.3,
  the launch build. It has tasks now (T-110 to T-122, above under 0.3.x) and a plan with his open questions:
  `docs/proposals/2026-11-30-pro-plan.md` (the first notes: `docs/proposals/2026-11-23-pro-version.md`).

- **No task.** Dial smokers with fixed presets and "pick by controller". Why: presets work in the engine but
  not in the picker's catalog. First case is Jason's own Pit Boss Sportsman 820 with Wi-Fi (PB0820SPW) with a
  newer card (5F steps, reports PB850SPW2); a "Pit Boss Sportsman 820" catalog entry comes with it. Blocked
  on: Jason's triage, sources for the presets and the 820 main and upper rack split, and how Smoke and High
  show. Found in: BACKLOG, Jason 2026-11-17, "after 0.3.0".
- **No task.** Go back on the full timeline to set what was missed: tap a step, adjust it. Why: cook of
  2026-11-14. Blocked on: a mockup. Found in: BACKLOG, "next version".
- **No task.** More than one smoker or griddle. Why: someone may own two. Touches Setup, Gear, the plan's
  cooker choice and rates per cooker. Blocked on: a mockup. Found in: BACKLOG, "next version".
- **No task.** Sources for the smoker specs still marked `verified: false` (sixteen picker entries). Why:
  left blank without a source. Blocked on: sources from Jason. Found in: the waiting-on-Jason page, SPEC
  section 12.

## Flags

Sources that disagree:

- T-068 (alarm ring log). Its TASKS entry says Jason moved it into 0.3.0 on 2026-11-16, and it is merged.
  The TASKS Versions section was fixed on 2026-11-17. WBS (Versions paragraph) and the BACKLOG row ("Planned
  before, not in 0.3.0") still put it in 0.5.0 or later and need updating. It is not listed above.
- T-039. WBS puts it in phase 10 (0.3.0). Its entry says one week after 0.3.0 ships. Listed under Later.
- T-060 and T-062. TASKS and BACKLOG say "next version"; WBS says "after the beta" (phase 11). None names
  0.3.x, 0.4.0 or 0.5.0.
- "0.3.x is reserved for bug fixes" (TASKS, WBS). The 0.3.x list above holds a feature (T-078), new Celsius
  choices needing a mockup, and the wings gating. Jason set T-078 as an exception; the others are new.

No version at all:

- T-036 (Setup restore), T-022 (note), T-040, T-041, T-056, T-057 (a date only), the dial smokers item,
  the timeline item, more than one cooker, the unverified specs.

Dependency points at a later version:

- T-056 (no version) depends on T-045 (0.4.0).
- T-060 candidate 4 (re-time from probes) depends on T-050 (0.4.0) and T-054 (0.5.0 or later).
- T-045 (0.4.0) lists T-043 as a dependency. T-043 is dropped, so the dependency should go.

Looks dropped but still open:

- T-043 (GitHub Pages `client_id` page) is dropped by Jason but its status is still `todo`. D-9 is dropped with
  it.
- The T-022 note (Keep serve naming every food) and T-041 were parked as "maybe" and still read `todo`.
- T-070 was dropped from 0.3.0 and moved to 0.5.0; its status line still says `todo` with no version
  mention (the version line above it has it).
