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

## Time and tokens (counted 2026-11-18; carried from the old dashboard, not recounted)

Transcripts: main and subagent files, one count per message id. Active time skips gaps over 15 min. Git hours: commits within 2h form a block, plus 30 min. Local time (EST). Cache writes and cache reads are counted in "in". Sessions are counted as main transcript files that hold replies.

| Measure | Value |
|---|---|
| Git-estimated hours | 55.0 h over 8 days, 294 commits |
| Main thread active | 48.8 h in 27 transcript files |
| Agents active | 14.7 h in 82 agent runs (parallel agents overlap) |
| Main tokens, Fable 5.2 | in 904.6M, out 3.00M |
| Main tokens, Opus 5.5 | in 321.2M, out 1.41M |
| Agent tokens, Opus 5.5 | in 284.6M, out 1.70M |
| Agent tokens, Fable, Sonnet, Haiku | in 90.6M / 34.0M / 0.24M, out 1.04M / 0.32M / 0.01M |

| Week or item | Value |
|---|---|
| 2026-11-09 | 145 commits, git 35.1 h, 21 sessions, main 31.4 h, agents 2.7 h |
| 2026-11-16 (so far) | 149 commits, git 19.9 h, 6 sessions, main 17.3 h, agents 12.0 h |
| Oldest transcript | 2026-11-11 09:05 |
| Retention | cleanupPeriodDays set to 365 |

| Model | Main in | Main out | Agents in | Agents out |
|---|---|---|---|---|
| Fable 5.2 | 904.64M | 3.00M | 90.63M | 1.04M |
| Opus 5.5 | 321.20M | 1.41M | 284.56M | 1.70M |
| Sonnet 5.5 | 0.00M | 0.00M | 34.00M | 0.32M |
| Haiku 5.5 | 0.00M | 0.00M | 0.24M | 0.01M |
