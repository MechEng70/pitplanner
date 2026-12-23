# Security exceptions

Every high or critical Semgrep or Snyk finding is fixed, or written up here with a justification, an owner
and a review date. Nothing else may be ignored, excluded or scoped out of `npm run check`. When an entry is
resolved, mark it closed with the commit; do not delete it.

Format: ID, tool and rule, what was found, decision (false positive / not shipped / accepted risk),
justification, how it is excluded, follow-up task, review date.

---

## SE-001 Snyk Open Source: Android build-tool dependencies (AGP test runner, lint, Robolectric)

- **Status:** open. Scope limit approved by Jason 2026-11-12 and kept by him on 2026-11-12 for the SDK 58 count
  below. T-057 removes the limit by 2027-02-01.
- **Tool:** `snyk test --all-projects` on the Gradle projects of the generated `android/` (`app`, the
  autolinked Expo modules and `pit-alarms`).
- **Found (2026-11-12, Expo SDK 58: AGP 9.2.1, Gradle 9.4.1; 21 Gradle projects):** 53 unique high/critical
  issues, 6 critical (SNYK-JAVA-IONETTY-17254120 and -19005879; SNYK-JAVA-ORGBOUNCYCASTLE-16075260,
  -18512779, -18512810, -18519194). All come from build-machine configurations:
  - the AGP Unified Test Platform 32.2.1 (`com.android.tools.utp:*`, `com.google.testing.platform:*@0.0.9-alpha04`):
    `grpc-netty` -> netty 4.1.93/4.1.110, `sdk-common` -> guava, bouncycastle 1.79;
  - `com.android.tools.lint:lint-gradle` 32.2.1;
  - Robolectric 4.16 test dependencies of `expo`, `expo-modules-core`, `expo-dev-launcher`, `expo-dev-menu`
    (bouncycastle 1.81).
- **Decision:** not shipped. These libraries are resolved into Gradle configurations that drive unit,
  instrumented and lint runs on the build machine. They are not in the APK. The same scan limited to
  `releaseRuntimeClasspath` (exactly what is packaged) reports 0 vulnerable paths in all 21 projects
  (re-run 2026-11-12).
- **Exposure:** the netty and bouncycastle code runs only on Jason's machine during Gradle test and lint tasks
  (`testDebugUnitTest` for our modules; no `connectedAndroidTest` or managed devices). Device testing goes
  through `tools/device/`: adb, and Maestro from T-006.
- **How it is excluded:** `tools/snyk.sh` (called by `tools/check.sh`; the flag moved there from `check.sh`,
  doc corrected in T-035) passes `--configuration-matching='^releaseRuntimeClasspath$'` to `snyk test`. npm projects are scanned unchanged. `npm run snyk:monitor` still monitors all configurations,
  so the findings stay visible in the Snyk dashboard.
- **Follow-up:** T-057, upgrade AGP/Gradle within what the Expo SDK supports and re-run the full scan; if
  clean, remove the `--configuration-matching` flag and close this entry. Re-count after every Expo SDK upgrade.
- **Approval:** approved by Jason 2026-11-12 (TECH-DESIGN D-3), on the condition that `snyk:monitor` keeps
  covering all configurations and T-057 removes the limit by 2027-02-01. Scope confirmed unchanged by Jason
  2026-11-12 for the SDK 58 count (53).
- **History:**
  - 2026-11-12, Capacitor 0.2.0 build (AGP 8.13.0, 9 Gradle projects): 28 unique high/critical, all netty via
    the AGP 8.13.0 Unified Test Platform (`android-test-plugin-*@31.13.0`, `0.0.9-alpha03`).
  - 2026-11-12, first Expo prebuild (T-003): 53, as above (20 projects; `pit-alarms` added the 21st, same 53).

## SE-002 Snyk Code: "Hardcoded Non-Cryptographic Secret" in reference/cook-day-planner.html; reference and docs excluded

- **Status:** open (false positive, paths excluded). Review if anything under `reference/` or `docs/` is ever
  built, served or shipped.
- **Tool:** `snyk code test`, finding 63bb71cc-262e-4cdd-a928-e009eba2bb0c, line 463.
- **Found (2026-11-12):** `const KEY = 'cookDayPlanner.v2';`
- **Decision:** false positive and not shipped. The string is the name of a `localStorage` key, not a secret.
  `reference/` holds the archived single-file HTML planner the app replaces (SPEC header); it is kept for
  comparing scheduling rules, is not imported by `src/` or `engine/`, not bundled by Vite and not in the APK.
  `docs/` holds design documents, mockup sources (`docs/mockups/source/*.dc.html`) and screenshots: reference
  material, not shipped code.
- **How it is excluded:**
  - Snyk Code: `.snyk` `exclude.global`: `reference/**`, `docs/**` (plus `dist/**`, `release/**`, build output
    of scanned sources).
  - Semgrep: `.semgrepignore`: `reference/`, `docs/`.
  - `snyk test` (open source) is unaffected: neither folder has a manifest.
- **Shipped code still fully scanned (checked 2026-11-12):** of the 150 tracked or new files under `src/`,
  `engine/`, `data/` and `android/`, Semgrep scanned every text file (99); the 51 it skipped are binary
  (50 PNG resources, `gradle-wrapper.jar`). No file under those folders matches a `.snyk` exclude. Git-ignored
  local or generated paths under `android/` stay excluded from Semgrep on purpose: `build/` and `.gradle/`
  output, `app/src/main/assets/public/` (a copy of the Vite build of `src/`), `local.properties` (SDK path) and
  `keystore.properties` (signing passwords, never committed; scanning it would print them).
- **Follow-up:** none. Do not edit `reference/` to satisfy the scanner. Re-check the coverage numbers if the
  exclude lists change: `semgrep scan --json --no-git-ignore ...` (`paths.scanned`) against
  `git ls-files --cached --others --exclude-standard src engine data android`.

- **Extended in T-002 (2026-11-12) to `legacy/`:** the Capacitor app (0.2.0 UI, Android sources, Vite
  config, WebView device scripts) moved there as reference until 0.3.0 reaches parity (TECH-DESIGN D-6), and
  is deleted in T-039. Nothing at the root imports it; it is not built, linted, tested or packaged from
  `main`. The shipped 0.2.0 code was scanned by this gate before the move (commits up to `b524245`); a 0.2.x
  hotfix is built on a branch from tag `v0.2.0`, where the old gate (and the old paths) apply.
  Excluded in `.snyk` (`legacy/**`), `.semgrepignore` (`legacy/`), and `snyk test --exclude=...,legacy`
  (its Gradle project would otherwise be scanned as a second app). Since the Snyk step moved to
  `tools/snyk.sh` that list is `EXCLUDE=reference,release,legacy,docs,modules,.claude`: `modules` because a
  module's `build.gradle` cannot run alone (it is scanned as a subproject of `android/`, TECH-DESIGN section
  11), `.claude` per SE-004 (doc corrected in T-035).
  Also excluded from Semgrep: the generated `android/` and `.expo/` (Continuous Native Generation,
  TECH-DESIGN D-7). Their sources (`app.config.ts`, and from later tasks `plugins/` and `modules/`) are
  scanned; `snyk test` still scans the generated Gradle project's dependencies (scope per SE-001).

## SE-003 Snyk Open Source: `braces` and `open` in Expo / React Native dev tooling

- **Status:** open, approved with conditions by Jason 2026-11-12. Expires 2027-02-10 (90 days); re-check
  earlier on any trigger below.
- **Tool:** `snyk test --all-projects` (npm, `package-lock.json`).
- **Found (2026-11-12, first scan of the Expo stack):**
  - SNYK-JS-BRACES-19963945 (CVE-2026-93687), high, Uncontrolled Recursion, published by Snyk 2026-09-20.
    Installed: `braces@3.0.3`, one copy in the tree (`npm ls braces`: deduped), the latest release. Snyk's
    vulnerable range is `*` (every version) and it lists no fixed version. Paths: `metro > metro-file-map >
    micromatch@4.0.8 > braces` (from `react-native` and from `expo > @expo/cli > @expo/metro`).
    Not CVE-2024-4068 (SNYK-JS-BRACES-6838727, "Excessive Platform Resource Consumption within a Loop", fixed
    in 3.0.3; checked on security.snyk.io 2026-11-12): 3.0.3 already contains that
    fix, and Snyk does not report it here. So an override has no version to move to; it was not that an
    override failed to reach the package.
  - SNYK-JS-OPEN-22112123 (CVE-2026-119025), high, Improper Encoding or Escaping of Output in `open@8.4.2`
    (vulnerable `<11.0.0`, fixed in 11.0.0, published 2026-11-01), via
    `@react-native/dev-middleware` (from `expo > @expo/cli` and from `react-native > community-cli-plugin`).
- **Override tried first (Jason's condition), 2026-11-12, in a scratch copy of the project:**
  - `braces`: no fixed release exists (3.0.3 is the latest, and it is the vulnerable version; `micromatch`
    4.0.8 is also the latest). Nothing to override to.
  - `open`: the only fix is `open@11`, which is ESM-only. With `"overrides": { "open": "^11.0.4" }`,
    `require("open")` in `@react-native/dev-middleware` (`DefaultToolLauncher.js`) returns the module
    namespace, not a function: its fallback `await open(url)` throws `TypeError: open is not a function`
    whenever launching the debugger in Chrome fails. That breaks a dev-tool path, so the override was not
    applied.
- **Decision:** not shipped. Metro (the bundler and its file watcher) and dev-middleware (the dev server that
  opens the JS debugger in a browser) run on the build machine only. Checked: the source map of the Android
  bundle (`npx expo export --platform android --source-maps`) lists 1116 modules, none from `braces`,
  `micromatch`, `open`, `metro-file-map` or `@react-native/dev-middleware`.
- **Exposure:** `braces` would need an attacker-controlled glob pattern fed to Metro's watcher; `open` would
  need an attacker-controlled URL passed to the dev server's "open debugger" endpoint, which listens on the
  local machine during development only.
- **How it is excluded:** `.snyk` `ignore` entries for only these two issue IDs, each only on its two
  dependency paths (metro / dev-middleware from `expo` and from `react-native`), with a reason and
  `expires: 2027-02-10`. Any other path to these packages, or any other issue in them, still fails the gate.
  `snyk monitor` keeps reporting them.
- **Re-check (run `snyk test`, retry the override) when any of these happens:**
  - an Expo SDK, `react-native`, `@expo/cli` or Metro upgrade;
  - a `braces` release above 3.0.3, or a `micromatch` release that drops it;
  - `@react-native/dev-middleware` switching to `import()` of `open` or to `open` 11+;
  - Snyk reporting a new path to either package, or a new issue in either;
  - the ignores expiring on 2027-02-10 (the gate fails again then; re-approve or remove).
  If a re-check clears both, delete the `.snyk` ignores and mark this entry closed.
- **Approval:** Jason, 2026-11-12, with conditions: try npm overrides first (done, above); if they fail, ignore
  only these two packages on these paths, 90-day expiry, re-check triggers written down.

## SE-004 Agent worktrees under `.claude/` are not read by the gate

- **Status:** open, approved by Jason 2026-11-15 ("option 1": start the agents and make the gate skip
  `.claude/`). Not a finding: a scope rule.
- **Tools:** all of them: Prettier, ESLint, Jest's module map, Semgrep, Snyk Open Source and Snyk Code.
- **Found (2026-11-15):** with three agent worktrees under `.claude/worktrees/`, `npm run check` failed at
  step 1: Prettier read the worktrees, tripped on a device fixture there, and rewrote two fixture files in
  each. The other tools would have scanned every worktree as well.
- **Decision:** not shipped and not `main`. `.claude/` is untracked and holds only Claude Code's local files
  and agent worktrees: full copies of this repo on other branches, in progress. Nothing under it is built
  into the app from there.
- **Why nothing escapes the gate:** an agent's work reaches `main` only by merge or cherry-pick, and every
  merge runs the whole of `npm run check` on `main`, where the same files are scanned in place.
- **How it is excluded:** `.claude/` in `.prettierignore`, the ESLint `ignores`, `modulePathIgnorePatterns`
  in `jest.config.js`, `.semgrepignore`, `EXCLUDE` in `tools/snyk.sh` and `exclude.global` in `.snyk`.
- **Follow-up:** never put source that ships under `.claude/`. If that ever changes, remove these lines.

## SE-005 Snyk Open Source: `domutils` `removeSubsets()` (SNYK-JS-DOMUTILS-23745867)

- **Status:** open, approved by Jason 2026-12-23. Expires 2027-02-21.
- **Tool:** `snyk test --all-projects` (npm, `package-lock.json`).
- **Found (2026-12-23):** CVE-2026-145165, high, Inefficient Algorithmic Complexity, published 2026-12-04, in
  `domutils@3.2.2` (vulnerable `>=1.3.0 <4.1.0`, fixed in 4.1.0). `removeSubsets()` gets very slow on large
  nested markup.
- **Decision:** not shipped.
- **Evidence that it is not in the app (2026-12-23):**
  - Only `react-native-svg/css` loads `css-select`, which loads `domutils`. The app's two imports of
    `react-native-svg` (`src/components/kit/icons.tsx` and `sheet.tsx`, the same on `main` and
    `release-0.3.1-beta.4`) take shapes from the main entry, which does not load that part.
  - The 0.3.1-beta.4 bundle (301304, `d5e36f8`; the same JS file in the AAB and the APK), disassembled with
    `hermesc -dump-bytecode`: no `removeSubsets`, no `selectAll`, no `cssSelect`, no `csstree`. `SvgCss` and
    `inlineStyles` are there only as `react-native-svg`'s stubs, which throw "moved to a sub-package".
  - `main`: `npx expo export --platform android --source-maps` lists 1807 modules, none from `domutils`,
    `css-select`, `css-tree` or `react-native-svg`'s `css` folder. Both refs have the same `package-lock.json`.
- **Outside input:** the code is not in the app, so a shared `.pitplan` file, a restore file, a deep link or Home
  Assistant data cannot reach it. (Neither ref has the Home Assistant code; it is on `ha-0.4.0`.)
- **How it is excluded:** a `.snyk` `ignore` entry for SNYK-JS-DOMUTILS-23745867 only, on the one path `react-native-svg > css-select > domutils`, with `expires: 2027-02-21`
  (60 days). Any other path to the package, or any other issue in it, still fails the gate.
- **Re-check when:** `react-native-svg` or Expo is upgraded, the app imports anything new from
  `react-native-svg`, Snyk reports a new path or issue, or the ignore expires. The real fix is T-143 (0.3.2).
- **Approval:** Jason, 2026-12-23: one exception per finding, on the condition that none is reachable.

## SE-006 Snyk Open Source: `domutils` `getFeed()` (SNYK-JS-DOMUTILS-23745872)

- **Status:** open, approved by Jason 2026-12-23. Expires 2027-02-21.
- **Tool:** `snyk test --all-projects` (npm, `package-lock.json`).
- **Found (2026-12-23):** CVE-2026-145164, high, Allocation of Resources Without Limits or Throttling, published
  2026-12-04, in `domutils@3.2.2` (vulnerable `>=2.8.0 <4.1.0`, fixed in 4.1.0). `getFeed()` runs out of memory
  on a made-up RSS or Atom feed.
- **Decision:** not shipped. The app reads no feeds, and `css-select` does not call `getFeed()` either.
- **Evidence that it is not in the app (2026-12-23):**
  - Only `react-native-svg/css` loads `css-select`, which loads `domutils`. The app's two imports of
    `react-native-svg` (`src/components/kit/icons.tsx` and `sheet.tsx`, the same on `main` and
    `release-0.3.1-beta.4`) take shapes from the main entry, which does not load that part.
  - The 0.3.1-beta.4 bundle (301304, `d5e36f8`; the same JS file in the AAB and the APK), disassembled with
    `hermesc -dump-bytecode`: no `getFeed`, no `selectAll`, no `cssSelect`, no `csstree`. `SvgCss` and
    `inlineStyles` are there only as `react-native-svg`'s stubs, which throw "moved to a sub-package".
  - `main`: `npx expo export --platform android --source-maps` lists 1807 modules, none from `domutils`,
    `css-select`, `css-tree` or `react-native-svg`'s `css` folder. Both refs have the same `package-lock.json`.
- **Outside input:** the code is not in the app, so a shared `.pitplan` file, a restore file, a deep link or Home
  Assistant data cannot reach it. (Neither ref has the Home Assistant code; it is on `ha-0.4.0`.)
- **How it is excluded:** a `.snyk` `ignore` entry for SNYK-JS-DOMUTILS-23745872 only, on the one path `react-native-svg > css-select > domutils`, with `expires: 2027-02-21`
  (60 days). Any other path to the package, or any other issue in it, still fails the gate.
- **Re-check when:** `react-native-svg` or Expo is upgraded, the app imports anything new from
  `react-native-svg`, Snyk reports a new path or issue, or the ignore expires. The real fix is T-143 (0.3.2).
- **Approval:** Jason, 2026-12-23: one exception per finding, on the condition that none is reachable.

## SE-007 Snyk Open Source: `plist` (SNYK-JS-PLIST-23844845)

- **Status:** open, approved by Jason 2026-12-23. Expires 2027-02-21.
- **Tool:** `snyk test --all-projects` (npm, `package-lock.json`).
- **Found (2026-12-23):** CVE-2026-124078, high, titled "XML Entity Expansion", published 2026-12-07, in
  `plist@3.1.1` (vulnerable `<5.0.1`, fixed in 5.0.1). The advisory's text names `parseBinary` and a made-up
  binary plist, which does not match its title; `plist@3.1.1` has no `parseBinary`. The decision does not rest
  on that: no part of `plist` is in the app.
- **Decision:** not shipped. `plist` reads and writes iOS project files. `@expo/config-plugins` loads it through
  `xcode` on the build machine, during prebuild and by the Expo command line. The app builds for Android only.
- **Evidence that it is not in the app (2026-12-23):**
  - No app, engine, module or plugin file imports `plist`, `simple-plist` or `xcode`, on `main` or on
    `release-0.3.1-beta.4`.
  - The 0.3.1-beta.4 bundle (301304, `d5e36f8`), disassembled with `hermesc -dump-bytecode`: no `parseBinary`, no
    `bplist`, no `simple-plist`. None in its dex files or arm64 libraries either.
  - `main`: `npx expo export --platform android --source-maps` lists 1807 modules, none from `plist`,
    `simple-plist`, `bplist-parser`, `xcode` or `@expo/config-plugins`. Both refs have the same
    `package-lock.json`.
- **Outside input:** the code is not in the app, so a shared `.pitplan` file, a restore file, a deep link or Home
  Assistant data cannot reach it. (Neither ref has the Home Assistant code; it is on `ha-0.4.0`.) On the
  build machine it would only read this project's own files.
- **How it is excluded:** a `.snyk` `ignore` entry for SNYK-JS-PLIST-23844845 only, on the three paths Snyk reports (from `expo > @expo/cli`, `expo-sharing` and `expo-splash-screen`), with `expires: 2027-02-21`
  (60 days). Any other path to the package, or any other issue in it, still fails the gate.
- **Re-check when:** `react-native-svg` or Expo is upgraded, the app imports anything new from
  `react-native-svg`, Snyk reports a new path or issue, or the ignore expires. The real fix is T-143 (0.3.2).
- **Approval:** Jason, 2026-12-23: one exception per finding, on the condition that none is reachable.

---

## Below the gate (for awareness, not exceptions)

- Snyk Code, low: "Path Traversal" in `tools/device/*.mjs` (now `legacy/tools/device/`) (backup, capture, cook, ...). These are
  developer-only scripts run by hand on Jason's machine with paths from their own arguments; not shipped.
  Revisit if any of them ever takes input from a file or network source.
