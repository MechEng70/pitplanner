# Disk and repo cleanup: inventory and what was done (2026-11-30)

**Done.** Step 1 was the inventory below. Step 2 ran the same day on Jason's approval, with his four
answers (at the end). Sizes were measured again right before deleting (`du -sb`, MB = 1,000,000 bytes).

## Done: what was removed (step 2, 2026-11-30)

- **Space freed on disk: 878.5 MB.** Old device test output 137.3 MB (19 folders and tar files, 17 loose
  pictures), seven worktree folders 188.3 MB, `legacy/` build output and device captures 104.8 MB, and in
  `release/` 448.0 MB: the alpha APK 98.2 MB, `manual-bundle-2026-11-20/` 121.9 MB and
  `superseded/0.3.1-beta.1-first-build-3ee20f4/` 228.0 MB (`release/superseded/`, then empty, went too).
- **Files removed from the repo: 53 tracked files, 17.1 MB in the working tree.** 47 pictures in
  `docs/fidelity` (the 5 the guide uses stay), `docs/fidelity-audit.md`, `docs/t037-checklist.md`,
  `docs/after-readout-checklist.md`, and the proposals `2026-11-16-data-export-ui.md`,
  `2026-11-16-open-decisions.md` and `2026-11-17-waiting-on-jason.md`. Git history keeps them; the public
  repo does not get smaller.
- **Worktrees and branches:** the seven older worktree folders are removed. Six of their branches are kept.
  The per-ABI branch `worktree-agent-a5e4bcdedac780e57` is deleted (it was at `71f1271`, 7 commits). T-089
  and T-108 keep their worktrees and branches.
- **Emulators (test data only; never the phone):** `/sdcard/w.xml` removed from `pitplanner` (49,794 bytes)
  and `pitplanner-api35` (15,934 bytes), and `/sdcard/u.xml` (37,792 bytes, 2026-11-18, the same kind of
  file) from `pitplanner`. `pitplanner-lock` and `pitplanner-api34` had neither. Each removal checked the
  target first: an emulator serial and the emulator's own name. Apps and their test data were left as they
  are (section 6).
- **Held first, then deleted the same day:** the two `release/` folders above. Each held a mapping file and
  the second was named for beta.1, which the approval said not to touch, so they waited for Jason's word
  naming them. He gave it: neither is on Play; the live beta.1 bundle (`cb18b34c...`) and both betas'
  mapping files in `release/` stay, and they did.
- **The emulator's test cook** (row in section 6): discarded on his word the same day, in the app (End cook,
  Discard this cook).
- **Left alone on his answer:** the 10.8 GB of build output in `node_modules`.
- Not touched: `release/` files for beta.1 and beta.2, signing files, every mapping file, anything a test or
  script reads, and the phone.

## The inventory as approved (step 1)

Totals as they were proposed: about 880 MB lasting (448 MB of it in the two `release/` folders above and the
alpha APK), 10.8 GB that comes back with the next build, 53 tracked files (about 17 MB), one branch.

## Always kept (your rule)

- Signing: `*.jks`, `*.keystore`, `keystore.properties` (git-ignored, at the repo root).
- The mapping file for every version on Play: `release/pitplanner-0.3.1-beta.1-mapping.txt` (beta.1, live
  on the closed track) and `release/pitplanner-0.3.1-beta.2-mapping.txt` (beta.2, to be uploaded).
- Current mockups (`docs/mockups`, 42 files) and guide pictures (`docs/guide`, 18 files).
- Anything a test or script reads. Checked with grep over `*.ts`, `*.tsx`, `*.mjs`, `*.js`, `*.sh`, `*.py`
  and `*.json` outside `node_modules`, `legacy` and the worktrees; what was found is in the Reason column.

## 1. Tracked in git

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `docs/fidelity/rn-03-setup-alerts.png`, `rn-12-live-warned.png`, `rn-13-cook-options.png`, `rn-15-cook-finished-rate.png`, `rn-18-griddle.png` | 1.1 MB (5 files) | tracked | Screen pictures used by the user guide; one is in the README too | keep | Guide pictures |
| `docs/fidelity/130pct-*`, `before-after-*`, `scales-*`, `fix-*`, `rn-12-live-conflict-lanes.png`, `t005-kit-gallery.png` | 8.0 MB (19 files) | tracked | Font scale and before/after comparison sheets from the port (T-004, T-005, 0.3.0) | delete: done | Named in no doc, test or script |
| The other 28 files in `docs/fidelity` (`rn-01` to `rn-20`, `rn-debug-*`, `rn-conflicts`, `timing-*`, `t002`, `t004`, `t010`) | 8.9 MB (28 files) | tracked | Pictures of the 0.3.0 screens beside their mockups, the record of the fidelity review | delete: done | Named only in TASKS and HANDOFF history; no test or script reads them |
| `docs/fidelity-audit.md` | 8 KB | tracked | The 0.3.0 fidelity audit notes | delete: done | Goes with the pictures; named only in HANDOFF |
| `docs/screenshots/pitboss_001.jpg` | 0.4 MB | tracked, and pushed | The Pit Boss chart from your 2026-11-14 cook (T-060 evidence) | keep | Your call in TASKS T-060 ("stays in the repo"). Note: `.gitignore` says this folder is never uploaded; this one file was added before that line |
| `docs/t037-checklist.md` | 52 KB | tracked | The Saturday cook checklist (T-037, done 2026-11-18) | delete: done | The task is done; four docs name it as history only |
| `docs/after-readout-checklist.md` | 28 KB | tracked | Fixes and checks after the 0.3.0 readout, every item closed out 2026-11-19 | delete: done | Closed out; ROADMAP, TASKS and HANDOFF name it as history only |
| `docs/parity.md` | 28 KB | tracked | The T-034 parity review | keep | Five test files cite its rows (`*.parity.test.ts*`) |
| `docs/alarm-testing.md`, `docs/ha-entities.md`, `docs/HA-INTEGRATION.md`, `docs/PLAYBOOK.md`, `docs/INSTALL.md`, `docs/DEVELOPING.md`, `docs/RELEASING.md`, `docs/ROADMAP.md`, `docs/USER-GUIDE.md` | 0.2 MB | tracked | Current docs | keep | In use. INSTALL and the guide's section 9 still describe GitHub installs (a text change, not a cleanup) |
| `docs/proposals/2026-11-16-data-export-ui.md` | 7 KB | tracked | Proposal for Export my data, built in 0.3.0 | delete: done | Built; named only in TASKS and HANDOFF history |
| `docs/proposals/2026-11-16-open-decisions.md` | 29 KB | tracked | The open decisions list of 2026-11-16 | delete: done | Replaced by HANDOFF's "Waiting on Jason" |
| `docs/proposals/2026-11-17-waiting-on-jason.md` | 14 KB | tracked | The waiting list of 2026-11-17 | delete: done | Replaced by HANDOFF's "Waiting on Jason" |
| `docs/proposals/2026-11-16-lock-screen-actions.md` | 25 KB | tracked | Lock-screen actions: the design that was costed and not built | keep | The record of a decision that can come back (TASKS cites it) |
| `docs/proposals/2026-11-16-security-pass.md` | 31 KB | tracked | The security pass findings (T-035) | keep | Security record; TASKS cites it and the manifest tests are named after its findings |
| `docs/proposals/2026-11-17-temp-step/` | 0.7 MB (10 files) | tracked | Mockups for the temp step question (T-082, shipped in 0.3.0) | keep | `StepQuestion.tsx` and `Setup.test.tsx` cite it |
| `docs/proposals/2026-11-23-pro-version.md` | 3 KB | tracked | Pro notes | keep | Needed for the beta.3 planning |
| `docs/proposals/2026-11-30-cleanup-inventory.md` | this file | tracked | This inventory | keep | Until step 2 is done |
| `docs/design/DASHBOARD-USAGE-BRIEF.md` | 12 KB | tracked | The work order for the dashboard round (done 2026-11-23) | keep | Says where each part of the old dashboard went; small |
| `docs/HANDOFF.md` | 216 KB (2,556 lines) | tracked | The handoff; 30 restart sections, most superseded | keep | In use. Trimming the sections before session 29 is a separate job: say if you want it |
| `reference/cook-day-planner.html` | 52 KB | tracked | The first single-file planner the app grew from | keep | Named in the Snyk exclude list (`package.json`); small |
| `legacy/` | 1.6 MB (157 files) | tracked | The 0.2.0 Capacitor app | keep | T-039 removes it; held, date to be set |

## 2. `release/` (git-ignored, 971 MB)

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `release/pitplanner-0.3.1-beta.2.aab`, `-mapping.txt`, `-manifest-merger-report.txt` | 68 + 49 + 0.1 MB | local only | Today's bundle for Play, its mapping file and merger report | keep | To upload; the mapping is kept for every version on Play |
| `release/pitplanner-0.3.1-beta.2.apk` | 102 MB | local only | Today's APK, used for the emulator tests | keep | The next release's upgrade test installs over it |
| `release/pitplanner-0.3.1-beta.1.aab`, `-mapping.txt`, `-manifest-merger-report.txt` | 68 + 49 + 0.1 MB | local only | The bundle that is live on Play's closed track (SHA-256 `cb18b34c...`), its mapping and report | keep | On Play |
| `release/pitplanner-0.3.1-beta.1.apk` | 102 MB | local only | The beta.1 APK, also on GitHub as a prerelease | keep | The only local copy once the GitHub releases go |
| `release/pitplanner-0.3.0.apk` | 102 MB | local only | 0.3.0, the last public release, also on GitHub | keep | Same |
| `release/pitplanner-0.2.0.apk` | 3.7 MB | local only | 0.2.0 | keep | `tools/device/upgrade020.sh` installs it |
| `release/pitplanner-0.1.0.apk` | 3.7 MB | local only | 0.1.0 | keep | Small; the first release |
| `release/manual-bundle-2026-11-20/` | 117 MB | local only | The bundle you built by hand before T-102 (SHA-256 `dfc361fc...`, version 0.3.0 / 300999), with its mapping | delete: done (held first; Jason's word, 2026-11-30) | Never uploaded: it still asks for the battery permission Play refuses. Its mapping matches nothing on Play |
| `release/superseded/0.3.1-beta.1-first-build-3ee20f4/` | 218 MB | local only | The first beta.1 build of 2026-11-20, before the text change | delete: done (held first; Jason's word, 2026-11-30) | Given to nobody; replaced the same morning |
| `release/superseded/pitplanner-0.3.0-alpha.1-code300.apk` | 94 MB | local only | An internal alpha from 2026-11-12 with the old version code | delete: done | Internal, never given out |

## 3. `tools/device/out/` (git-ignored, 140 MB)

No script reads an old run's pictures. `scripts/dashboard.py` reads `report.txt`; `locked-reboot.sh` writes
`locked-reboot.txt` and `locked-reboot.pitplan` again on every run.

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `report.txt`, `metro.log`, `locked-reboot.txt`, `locked-reboot.pitplan`, the hidden `.*.yaml` and `.*.xml` | under 0.1 MB | local only | The last device run and the rig's scratch files | keep | The dashboard reads `report.txt`; the rig rewrites the rest |
| `t105b-snackbar-2026-11-23/` | 0.5 MB | local only | The "Alarm volume is low" pictures you approved | keep | Current, until your beta.2 phone check is done |
| `t099-lock-screen-2026-11-30/` | 0.1 MB | local only | Today's lock-screen pictures for the guide | keep | Current |
| `checks-2026-11-17/` | 2.5 MB | local only | The 2026-11-17 device pass pictures | keep | T-108's merge compares against `t075-lanes-climb.png` in it. Delete after that merge |
| `phone/` | 2.6 MB | local only | Nine pictures from your phone, 2026-11-16 (cropped) | keep | `docs/alarm-testing.md` names them as evidence. Or move them out of the repo folder |
| `1.0/`, `1.15/`, `1.3/` | 1 + 32 + 27 MB | local only | The rig's pictures per font scale from the last full pass | delete: done | The rig makes them again on every run |
| `t082-2026-11-19/`, `turkey-2026-11-19/`, `chips-2026-11-19/`, `notyet-merge1-2026-11-19/`, `t061/`, `labels/` | 15 + 5 + 2.5 + 0.3 + 0.9 + 0.5 MB | local only | Pictures for looks that are done (all shipped in 0.3.0) | delete: done | The work shipped; nothing reads them |
| `t037-rehearsal-2026-11-18/`, `t037-overnight-2026-11-19/` | 12 + 3.3 MB | local only | Logs and pictures from the T-037 cook | delete: done | T-037 is done |
| `t102-alerts-115-2026-11-20/`, `t102-battery-path-2026-11-20/` | 6.5 + 2.3 MB | local only | The beta.1 alert and battery path pictures; holds the extra `api36-release-1-gear-row.png` (an earlier take of `...-needs-fix.png`, not byte-identical) | delete: done | T-102 shipped as beta.1 |
| `data-20261116-081424.tar`, `data-20261116-081448.tar` | 8.9 MB each | local only | Two backups of the dev build's app data from 2026-11-16 (`db.sh backup`) | delete: done | Two weeks old; the schema has moved on. Say if either holds something you want |
| `t064-2026-11-15/`, `t060-2026-11-15/` | 0.1 MB together | local only | Data and logs read from your phone on 2026-11-15 (0.2.0's storage, history, alarms) | delete: done | Your data: the earlier plan was to delete it after the readout. Or move it to your own backup |
| 17 loose pictures (`fast-cook-*.png`, `smoke.png`, `plan*.png`, `turkey-115.png` and others) | 8.8 MB | local only | Rig pictures and one-off looks | delete: done | The rig rewrites its own; the rest are done |
| `dashboard-backups/` | 0.2 MB | local only | Three copies of the hand-kept dashboard from 2026-11-19 | delete: done | That dashboard was replaced on 2026-11-23 |

## 4. Build outputs

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `node_modules/*/android/build` and `.cxx` (reanimated, expo-modules-core, worklets, gesture-handler, screens and others) | 10.8 GB | local only | Native build output Gradle leaves inside the packages | keep | Deleting frees 10.8 GB until the next release build makes it again (and that build is slower). Delete only if the disk is short |
| The rest of `node_modules` | 0.9 GB | local only | The packages | keep | Needed |
| `android/` | 0.8 MB | local only | The generated dev project (no build output in it right now) | keep | Prebuild makes it; the gate needs it |
| `modules/*/android/build` | 33 MB | local only | The three native modules' test builds | keep | The gate's Android tests make them again on every run |
| `build/gate/` | 0.1 MB | local only | The last gate run | keep | `scripts/dashboard.py` reads it |
| `.expo/`, `scripts/__pycache__/`, `dashboard.html` | 0.3 MB | local only | Caches and the generated dashboard | keep | Tiny; made again when missing |
| `legacy/android/app/build`, `legacy/android/.gradle` | 53 + 12 MB | local only | Build output of the 0.2.0 app | delete: done | `legacy/` is never built again |
| `legacy/tools/device/out` | 40 MB | local only | 0.2.0's device captures | delete: done | Nothing reads them; `legacy/` goes with T-039 anyway |
| `~/.gradle` (outside the repo) | 15 GB | not in the repo | Gradle's caches, shared with Bee Timer | keep | Not this repo's to clean; deleting it means every build downloads again |

## 5. Git worktrees and branches

`.claude/worktrees/` held nine worktrees, 253 MB (two after step 2). Removing a worktree folder (`git worktree remove`) keeps
its branch and every commit; only the checked-out copy goes. All nine are clean (no uncommitted changes).
None is merged into `main`.

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `agent-a9722352f6e84020b` (branch `worktree-agent-a9722352f6e84020b`, `7cbefe3`) | 32 MB | branch, local | T-089, remove the brine options | keep | Parked for merge after beta.2 |
| `agent-abf30bfb2a8411379` (branch `...abf30bfb2a8411379`, `3af747b`) | 32 MB | branch, local | T-108, lanes start at now, 6 hour cap | keep | Parked for merge after beta.2 |
| `agent-a5e4bcdedac780e57` (`71f1271`, 7 commits, 2026-11-17) | 27 MB | branch, local | Per-ABI APKs and the "publish only one arm64 APK" check for GitHub releases. Never built or verified | delete the worktree and the branch: done | With no GitHub releases, and Play splitting the bundle by itself, it has no use. Deleting the branch loses its 7 commits: your word only |
| `agent-a161bd82cecaed287` (`645cddf`) | 27 MB | branch, local | Smoker catalog sourcing, partial, none verified | delete the worktree, keep the branch: done | The retry needs the branch, not the folder |
| `agent-a4d0fb0875a099229` (`a0244b6`) | 27 MB | branch, local | T-044, Home Assistant auth logic (0.4.0) | delete the worktree, keep the branch: done | Work for 0.4.0 |
| `agent-a9241eb3e2b1eb08c` (`f0c1b98`, 2 commits) | 30 MB | branch, local | T-042, Home Assistant mockups, 20 pictures, 15 questions | delete the worktree, keep the branch: done | Waits for your review |
| `agent-a18cf3154316a2542` (`68eff4b`) | 28 MB | branch, local | Fish thickness mockups (T-071, 0.5.0) | delete the worktree, keep the branch: done | Waits for your review |
| `agent-a06dd404e2acfae2a` (`a654dd4`) | 27 MB | branch, local | Fish cook time sources | delete the worktree, keep the branch: done | Waits for your review |
| `agent-a00d9697f70d1c24c` (`9829fc2`) | 27 MB | branch, local | Wings on a smoker under 400F: options | delete the worktree, keep the branch: done | Waits for your review |
| `main`, `origin/main`, tags `v0.2.0`, `v0.3.0`, `v0.3.1-beta.1` | | branch and tags | The line of work and the releases | keep | `origin/main` is at `1e35215`; local `main` is ahead, pushed only on your word |

The seven older branches could be renamed to say what they hold (for example `parked/t044-ha-auth`). That is
a rename, not a cleanup: say if you want it.

## 6. On the emulators (test data only; nothing on a phone)

Checked on each emulator on 2026-11-30, started one at a time. A phone was connected to the computer during
the check; no command was sent to it.

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `pitplanner`: `/sdcard/w.xml` | 49,794 bytes | on the emulator | A screen dump left by a hand check on 2026-11-20 | delete: done | No script reads it |
| `pitplanner`: `/sdcard/u.xml` | 37,792 bytes | on the emulator | The same kind of file, from 2026-11-18 | delete: done | No script reads it |
| `pitplanner-api35`: `/sdcard/w.xml` | 15,934 bytes | on the emulator | The same, from 2026-11-20 (HANDOFF said it was removed on 2026-11-23; it was still there) | delete: done | No script reads it |
| `pitplanner-lock`, `pitplanner-api34`: `/sdcard` | | on the emulators | No stray file | keep | Nothing to remove |
| `pitplanner`: `/sdcard/Download/chk-*.json`, `chk-*.pitplan`, `cook.pitplan`; `pitplanner-lock`: `cook.pitplan`, `locked-reboot.pitplan` | small | on the emulators | Test files the rig and the locked-reboot test push and open | keep | `tools/device/run.sh` and `locked-reboot.sh` use them |
| `pitplanner`: the release app, 0.3.1-beta.2, with a brisket cook running (started 2026-11-30 for the guide picture) | | on the emulator | Test cook; its steps come due through the evening | delete: done (discarded on your word, 2026-11-30) | Ending or discarding a cook is a deletion: your word first |
| `pitplanner`: the dev build (0.3.0 dev), with a cook from 2026-11-23 | | on the emulator | The rig's seeded cook; it posts missed-step alerts when the app runs | keep | The rig seeds its own data on every run |
| `pitplanner-lock`: release 0.3.1-beta.2 with the locked-reboot test's cook; the dev build | | on the emulator | Left by today's locked-reboot run | keep | The test clears the release app's data itself at the start of every run |
| `pitplanner-api35`: release 0.2.0 (200) with its setup data; a dev build | | on the emulator | The real 0.2.0 for the upgrade test, put back on 2026-11-23 | keep | The 0.2.0 upgrade test before the final 0.3.1 |
| `pitplanner-api34`: a dev build only | | on the emulator | Android 14, for the alarm test | keep | See the table below |
| `tools/device/out/t102-alerts-115-2026-11-20/api36-release-1-gear-row.png` | 0.2 MB | local only | The extra picture named in HANDOFF: on the computer, not on an emulator | delete: done | Went with its folder (section 3) |

Emulators and system images, for the picture of the disk (outside the repo, all kept):

| Path | Size | In git | What it is | Suggestion | Reason |
|---|---|---|---|---|---|
| `~/.android/avd/pitplanner.avd` | 6.5 GB | not in the repo | The main test emulator (Android 16) | keep | Every device test |
| `~/.android/avd/pitplanner-lock.avd` | 3.4 GB | not in the repo | The emulator with a PIN | keep | The locked-reboot test, required before every release |
| `~/.android/avd/pitplanner-api35.avd` | 2.5 GB | not in the repo | Android 15; holds the real 0.2.0 with its data | keep | The 0.2.0 upgrade test before the final 0.3.1 |
| `~/.android/avd/pitplanner-api34.avd` and `system-images/android-34` | 1.9 + 4.2 GB | not in the repo | Android 14, for the alarm test on a tester's version | keep | Until the Samsung tester's check is settled. 6.1 GB if you decide Android 14 is no longer tested |
| `~/.android/avd/beetimer-api36.avd` | 3.1 GB | not in the repo | Bee Timer's emulator | keep | Not this project's |

## Jason's answers (2026-11-30)

1. The fidelity pictures: delete all 47 that the guide does not use, and `docs/fidelity-audit.md`.
2. The per-ABI branch `worktree-agent-a5e4bcdedac780e57`: delete it and its worktree.
3. `tools/device/out/t064-2026-11-15` and `t060-2026-11-15`: delete, no copy needed.
4. The build output in `node_modules`: leave it alone.

Every other row marked "delete" approved as written; rows marked "keep" stay; "delete the worktree, keep
the branch" means the folder goes and the branch stays. Not to be touched: `release/` files for beta.1 or
beta.2, signing files, mapping files, anything a test or script reads.
