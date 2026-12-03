# A second step alert that does not wake the screen (2026-12-03)

Investigation only. Nothing is fixed; no code changes without Jason's word. Asked for before 0.3.1-beta.3
goes for review (about 2026-12-08). Evidence files: `tools/device/out/alarm2-2026-12-03/` (git-ignored). The
two agents' notes are beside this file: `2026-12-03-second-alert-no-wake/code-read.md` (the app's code at
`73f82eb`) and `android-source-notes.md` (Android's source, with links).

## Verdict

- **Real, and not an emulator quirk. It is Android 16.0's doing, not the app's.** When an app's second
  notification arrives while its first is still in the shade, Android 16.0 bundles the two into an automatic
  group and marks the newcomer silent before the lock screen's code sees it. That code then drops the alert's
  full-screen launch, which is the only thing that wakes the screen. Its own log says so:
  `FSI suppressed: suppressive setSilent notification`.
- **What is lost is the screen lighting up, nothing else.** The alert is posted, and the ring service starts
  and plays the tone and the buzz for its minute, every time.
- **When:** an earlier alert is unanswered, still in the shade, and past its ringing minute. Not when the
  first alert was answered with Done or swiped away. Not while the first is still ringing (a ringing alert is
  the ring service's own notification, which Android does not bundle).
- **0.3.1-beta.3 is affected the same way.** Shown on the release build itself (301303) on the Android 16.0
  emulator. The ring code is the same in beta.2 and on `ha-0.4.0`. It is not new in beta.3.
- **Only with full-screen alerts allowed.** A Play install has them off until the user allows them in Gear,
  Alerts ("Ready (full-screen alerts off)"; alerts ring without it, Jason, 2026-11-20). With them off no alert
  wakes the screen this way, on any Android version, by design.
- **Android 15 is not affected** (control run, same code: both alerts wake). **Android 16 from its September
  2025 update (16 QPR1) should not be**, by a reading of Android's source; not tested, no such image is
  installed here.
- **Not known: Jason's phone.** It runs Android 16; which level of it, and what its maker changed, only the
  phone can say. The phone test is below.
- **Jason's call (2026-12-03): beta.3 is not held for this.** If his phone shows the problem, the fix (a group
  key per alert, or the best of the options below) goes into 0.3.2 as a proposed task, tested on Android 15,
  on 16.0 and on his phone first.
- **Jason, later the same day: the repeat's fix is a 0.3.2 task now (T-134, proposed), not waiting for his
  phone.** Likely fix: post each repeat as a new alert (cancel, then notify, a new id or the same id after the
  cancel) so the full-screen intent fires again; check whether that also covers the 16.0 bundling. Tested on
  Android 15, 16.0 and his phone before it merges. beta.3 is still not held: the repeat rings.
- **The 10-minute repeat of an unanswered alert rings but does not wake the screen, on Android 15 and on
  16.0 alike** (run the same day, below). That one is not the bundling: Android decides a full-screen launch
  once, when an alert first appears, and a repeat updates the alert that is already there.

## What was run

Screen off for every alert. "PIN" is a locked screen with a PIN. The first alert woke the screen in every
valid run. Dev builds: `pitplanner://dev/alarm?cook=3` (two steps 3 minutes apart) and two test alerts 40
seconds apart, the emulator's clock set to 11:15 PM so step alerts are full-screen (put back after).

| # | Android (image build) | App | First alert, then | Gap | Second alert rang | Second alert woke the screen | Android's decision for the second |
|---|---|---|---|---|---|---|---|
| 1 | 16.0 (BE2A.250530) | dev build of `ha-0.4.0`, no lock | left alone | 3 min | yes | **no** | FSI suppressed: suppressive setSilent notification |
| 2 | 16.0 | same, PIN | left alone | 3 min | yes | **no** | the same |
| 3 | 16.0 | same, PIN | Done | 3 min | yes | yes | FSI allowed: device is not interactive |
| 4 | 16.0 | same, PIN | swiped away | 3 min | yes | yes | FSI allowed |
| 5 | 16.0 | same, PIN | left alone, still ringing | 40 s | yes | yes | FSI allowed |
| 6 | 16.0 | same, PIN | Done | 40 s | yes | yes | FSI allowed |
| 7 | 16.0 | same, PIN | swiped away | 40 s | yes | yes | FSI allowed |
| 8 | 15 (AE3A.240806) | dev build of `main` (the launch build's code), no lock | left alone | 3 min | yes | yes | FSI allowed (Android 15 groups them too, as `ranker_group`, without silencing) |
| 9 | 16.0 | **release 0.3.1-beta.3 (301303)**, PIN | left alone, past its minute | 91 s | yes | **no** | FSI suppressed: suppressive setSilent notification |

Row 9 used the app's own Alarm tests screen ("Send a test alert in 10 sec", twice), since a release build has
no dev links. Done and the swipe in rows 3, 4, 6 and 7 were the alert's own broadcasts sent by adb as root,
not taps. The dev build of `ha-0.4.0` has the same ring code as beta.3: the module differs by the alert's
accent color and by two additions that do not touch alerts, the 24-hour clock helper and the no-redirects
rule (`git diff 73f82eb ha-0.4.0 -- modules/pit-alarms`). Between beta.2 and beta.3 the module's code did not
change at all.

The lines, from row 1 (the same pattern in rows 2 and 9):

```
23:19:00.246 VisualInterruptionDecisionProvider: FSI allowed: device is not interactive (key=...|-1274329098|...)
23:19:00.261 PowerManagerService: Waking up from Asleep (uid=10183, reason=WAKE_REASON_APPLICATION, details=com.android.systemui:full_screen_intent)
23:20:00.203 PitAlarms: ring cap reached for 1 alert(s)
23:22:00.049 ActivityManager: Background started FGS: Allowed [callingPackage: ...pitplanner.debug ... act=...RING ...RingService]
23:22:00.283 VisualInterruptionDecisionProvider: FSI suppressed: suppressive setSilent notification (key=...|-1448218195|...)
23:23:00.138 PitAlarms: ring cap reached for 1 alert(s)
```

At 23:22 the shade held three records of the app: the two alerts and Android's own summary, all under the
group `Aggregate_AlertingSection`; both alerts still carried their full-screen intent. No wake line follows.

Two more runs were spoiled by the test script and are kept apart (`spoiled/`): the two test alerts of the run
before were still in the shade, and then even the first alert of the new pair did not wake the screen. Same
cause, one more way to meet it: any new alert, while two older ones sit bundled.

## The 10-minute repeat (run after the first report, the same day)

One alert, left alone for 12 minutes, screen off and locked with a PIN. The dev build of `main` (the launch
build's code) on both emulators; the seeded cook for tomorrow, the emulator's clock set to 6:18 AM, so the
alert is "Smoker: Fire the smoker to 225F." at 6:20 and the next step is not before 6:40.

| Android (image build) | First alert, 6:20:00 | Repeat, 6:30:00 ("Still waiting: Smoker") | Android's decision for the repeat |
|---|---|---|---|
| 16.0 (BE2A.250530) | rang, woke the screen | **rang, did not wake the screen** (asleep at 8 s and 25 s) | none logged |
| 15 (AE3A.240806) | rang, woke the screen | **rang, did not wake the screen** (asleep at 8 s and 25 s) | none logged |

The lines, Android 16.0 (Android 15 has the same five, within 0.1 s):

```
06:20:00.020 ActivityManager: Background started FGS: Allowed [... act=...RING ...RingService]
06:20:00.226 VisualInterruptionDecisionProvider: FSI allowed: device is not interactive (key=...|-1274329098|...)
06:20:00.227 PowerManagerService: Waking up from Asleep (... details=com.android.systemui:full_screen_intent)
06:21:00.137 PitAlarms: ring cap reached for 1 alert(s)
06:30:00.032 ActivityManager: Background started FGS: Allowed [... act=...RING ...RingService]
06:31:00.058 PitAlarms: ring cap reached for 1 alert(s)
```

At 6:30 there is no "FSI allowed" and no "FSI suppressed" line and no wake line: Android did not look at the
full-screen intent again. The alert in the shade changed to "Still waiting: Smoker" and still carried its
full-screen intent; the ring service ran its minute. The app marks every repeat critical so that it is
full-screen at any hour (`Receivers.kt`); as long as the first alert is still in the shade, that has no
effect. A repeat of an alert the user swiped away is posted as a new alert and would be looked at afresh (not
run). This is in beta.3 and in every version that has repeats; it does not depend on the Android version
tested.

## What the app does (code read at `73f82eb`)

- Each step's alert is its own notification (its id is the alarm id's hash), all on one silent channel. The app
  sets no group and posts no summary. Any bundling is Android's.
- The second alert takes exactly the path the first took: the receiver posts it, then starts the ring service,
  which holds the same alert as its foreground notification. Nothing in the app checks whether something is
  already ringing, except to keep one tone for two alerts. Nothing holds back, delays or merges a second alert
  or its full-screen intent. "Alert only once" is set on the ring service's copy alone, never on the first post.
- The full-screen intent is set between 10 PM and 7 AM, or for a critical alert (repeats and test alerts), and
  only when Android allows it. Each alert has its own.
- The app's screens do not ask to show over the lock screen or to turn the screen on. So the wake comes from
  Android's handling of the full-screen intent alone, which is the part Android 16.0 drops.
- No repeat interferes in a 3 minute gap: the first repeat of an unanswered step comes after 10 minutes.

## What Android does (source reading, not run)

- Android 16.0 (`android-16.0.0_r1`, `_r2`): the notification service's `addAutogroupKeyLocked` sets the hidden
  `FLAG_SILENT` on every notification it puts into an automatic group, at 2 notifications of one app.
  SystemUI's full-screen check returns `NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION` for such a notification. That
  is the log line above, word for word.
- From `android-16.0.0_r3` (16 QPR1, September 2025) the flag is set only on notifications that had an app-set
  group. Android 14 and 15 do not set it. Links and the quoted code: `android-source-notes.md`.
- Google's issue 424448500 (Android 16, "subsequent notifications are not playing any sounds") looks like the
  same change seen from another side. Pit Planner plays its own sound, so its ring is not touched.

## Not tested, worth knowing

- Android 16 from QPR1 on (needs another emulator image, about 4 GB).
- What a locked phone shows when the launch does happen: on the PIN emulator the screen woke to the lock
  screen with the alert on it, the app behind the lock.

## Options, if Jason wants a change (from the source reading, none tried, none decided)

- Give each alert its own group key, so Android has nothing to bundle. Small, in `Notifications.kt`. It
  does nothing for the repeats.
- For the repeats: take the old alert down and post the repeat as a new one (cancel, then notify), so Android
  looks at its full-screen intent again. Also small; to be tried with the group key, since a re-posted alert
  beside another is bundled again on 16.0.
- Or take an older unanswered alert out of the shade when a new one rings, and show one alert for both.
- Or let the app's alarm screen show over the lock screen and turn the screen on itself, as clock apps do.
  That is new UI (review page, P14).

## The phone test that would confirm it (Jason's phone; `tools/device/PHONE-BLOCKED` stays on)

All by hand, no adb. About 6 minutes, any time of day: a test alert is full-screen at any hour. Use the Play
app (0.3.1-beta.2, the same ring code) or PP HA Test; a test alert does not touch a cook.

1. Gear, Alerts: if a row "Full-screen alerts" shows, allow it.
2. Gear, tap the version line at the bottom five times: Alarm tests. It should read "Full screen on".
3. Swipe away any Pit Planner alert in the shade.
4. Tap "Send a test alert in 10 sec" and lock the phone at once (power key). At 10 seconds it should ring and
   the screen should light up with the alert. Do not touch the alert.
5. Wait 90 seconds: the ring stops after a minute and the screen goes dark.
6. Unlock. Tap "Send a test alert in 10 sec" again and lock at once. Watch at 10 seconds.
   - It rings and the screen stays dark: the phone does what the emulator does.
   - It rings and the screen lights up: the phone is not affected.
7. Control: unlock, swipe both alerts away, do step 4 once more. The screen should light up.
8. Tell Claude the result of step 6, and the phone's Android build (Settings, About phone, build number).
