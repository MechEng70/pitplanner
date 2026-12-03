# Releasing Pit Planner

A checklist to cut a release from a cold start. Everything here is what the scripts do today
(`tools/release.sh`, `plugins/version.ts`, `tools/device/upgrade020.sh`, `package.json`). Design background:
`docs/design/TECH-DESIGN.md` section 12.

Releases are built on Jason's machine (no EAS, no CI) and go out through Google Play. Jason uploads the
bundle himself. Pushing and tagging each need Jason's yes.

**No GitHub releases (Jason, 2026-11-30).** From 0.3.1-beta.2 on, nothing is published on GitHub: no release,
no prerelease. A build reaches testers only through Play (the closed track for now). The
releases already on `MechEng70/pitplanner` (up to v0.3.1-beta.1) are left as they are: do not edit or delete
them; their removal comes later, on Jason's explicit yes.

## Never in the repo

- The keystore (`*.jks`, `*.keystore`) and `keystore.properties`. All three are git-ignored. Keep it that way.
- Keystore passwords, the key alias value, Snyk and GitHub tokens, the Snyk org ID. Snyk and `gh` read their
  own CLI config.
- APKs, bundles (`.aab`) and their mapping files. `release/` is git-ignored; they live there on the build
  machine. Bundles go to Google Play. APKs are for the emulator tests only (sections 5 and 5b); they are
  not given to anyone.

Add files to a commit by path. Never `git add -A` or `git add .`.

What to back up for signing: `docs/HANDOFF.md`, "Release signing: what to back up". Losing the key means
every user has to uninstall to get an update.

## Versions and versionCode

The version comes from `package.json` (`app.config.ts` reads it). `plugins/version.ts` turns it into the
Android versionCode:

`(major * 10000 + minor * 100 + patch) * 1000 + stage`

| Kind | Version | Stage | versionCode |
|---|---|---|---|
| alpha.N | 0.3.0-alpha.1 | N | 300001 |
| beta.N | 0.3.0-beta.1 | 300 + N | 300301 |
| rc.N | 0.3.0-rc.1 | 600 + N | 300601 |
| final | 0.3.0 | 999 | 300999 |

N is 1 to 299. Minor and patch are under 100. A prerelease always installs under its final release, and
every version installs over the one before. 0.1.0 (100) and 0.2.0 (200) used the old scheme and sit below
all of these, so 0.2.0 upgrades in place.

Which kind to use:

- **alpha:** internal builds, not given to anyone. Built with `--version` (below), from any branch state.
- **beta, rc:** builds for testers. They go to Play's closed track (Jason, 2026-11-30; until 0.3.1-beta.1
  they were GitHub prereleases, with the beta APK sent to a tester once).
- **final:** the production release on Play.

## 1. Before you start

- [ ] Every task for the release is done (`docs/design/TASKS.md`), and `docs/release-notes/<version>.md` is
      written and no longer says draft.
- [ ] No open high or critical finding without an entry in `docs/design/SECURITY-EXCEPTIONS.md`.
- [ ] On `main`, `git status` clean.
- [ ] `npm run check` passes (all six steps).
- [ ] `keystore.properties` is at the repo root (copy `keystore.properties.example`, fill it in, `chmod 600`).
- [ ] JDK 21 and the Android SDK are installed. The script uses `JAVA_HOME` (default
      `/usr/lib/jvm/temurin-21-jdk`) and `ANDROID_HOME` (default `~/Android/Sdk`).
- [ ] `release/pitplanner-0.2.0.apk` is in `release/` (for the upgrade test; it is not in git).

## 2. Set the version

- [ ] Set `version` in `package.json` and in `package-lock.json` (two places at the top). One way:
      `npm version <version> --no-git-tag-version`.
- [ ] Commit it by path: `git add package.json package-lock.json`, then commit. The release script refuses
      a working tree that is not clean, so the bump is committed before the build.

For an internal alpha, skip this step and use `--version`.

## 3. Build: `npm run release`

```
npm run release                                # the version in package.json; needs clean main
npm run release -- --version 0.3.0-alpha.4     # internal prerelease; any branch state
npm run release -- --dry-run                   # print the steps and checks, run nothing
npm run release -- --verify release/<apk>      # only check an APK's cert, app ID, version and app config
npm run release -- --bundle                    # the bundle for Google Play instead of the APK (section 3b)
```

- `--version` only takes a prerelease (`x.y.z-alpha.N`, `-beta.N`, `-rc.N`). For a release, bump
  `package.json`.
- `--verify` compares the APK with the version in `package.json`, or with `--version` when given.
- `--dry-run` lists problems it finds and carries on printing.

What a run does, in order:

1. Stops the test emulator (`tools/device/avd.sh stop`). The build needs the memory.
2. Runs `npm run check`.
3. Production prebuild: `APP_VARIANT=production APP_VERSION=<version> npx expo prebuild --platform android
   --clean --no-install`.
4. `./gradlew assembleRelease` in `android/`, with the same `APP_VARIANT=production APP_VERSION=<version>`,
   signed through `plugins/withReleaseSigning` and `keystore.properties`. The variable pair matters here
   too: expo-constants writes `assets/app.config` (what the app reads about itself at run time: Gear's
   version, the update check, Send to developer) during this build. 0.3.0-alpha.5 was built without them
   and said 0.2.0 inside (T-035).
5. Verifies the APK: signing certificate, app ID `io.github.mecheng70.pitplanner`, versionCode, versionName,
   and the embedded `assets/app.config`: the same version and versionCode, the app ID, variant `production`
   (`tools/release-app-config.mjs`).
6. Copies it to `release/pitplanner-<version>.apk` and prints its SHA-256. Keep that line for the release
   notes.
7. On exit, generates the development `android/` again, so `npm run android` and the gate keep working.

It stops before building when `keystore.properties` is missing, when the APK already exists in `release/`
(an APK is never overwritten), or, for a real release, when you are not on clean `main`.

A run takes about 20 minutes.

- [ ] The run ended with `cert ok; package: name='io.github.mecheng70.pitplanner' versionCode=... `,
      `app config ok: version <version>, versionCode <code>, ...` and a SHA-256 line.

## 3b. The bundle for Google Play: `npm run release -- --bundle`

Google Play takes an Android App Bundle (`.aab`), not an APK. `--bundle` builds it (T-102). It is a second
run: one run builds the APK, another the bundle, from the same commit and version.

```
npm run release -- --bundle                             # the version in package.json; needs clean main
npm run release -- --version 0.3.1-beta.1 --bundle      # a prerelease
npm run release -- --verify release/<aab>               # only check a bundle (add --version for a prerelease)
```

The same pipeline as the APK: the emulator stopped, `npm run check`, the production prebuild, the same
variable pair and signing, the development `android/` generated again on exit. What differs:

1. Gradle runs `bundleRelease`.
2. The bundle is verified: `jarsigner -verify` (a bundle is signed as a JAR; `apksigner` does not read one),
   the certificate SHA-256 from `keytool -printcert -jarfile`, then the app ID, versionCode and versionName
   from the base module's manifest, and the embedded `base/assets/app.config`.
3. Every permission the bundle asks for is printed, one `permission:` line each. This list is what Play
   Console's permission declarations have to cover. A bundle that asks for
   `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` is refused (`WRONG PERMISSIONS`): Play allows it for a few app
   types only (`PLAY_REFUSED` in `tools/release.sh`).
4. It writes three files and prints the bundle's SHA-256:
   - `release/pitplanner-<version>.aab`: upload this to Play Console.
   - `release/pitplanner-<version>-mapping.txt`: the R8 mapping file. Keep it with the bundle; Play uses it
     to make crash reports readable (the bundle carries a copy too).
   - `release/pitplanner-<version>-manifest-merger-report.txt`: Gradle's record of where each manifest
     line, permissions included, came from.

It stops before building when any of the three files already exists.

The bundle is signed with the same key as the APK. In Play Console that key is the upload key (and, if Play
App Signing was set up with it, the app signing key too). Play gives every upload its own check: a
versionCode can be uploaded once, so a bundle and the next bundle never share a version.

The emulator tests in sections 5 and 5b run on the APK. A bundle cannot be installed directly.

- [ ] The run ended with `cert ok; package: ...`, the `permission:` lines, `app config ok: ...` and a
      SHA-256 line.
- [ ] The `permission:` lines are the ones declared in Play Console.

### 3c. Play Console: the foreground service declaration (from 0.3.1-beta.2, T-105)

From 0.3.1-beta.2 the app has one foreground service, `RingService`, type `systemExempted`. Play asks apps
that target Android 14 and up to declare each type they use: Policy (or Monitor and improve) > App content >
Foreground service permissions. Fill it in before the bundle is sent for review. What the form asks
(support.google.com/googleplay/android-developer/answer/13392821), with the text to paste. Read the live
form: if it offers a use case list, pick the alarm one; if `systemExempted` is not listed, type it in.

- **Type:** System exempted (`FOREGROUND_SERVICE_SYSTEM_EXEMPTED`).
- **Use case:** Alarm (the app holds `USE_EXACT_ALARM`; it continues an alarm the user set, in the
  background).
- **Description:**
  "Pit Planner is a cooking timer for long barbecue cooks. The user plans a cook and taps Start cook; the app
  sets an exact alarm for each step (fire the smoker, wrap, pull, serve). When a step's alarm fires, a
  foreground service plays the alarm tone and vibration for up to 1 minute, or until the user taps Done or
  +15 min on the alert, swipes it away or ends the cook. The service runs only while a step is ringing."
- **User impact if deferred or interrupted:**
  "The step alarm would be late or silent. The user would miss a step of the cook (for example pulling the
  meat or turning the smoker down), which can ruin the food or leave it undercooked. The alarm must start at
  the step's time and keep ringing until the user responds."
- **Video:** a short screen recording, unlisted on YouTube or Drive, link pasted in the form: open Pit
  Planner, Gear, Alerts, tap "Send a test alert in 10 sec", lock the phone, the alert rings with Done and
  +15 min, tap Done and it stops. The steps the user takes to trigger the feature must be visible.
- [ ] The declaration is saved (App content shows it as complete) when Play Console asks for it.

**0.3.1-beta.2 (Jason, 2026-11-30):** uploaded to the closed track and sent for review at about 10:35 AM;
approved and published on the closed track the same day.
Play Console did not ask for the declaration at upload. If Google asks for it later: the
text is above, and the video (a test alert on the emulator's release build: Gear, Alerts, Send a test alert
in 10 sec, lock, the alert arrives, Done; `release/pitplanner-0.3.1-beta.2-fgs-demo.mp4`) is at
https://photos.app.goo.gl/msd35YuJ2VkoJu1K6.

## 4. Signing certificate

Every APK must carry this certificate SHA-256, or it will not install over the app people already have:

`b6c32d128659d5338c4a8c92f8d3214d96ecfd2430e63e6a76c54549b0880a29`

`npm run release` checks it and fails with `WRONG CERT` on any other. To check an APK again later:
`npm run release -- --verify release/pitplanner-<version>.apk`.

- [ ] Cert digest matches.

## 5. Upgrade test on the emulator

Emulator only. The script refuses to run against a phone. It installs the real 0.2.0 APK, makes data in
0.2.0's own screens, then installs the new APK over it.

```
tools/device/avd.sh start                                        # the release run stopped it
tools/device/upgrade020.sh setup                                 # 0.2.0 with gear, a saved rate, a plan, two past cooks
tools/device/upgrade020.sh check release/pitplanner-<version>.apk
tools/device/avd.sh stop
```

- `setup` stops if the release app or data from an earlier install is already on the emulator. It never
  uninstalls or deletes. Removing those is destructive: ask Jason first.
- `check` must end with `PASS  upgrade from 0.2.0`. It checks that the app opens with the "Pit Planner has a
  new look" notice and the full-import sentence, the imported cookers, saved rate, plan draft, units and
  past cooks in the database, that nothing was quarantined, and that the old files were kept as `.imported`
  copies.
- `upgrade020.sh live` (after `setup`) leaves a short cook running in 0.2.0 with alarms set, and
  `upgrade020.sh alarms` lists the pending alarms, for testing an upgrade in the middle of a cook.
- Checking the imported data on the Gear, Plan and History screens is by hand. A scripted check of the
  screens is not built yet (T-038).

- [ ] `PASS  upgrade from 0.2.0`.
- [ ] Gear, Plan and History show the imported data.

For 0.3.0, T-038 adds the upgrade on Jason's phone with his real data and a live cook. Every phone action
is listed first and waits for his yes.

## 5b. Locked-reboot test on the emulator (required before every release)

Required for every release (Jason, 2026-11-16, T-072): a phone that restarts overnight must have its cook's
alarms back before anyone unlocks it. On request at other times.

```
tools/device/locked-reboot.sh release/pitplanner-<version>.apk
```

- It runs on its own emulator, `pitplanner-lock` (the usual image with a PIN, so it boots locked like a
  phone after a restart). The script starts and stops it; the usual emulator is stopped first.
- It installs the release APK, goes through Setup, opens a plan file made for the run from the Files app,
  starts the cook, restarts the emulator, and while it is still locked checks: the app did not crash, every
  alarm still to come is registered again, and the first step that comes due rings (its alert is posted and
  its repeat is set). Then it unlocks and checks the app opens on the cook. About 20 to 25 minutes: it waits
  for a real step to come due.
- **The one place data is cleared.** At the start of each run the script runs `pm clear` on Pit Planner's
  data, on the `pitplanner-lock` emulator only. Jason's limit (2026-11-16): nowhere else, not the main
  emulator, not his phone. The script checks the target itself before clearing (an emulator serial, and
  the emulator's own name read back) and stops if it is anything else. Do not copy that line elsewhere.
- A release APK only. A dev build fails this test by design: it crashes at start while the phone is locked,
  in React Native's developer support code, which a release build does not run
  (`docs/alarm-testing.md`, "Locked restart on an emulator with a PIN"). That is a limit of dev builds: after
  a restart, a dev build's alarms come back when the phone is unlocked.
- The emulator proves the app's start-up while locked. It does not prove a maker's own power management:
  the same check runs once on Jason's phone with the release build at T-038, and once on the tester's
  Samsung at T-037.

- [ ] `== locked-reboot: PASS`, with every line above it a `PASS`.

## 5c. The guide's Gear pictures (a final release only, from 0.3.1)

For a final release (a version with no `-beta` or `-alpha`), so the version line in the guide reads the
released version (Jason, 2026-11-30; the pictures taken for 0.3.1-beta.3 read "Pit Planner 0.3.1-beta.3").
With the release APK on the emulator, at 115%, status bar cropped, 1080 wide like the other guide pictures:

- [ ] `docs/guide/gear-main-end.png`: Gear scrolled to the end, on an install that has Pro.
- [ ] `docs/guide/pro-gear-row.png`: the same view on a clean install (free). Without a Google Play account
      the emulator shows no price on the row.
- [ ] Both are committed before the tag.

0.3.1 is the exception (Jason, 2026-12-01): a beta is promoted to production as built (its own versionName,
the tested bundle, no rebuild). **Which beta (Jason, 2026-12-03):** 0.3.1-beta.4 (301304: beta.3 plus the
palettes, light mode and the Colors and Mode picker; T-138) if its two gates pass: alpha.5 passes his phone
check, and beta.4 reaches the closed testers by about 2026-12-06. Otherwise 0.3.1-beta.3 (301303) goes to
review unchanged. Never beta.2. The Gear pictures show the version line: they read "Pit Planner 0.3.1-beta.3"
today and are retaken from the beta.4 release build with the other guide pictures if beta.4 is the launch
build. A clean version name starts with 0.3.2, and this section applies from then.

## 6. Tag and push (Jason's yes first)

- [ ] `git tag v<version>` on the commit that was built. The tag must match `package.json` (`v0.3.0`), or
      the `--version` the build was given.
- [ ] `git push origin main` and `git push origin v<version>`.

## 7. Google Play (Jason uploads; no GitHub release)

Nothing is published on GitHub (Jason, 2026-11-30; see the top of this page). Do not run `gh release create`.

- [ ] The foreground service declaration is saved in Play Console if it asks for one (section 3c; it did
      not at 0.3.1-beta.2's upload).
- [ ] Jason uploads `release/pitplanner-<version>.aab` to the track (closed testing for a beta) and pastes
      the "Play text" from `docs/release-notes/<version>.md` as the release notes (500 characters at most).
- [ ] The bundle's SHA-256 is in `docs/release-notes/<version>.md`.
- [ ] After Play's review, phones get the build from Play. Claude does not install the APK in `release/`
      on a phone. Jason may put it on his own phone himself (it is signed with the same key as the Play
      copy, so `adb install -r` keeps the data), as he did for 0.3.1-beta.2's phone check.

What this leaves open (for Jason):

- From 0.3.1-beta.3 the app has no update check (T-119). Installs that came from GitHub (0.2.0, 0.3.0, the
  0.3.1-beta.1 APK) still ask GitHub and find nothing newer, so they are never told about the Play version.
  Those few people are told by Jason. Installing from Play over a GitHub install keeps the data (same key,
  higher version code).
- INSTALL, the guide, the README and SPEC describe Play only (T-116).

## 7b. Pit Planner Pro: Play Console and the purchase checks (from 0.3.1-beta.3; T-120, T-121)

Pro is one in-app product, bought through Google Play Billing in our own module (`modules/pit-billing`). The
emulator has no Play account and cannot buy: it covers the screens through the dev link
(`pitplanner://dev/pro?state=free|pro|grandfathered|pending|offline|restore-none|reset`, dev builds only).
A real purchase is tested on the closed track only.

**Once, in Play Console (Jason):**

- [ ] The payments profile is set up (Settings, Developer account). The full address showing on the listing
      is fine (Jason, 2026-11-30).
- [ ] A build that has the billing library is uploaded to the closed track. Play offers in-app products only
      after it has seen the billing permission in an upload.
- [ ] Monetize, Products, One-time products: the product is created and active.
  - Product ID: `pitplanner_pro` (it can never be changed or used again)
  - Name: `Pit Planner Pro`
  - Description: `All foods and every smoker in the picker. One payment, no subscription.`
  - Price: $4.99. Country: United States.
  - A "backwards compatible" purchase option on the product. The app reads the price and the offer from
    it; without one the app sees no price and Get Pro answers "Can't reach Google Play."
- [ ] Settings, License testing: the Google accounts that test are listed. Their purchases are free test
      purchases.
- [ ] Promo codes for `pitplanner_pro`: one per tester (Play allows 500 a quarter), sent by Jason.
- [ ] The store listing, the privacy policy and Data safety carry the Pro text
      (`docs/proposals/2026-11-30-pro-plan.md`, "Play Console: what Jason does"; the policy change is
      `docs/proposals/2026-11-30-privacy-policy.patch`; in the site repo it waits on the local branch
      `pro-privacy` and goes live the day the build is sent for review, on Jason's word). Data safety
      (Jason, 2026-11-30): Financial info, Purchase history, and App info and performance, Diagnostics: each
      collected, not shared, not ephemeral, required, for App functionality. The listing does not say the
      app has no internet access.

**Before every release that touches Pro or billing, on the closed-track build, on a real phone (about 20
minutes; Jason's hands, each step listed for him first):**

- [ ] Buy with the test card: Pro turns on, the six foods and the other makes open.
- [ ] Close the app and open it again: still on. Airplane mode: still on.
- [ ] Refund the test purchase in Play Console: Pro is off at the next start with a network. A cook that is
      running is not stopped.
- [ ] Restore purchase on an account that owns it: "Pro is back on." On one that does not: "No purchase
      found on this Google account."
- [ ] A slow test card: "Payment pending.", then Pro on when Play finishes it.
- [ ] Redeem a promo code on a fresh install: Pro on when the app comes back to the front.
- [ ] An install that had data before the Pro build (the upgrade from 0.3.1-beta.2): Pro is on, no tag
      anywhere, and Play was never asked.

**In the bundle's `--verify` output:** `com.android.vending.BILLING` is among the `permission:` lines. Whether
`android.permission.INTERNET` is there is recorded in TASKS T-119: it is removed only if nothing in the
merged manifest brings it back.

## 8. After the release

- [ ] `npm run snyk:monitor` (it runs `snyk monitor --all-projects --exclude=reference,release,legacy,docs,modules`).
      Run it after a release or a push to `main`, never per task. It is not part of `npm run check`.
      **Paused until 2026-12-01:** do not run it before then. Run it once on the first push in December.
- [ ] The phone on the Play track shows the new version in Gear after Play delivers it. (From
      0.3.1-beta.3 the app has no update check of its own: T-119.)
- [ ] Update `docs/HANDOFF.md` and the task's status line in `docs/design/TASKS.md`.

## If something fails

- `problem: ... already exists`: that version was already built. Bump the version or the prerelease number.
  Do not delete an APK that was given to anyone.
- `WRONG CERT`: the keystore in `keystore.properties` is not the release key. Stop. Do not publish.
- `WRONG PACKAGE OR VERSION`: the build did not pick up the version or the production variant. Stop and
  read the line it prints.
- `NOT SIGNED` (a bundle): Gradle did not sign it. Check `keystore.properties`. Stop. Do not upload.
- `WRONG PERMISSIONS` (a bundle): a library or a module added a permission Google Play restricts. The failed
  run prints each permission with the manifest it came from (from Gradle's manifest merger report, read
  before `android/` is deleted). Remove it at its source or block it in `app.config.ts`
  (`blockedPermissions`), and build again. Do not take the permission off the refused list to get a pass.
- `WRONG APP CONFIG`: the manifest is right but the app config inside the APK is not (the Gradle build ran
  without the production variant or the version). The app would show the wrong version and miss updates.
  Stop. Do not publish.
- Snyk's Gradle scan fails inside `npm run check`: see CLAUDE.md, "Quality gate". Never remove a gate step
  to get a pass.
