# Usage log

One row per task (and per throttle decision), so Jason can see where plan usage goes. Times are local
(Eastern). Size: S (under 30 min), M (30 to 90 min), L (over 90 min). 5h and Wk are the 5-hour and weekly
used % from the status line snapshot (`~/.claude/usage-snapshot.json`) at the start and end of the task.
Throttle is the decision taken before the task (`docs/PLAYBOOK.md` section 9). "n/a": not read at that point.
Logging starts with the DASH round (2026-11-23); nothing before it is backfilled. `scripts/dashboard.py` reads
the first table and the "Time and tokens" section.

| Task | Model | Agent or main | Start | End | Size | 5h start | 5h end | Wk start | Wk end | Throttle | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| DASH-1 | Opus 5.5 | main | 2026-11-23 11:08 | 2026-11-23 11:11 | S | 7 | n/a | 61 | n/a | wide open (61% vs 100% budget, day 7) | Read Bee Timer's files and the old page; mapping in the brief |
| DASH-2 | Opus 5.5 | main | 2026-11-23 11:11 | 2026-11-23 11:13 | S | n/a | 8 | n/a | 61 | wide open | Global status line; settings.json backed up first |
| DASH-3 | Opus 5.5 | main | 2026-11-23 11:13 | 2026-11-23 11:19 | M | 8 | 9 | 61 | 61 | wide open | Generator, TASKS statuses, ROADMAP goals and risks, HANDOFF Dashboard section, gate output |
| DASH-4 | Opus 5.5 | main | 2026-11-23 11:19 | 2026-11-23 11:21 | S | 9 | 9 | 61 | 62 | wide open | Timer script; safety net tested |
| DASH-5 | Opus 5.5 | main | 2026-11-23 11:21 | 2026-11-23 11:21 | S | 9 | 9 | 62 | 62 | wide open | USAGE.md; the old page's time and tokens moved here |
| DASH-6 | Opus 5.5 | main | 2026-11-23 11:23 | 2026-11-23 11:22 | S | 9 | 9 62 | 62 |  | wide open | CLAUDE.md dashboard and usage rules, HANDOFF, DEVELOPING |
| DASH-7 | Opus 5.5 | main | 2026-11-23 11:23 | 2026-11-23 11:27 | S | 9 | 10 | 62 | 62 | wide open | Gate run twice: first failed on 13 Jest timeouts at load 18 (Jest alone then passed 1002); second passed all six |
| T-105 replan | Opus 5.5 | main + 1 Sonnet agent | 2026-11-23 18:42 | 2026-11-23 18:55 | S | 7 | 8 | 65 | 65 | wide open (65% vs 100% budget, day 7) | T-105 into beta.2, alarm volume (B); Play rules checked; beta.2 plan; docs only |
| T-105 shortService check | Sonnet 5.5 | agent | 2026-11-23 18:51 | 2026-11-23 18:54 | S | 8 | 8 | 65 | 65 | wide open | Not used: AOSP refuses it from BOOT_COMPLETED at target 35+ |
| T-105a | Opus 5.5 | agent | 2026-11-23 19:00 | 2026-11-23 19:40 | L | 8 | n/a | 65 | n/a | wide open | Ring service; merged bbdf694 |
| T-089 | Opus 5.5 | agent | 2026-11-23 19:56 | 2026-11-23 20:04 | S | n/a | n/a | 66 | n/a | wide open (66% vs 100% budget, day 7) | Remove brine; parked |
| T-108 | Opus 5.5 | agent | 2026-11-23 19:56 | 2026-11-23 20:04 | S | n/a | n/a | 66 | n/a | wide open | Lanes start at now; parked |
| T-105 integrate and device | Opus 5.5 | main | 2026-11-23 19:40 | 2026-11-23 20:30 | M | n/a | 24 | 66 | 68 | wide open | Merge, docs, snackbar wiring, gate, emulator checks, pictures, answers on 0.3.x tasks, docs and restart prompt |
| T-104 | Fable 5.2 | main | 2026-11-30 09:12 | 2026-11-30 09:19 | S | 1 | 3 | 3 | 4 | wide open (3% vs 100% budget, day 7; 5-hour under 70%) | Portrait not required: config plugin, tests failing first; gate passed on the second run (first: 12 Jest timeouts at load 13, cold cache) |
| 0.3.1-beta.2 build and checks | Fable 5.2 | main | 2026-11-30 09:19 | 2026-11-30 10:20 | L | 3 | n/a | 4 | n/a | wide open (4% vs 100% budget, day 7) | APK and bundle, verify, upgrade from beta.1, test alert, locked reboot, lock-screen picture (re-shot 10:33), Play video; no GitHub release (Jason) |
| Cleanup inventory and step 2 | Fable 5.2 | main | 2026-11-30 10:10 | 2026-11-30 10:38 | M | n/a | 16 | n/a | 6 | wide open | Inventory, Jason's approval, 528.7 MB freed, 53 tracked files removed, emulator leftovers; phone check recorded; no agents |
| Jason's answers, T-109, dashboard Later fold | Fable 5.2 | main | 2026-11-30 10:43 | 2026-11-30 10:55 | M | 18 | n/a | 6 | n/a | wide open (6% vs 100% budget, day 7; 5-hour under 70%) | Two release folders deleted, emulator cook discarded, guide line, T-109, Play upload recorded, Waiting cut to 0.3.1 with Later folded (test first), tag and push |
| T-089 merge | Fable 5.2 | main | 2026-11-30 10:56 | 2026-11-30 11:01 | S | 21 | n/a | 7 | n/a | wide open (7% vs 100% budget, day 7; 5-hour under 70%) | Merge, at-merge tidy-ups, gate, push |
| T-108 merge | Fable 5.2 | main | 2026-11-30 11:01 | 2026-11-30 11:12 | M | n/a | n/a | n/a | n/a | wide open | Merge, label fit fix test first, SPEC, engine suite's window test, gate twice, push, rig pictures |
| Pro mockups | Opus 5.5 | agent | 2026-11-30 10:55 | 2026-11-30 11:04 | M | 21 | n/a | 7 | n/a | wide open | Nine states at 115% and 130%, HTML and PNG; 202k tokens; merged 18cd75e |
| Pro plan (E) | Fable 5.2 | main | 2026-11-30 11:04 | 2026-11-30 11:20 | M | n/a | n/a | n/a | n/a | wide open | Plan, 21 questions, T-110 to T-122, ROADMAP 0.3.2, review page; docs only |
| 0.3.1-beta.3 build: T-109 to T-119 | Fable 5.2 main; agents: Opus x8, Fable x1, Sonnet x1 | main + 10 agents, five at once | 2026-11-30 11:36 | 2026-11-30 13:10 | L | 37 (reset 11:40) | 42 | 9 | 17 | wide open (9% vs 100% budget, day 7; 5-hour under 70%) | Two waves; one merge at a time, gate after each (12 gate runs); agent tokens about 1.9M; dev build for pictures stopped by the memory watch at 3.9 GB, pictures next session |
| 0.3.1-beta.3 pictures, release build and checks | Fable 5.2 | main | 2026-11-30 15:10 | 2026-11-30 18:55 | L | 54 (reset 16:40) | 9 | 19 | 22 | wide open (19% vs 100% budget, day 7; 5-hour under 70%) | Dev build, rig at 115% and 130% (pro, plan, six more; three rig taps fixed), guide pictures, release notes, APK and bundle, verify, upgrade from beta.2, clean install, locked reboot 6 of 6; no agents (device and build work is serial) |
| Jason's evening answers | Fable 5.2 | main | 2026-11-30 19:22 | 2026-11-30 19:35 | S | 10 | n/a | 22 | n/a | wide open (22% vs 100% budget, day 7; 5-hour under 70%) | Four guide pictures from the release APK, the privacy branch in the site repo (local), Data safety with Diagnostics, the tester email, Waiting on Jason in his order; no agents |
| Jason's later answers | Fable 5.2 | main | 2026-11-30 19:36 | 2026-11-30 19:45 | S | 12 | n/a | 23 | n/a | wide open (23% vs 100% budget, day 7; 5-hour under 70%) | RELEASING 5c (Gear pictures at the final release), privacy page's Children and Deleting lines on the local branch, beta.2 approved recorded; docs only, no agents |
| Snyk monitor; the dashboard's Testing card and fold; HANDOFF for the Play steps of 2026-12-01; the lockfile bump | Fable 5.2 main; agent: Opus x1 | main + 1 agent | 2026-12-01 08:43 | 2026-12-01 09:02 | S | 2 | 6 | 0 | 1 | wide open (0% vs 20% budget, day 1; 5-hour under 70%) | Monitor exit 0, 27 snapshots; agent 93 s, about 80k tokens, two files; three gate runs (step 4 flake; step 6 red on 4 new Snyk findings in cross-spawn and ws; green after `npm update cross-spawn ws`); tester email reworded; pushed |
| Waiting on Jason after the Play Console review; the tester email in two templates; `scripts/usage_count.py` and the recount | Fable 5.2 | main | 2026-12-01 09:04 | 2026-12-01 09:18 | M | 7 | 11 | 1 | 2 | wide open (1% vs 20% budget, day 1; 5-hour under 70%) | Second snyk:monitor (exit 0); counter with 9 tests and 3 dashboard tests, failing first; a regression fixed (the section heading took the whole section); one gate run, green; pushed; no agents |
| 0.3.2 mockups (T-084, T-085, T-088) and the Home Assistant review page; the review page; RELEASING 5c, the tag, the dashboard's sub-lines | Fable 5.2 main; agents: Opus x2 | main + 2 agents at once | 2026-12-01 09:21 | 2026-12-01 09:35 | M | 11 | 19 | 2 | 3 | normal (2% vs 20% budget, day 1; 5-hour under 70%) | Agents 9:23 to 9:32, about 221k and 194k tokens, docs and pictures only, each in its own worktree, no emulator; one branch off main, not merged, not pushed; one gate run for the dashboard change, green |
| Proposals branch, fixes after the reviewer's look (picture 07 from the engine, 05, 01, M7, M38; HA pictures for Pro; H28) | Fable 5.2 main; agents: Opus x2 | main + 2 agents at once | 2026-12-01 09:40 | 2026-12-01 09:50 | M | 20 | n/a | 3 | n/a | normal (3% vs 20% budget, day 1; 5-hour under 70%) | Fresh agents (the first two could not be resumed once their worktrees were removed), about 197k and 165k tokens, in the branch's worktree on separate folders, no commits by them; no gate (docs and pictures, not on main); the review page updated |
| Jason's answers recorded; the 0.3.2 stack: T-123, T-088, T-084, T-085 | Fable 5.2 main; agents: Opus x8 runs | main + one agent at a time (docs agents alongside) | 2026-12-01 10:03 | 2026-12-01 11:23 | L | 26 | 52 | 4 | 9 | normal (4% vs 20% budget, day 1; 5-hour under 70%) | Three docs agents (answers, second answers, the Android docs read), four build agents one after another on stacked branches (they share cook.ts, store.tsx, CookScreen.tsx), the T-088 agent resumed once for the review; 8 gate runs, all green, one started on the wrong commit and stopped; build agents about 186k, 264k, 195k and 262k tokens |
| Reviews and follow-ups on the stack (T-126, durations, rig), the pictures, the Pro cold-start check, the site, T-044 clean | Fable 5.2 main; agents: Opus x4 runs, Fable x1 (the Pro code read) | main + one agent at a time; none during emulator work after the crash | 2026-12-01 11:22 | 2026-12-01 14:05 | L | 52 (reset 11:40) | n/a | 9 | n/a | normal (9% vs 20% budget, day 1; 5-hour under 70%) | Emulator: dev build once, rig runs in 24-hour and 12-hour, 14 reboots on the release build, pictures; it died once under agents' test load. 6 more gate runs, all green. The site repo pushed on Jason's yes |
| HA branch: T-045 to T-047 with review changes, the host name gate check, no redirects (native and JS), the emulator session with Jason, the one-tap kit fix | Fable 5.2 main; agents: Opus (builders, one at a time) | main + one agent at a time; none during emulator work | 2026-12-01 14:05 | 2026-12-01 17:10 | L | n/a | 3 (reset about 16:50; 74 before it) | 9 | 22 | normal (22% vs 25% cap, Jason raised it from 20% today; 5-hour passed 70% once: no new agents until the reset) | Dev build of `ha-0.4.0` once, emulator with a window for Jason; gates on `13757e4`, `32c98ee`, `73a2d75`, `216b61a`, all green. His test token never passed through Claude; removed from the emulator and deleted in Home Assistant |
| Jason's cook-test plan: T-048 and T-049, the cook-test app (PP HA Test) and its APK check, the keyboard fix on the 0.3.2 stack, the clean debug file, Disconnect's order, the emulator proofs | Fable 5.2 main; agents: Opus x2 (T-048, T-049), one at a time | main + one agent at a time; none during emulator work | 2026-12-01 17:10 | 2026-12-01 18:20 | L | 3 | 26 | 22 | 26 | at the cap (26% vs 25% cap, day 1): no new agent; T-050 moved to 2026-12-02 | Gates on `9c801d0` (stack), `2a38d87`, `b3b6cf0`, `724e4dd`, `d08667d`, all green (one first run failed on a new test that read a stale android/ folder; fixed). One release-type build (the cook-test APK). Emulator: Disconnect proof, the APK beside the Play-ID app |
| T-050 and the start-up clean-up, the gate, the final cook-test APK 0.4.0-alpha.2 with its file and emulator checks, the checklist's second pass and the install steps; light theme decisions and sizing | Fable 5.2 main; agents: Opus x1 (T-050), Sonnet x1 (the sizing count, read only) | main + one agent at a time; none during emulator work | 2026-12-02 08:02 | 2026-12-02 09:21 | L | 1 | 18 | 26 | 29 | normal (26% vs 40% budget, day 2; 5-hour under 70%) | Gate on `a2046ff`: one Jest timeout on the first run, all six steps on the rerun. 24 minutes lost to a watcher that never ended (8:41 to 9:05). Agents: Opus 293k tokens in 19 min, Sonnet 116k in 4 min. |
| Jason's answers recorded, docs only: cook day (checklist and TASKS on `ha-0.4.0`), the light theme's answers (sizing file, T-087, ROADMAP), README | Fable 5.2 | main | 2026-12-02 09:26 | 2026-12-02 09:28 | S | 19 | 20 | 29 | 29 | normal (29% vs 40% budget, day 2; 5-hour under 70%) | No agent. `8c9897b` on `ha-0.4.0`. The T-044 to T-049 status lines on the branch were stale and are corrected. |
| PP HA Test 0.4.0-alpha.2 installed on Jason's phone (his yes; adb; the block lifted for the install only), recorded in HANDOFF and the checklist | Fable 5.2 | main | 2026-12-02 09:29 | 2026-12-02 09:30 | S | 20 | 21 | 29 | 29 | normal (29% vs 40% budget, day 2; 5-hour under 70%) | No agent. `b81044e` on `ha-0.4.0`. |
| Jason's phone session of 2026-12-02 recorded, docs only (checklist and TASKS on `ha-0.4.0`, HANDOFF); T-128 and T-129 proposed | Fable 5.2 | main | 2026-12-02 09:49 | 2026-12-02 09:50 | S | 21 | 22 | 29 | 29 | normal (vs 40% budget, day 2; 5-hour under 70%) | No agent. `072b5ec` on `ha-0.4.0`. |
| T-087: Jason's three palettes, the 35 tokens in six sets with contrast, the size; mockups 21 to 31 (A dark, A light warm and cool, the picker, the step alarm) and the review page; T-130's picture inventory and plan | Fable 5.2 main; agents: Sonnet x1 (the picture count, read only) | main + agents | 2026-12-03 07:52 | 2026-12-03 08:45 | M | 1 | 25 | 32 | 36 | wide open (32% vs 60% budget, day 3; 5-hour under 70%) | `3d1d1db`, `18d7d69`, `75951e7`, `1a83fb5` on `main`. Ran beside the alpha.3 work: no shared files. |
| PP HA Test 0.4.0-alpha.3: A dark preview, the alert accent, the oven label, the 5 s redraw, the three T-048 texts, the host-name check; the gate, the emulator pictures, the build, its emulator checks, the install on Jason's phone | Fable 5.2 main; agents: Opus x1 (the code, tests first) | main + one agent; none during emulator work | 2026-12-03 07:58 | 2026-12-03 09:04 | L | 2 | 31 | 33 | 37 | wide open (33% vs 60% budget, day 3; 5-hour under 70%) | `2fce439` to `efe0f9e` and `967dc53` on `ha-0.4.0`. The gate ran twice (once inside `tools/cooktest.sh`). The phone had no alarm before the install: stopped, asked, Jason had ended the cook. |
| The dashboard's top as bullets (Jason's request) | Opus 5.5 | agent, own worktree | 2026-12-03 08:50 | 2026-12-03 08:52 | S | 25 | 31 | 36 | 37 | wide open (36% vs 60% budget, day 3; 5-hour under 70%) | `cd3e237` on `main` (cherry-picked: the worktree started from an older commit). |

## Time and tokens (counted 2026-12-01 18:20 by `scripts/usage_count.py`)

From the first commit to now, Pit Planner only. Rerun: `python3 scripts/usage_count.py --write`. Transcripts: main and subagent files, one count per message id. Active time skips gaps over 15 min. Git hours: commits within 2 h form a block, plus 30 min. Local time. A day is 24 hours. Sessions are main transcript files that hold replies of their own.

| Measure | Value |
|---|---|
| Calendar time | 20 d 8 h 52 min, from the first commit (2026-11-11 09:28) to 2026-12-01 18:20 |
| Git-estimated hours | 3 d 15 h 30 min (87 h 30 min) in 26 blocks on 14 days, 520 commits |
| Main thread active | 3 d 2 h 16 min (74 h 16 min) in 35 sessions |
| Agents active | 0 d 22 h 7 min (22 h 7 min) in 133 agent runs; agents overlap, so this is more than time on the clock |
| Tokens, main and agents | 2.83B: input 26.2K, cache write 47.65M, cache read 2.77B, output 11.95M |

Tokens by model. Input is new text sent, cache write is text stored for reuse, cache read is stored text sent again, output is what the model wrote. The count of 2026-11-18 put all three kinds of input under "in".

| Thread | Model | Input | Cache write | Cache read | Output | Total |
|---|---|---|---|---|---|---|
| Main | Fable 5.2 | 10.9K | 15.55M | 1.60B | 4.85M | 1.62B |
| Main | Opus 5.5 | 4.1K | 7.28M | 408.37M | 1.75M | 417.41M |
| Main | all models | 15.0K | 22.83M | 2.01B | 6.60M | 2.04B |
| Agents | Fable 5.2 | 1.8K | 4.96M | 106.64M | 1.18M | 112.79M |
| Agents | Opus 5.5 | 8.2K | 13.79M | 608.59M | 3.66M | 626.05M |
| Agents | Sonnet 5.5 | 1.3K | 5.89M | 41.72M | 482.3K | 48.09M |
| Agents | Haiku 5.5 | 38 | 192.2K | 602.0K | 23.5K | 817.7K |
| Agents | all models | 11.2K | 24.82M | 757.56M | 5.35M | 787.74M |
| All | all models | 26.2K | 47.65M | 2.77B | 11.95M | 2.83B |

| Week or item | Value |
|---|---|
| 2026-11-09 | 145 commits, git 35 h 6 min, 21 sessions, main 31 h 38 min, agents 2 h 40 min in 23 runs, 725.30M tokens |
| 2026-11-16 | 248 commits, git 32 h 43 min, 10 sessions, main 26 h 36 min, agents 12 h 19 min in 73 runs, 1.17B tokens |
| 2026-11-23 | 45 commits, git 3 h 6 min, 2 sessions, main 2 h 25 min, agents 0 h 46 min in 6 runs, 126.69M tokens |
| 2026-11-30 (so far) | 82 commits, git 16 h 34 min, 2 sessions, main 13 h 36 min, agents 6 h 20 min in 31 runs, 804.22M tokens |
| Oldest transcript | 2026-11-11 09:05 |
| First commit | 2026-11-11 09:28 |
| Retention | cleanupPeriodDays set to 365 |

What is missing. The transcripts start 2026-11-11 09:05, before the first commit (2026-11-11 09:28), so no commit is older than the transcripts. A transcript deleted since would be missing; none is known. The reviewer chat on claude.ai is not counted: it leaves no transcript on this computer. Bee Timer and other projects are not counted: only Pit Planner's transcript folder is read. Time Jason spent away from Claude Code (the phone, Play Console, cooking) is not counted. Tokens are counts, not cost.
