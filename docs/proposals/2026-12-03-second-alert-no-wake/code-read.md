# Second step alert while the first is ringing or still posted: what the app code does

Read only, 2026-12-03. Paths are relative to the repo root. Module sources are in
`modules/pit-alarms/android/src/main/java/io/github/mecheng70/pitplanner/alarms/` (shortened to `alarms/` below).

## 10. Launch build check (first)

`git diff --stat 73f82eb HEAD -- modules src app engine plugins app.config.ts` printed nothing (exit 0). Everything
read under those paths is the same as in v0.3.1-beta.3. `android/` is generated and git-ignored, so the diff does
not cover it. I read only its manifest and MainActivity (question 4). Those come from Expo's template, app.config.ts
and plugins/, and those inputs have not changed.

## Findings

- **The reported case (alert 1's minute over, then alert 2): the app posts alert 2 exactly as it posted alert 1.**
  It runs the same receiver path, builds a notification under its own id with a full-screen intent, posts it
  without FLAG_ONLY_ALERT_ONCE, then starts a new RingService that calls startForeground on the same id. Nothing
  re-posts alert 1 and nothing touches it. The code has no debounce, no check that something already rang, and no
  limit that could hold back alert 2 or its full-screen intent.
- **The app never wakes the screen itself.** MainActivity has no showWhenLocked or turnScreenOn, and no Kotlin or
  config file in the repo sets them. The only thing that wakes the screen is the full-screen intent on the
  notification, so whether the screen comes on is up to SystemUI's full-screen-intent decision. Every alarm-clock
  app's alarm activity sets both flags. This is the one thing the app could change.
- **A second step while the first still rings (not your case) has an Android-side race.** When the foreground id
  changes, Android cancels the old foreground notification (alert 1) asynchronously. The app re-posts alert 1 right
  away (RingService.kt:98-99). Depending on which reaches NotificationManagerService first, one of two things
  happens:
  - alert 1 disappears from the shade, or
  - alert 1 comes back as a new post. FLAG_ONLY_ALERT_ONCE only suppresses updates, so this re-post alerts, and it
    still carries a full-screen intent. Alert 1 can then heads-up or go full-screen after alert 2.
  The Robolectric tests cannot see this race, because Robolectric does not cancel the previous foreground
  notification.

## 1. Notification ids, channel, groups

- Each alert has its own id: `fun idOf(alarmId: String): Int = alarmId.hashCode()` (Notifications.kt:47). It is used
  for the post (Notifications.kt:50-51), for startForeground (RingService.kt:91) and for cancel
  (Notifications.kt:109).
- The alarm id is the step keys joined with `|`, one alarm per minute (engine/alarms.ts:122-124). For example,
  `fire::` and `wrap:b:p1` are different ids and different notification ids. Repeats (nags) of a step reuse its
  alarm id, so a nag replaces that step's alert in place (Receivers.kt:60, 65).
- Both alerts use the same channel, `steps_v2`, which is IMPORTANCE_HIGH, silent, no vibration, VISIBILITY_PUBLIC
  and setBypassDnd(true) (Notifications.kt:22, 36-42).
- There is no setGroup, no setGroupAlertBehavior, no summary and no sort key in Notifications.build
  (Notifications.kt:82-106). The only grouping possible is Android's own auto-grouping (see question 9).

## 2. Order of calls; alert 2 while alert 1 still rings

The order for any ring, from AlarmReceiver.onReceive with FIRE (Receivers.kt:38-41) into Firing.fire
(Receivers.kt:10-18):

1. `RingLog.moment(...)` reads isInteractive and isDeviceIdleMode before posting (Receivers.kt:12, RingLog.kt:116-124).
2. `Notifications.build(...)` builds the alert with `.setOnlyAlertOnce(false)` and a full-screen intent if the
   condition holds (Receivers.kt:25; Notifications.kt:96, 104).
3. `Notifications.post` calls `NotificationManagerCompat.notify(idOf(id), alert)` (Receivers.kt:26). This is the
   first post, and it has **no** FLAG_ONLY_ALERT_ONCE.
4. `RingService.ring` calls `ContextCompat.startForegroundService` with the Notification as an extra
   (Receivers.kt:27; RingService.kt:161-165).
5. `PitAlarmsModule.emit(EVENT_FIRED)` runs (Receivers.kt:15), then `startNag` (Receivers.kt:16), then
   `RingLog.record(..., tone "none")` (Receivers.kt:17).
6. Later, on the main thread, RingService.onStartCommand calls ring(id, n, at) (RingService.kt:51-55). That sets
   `n.flags = n.flags or Notification.FLAG_ONLY_ALERT_ONCE` on the service's own copy, which was unparceled from
   the start intent (RingService.kt:74). It then calls toFront, which runs `ServiceCompat.startForeground(this,
   idOf(id), n, FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED)` (RingService.kt:91). That is an update to the notification
   already posted in step 3 with the same id, so it does not alert again.

Alert 2 while alert 1 rings: steps 1 to 5 are the same for alert 2, and alert 2 gets its own id. Then the running
service's onStartCommand handles it:

- `ringing` is a LinkedHashMap, and alert 2 is added last (RingService.kt:75-76).
- `toFront(id2)`: startForeground(idOf(id2), ...) makes **alert 2 the foreground notification**, and `front = id2`
  (RingService.kt:91, 97).
- Alert 1 is re-posted: `for ((other, on) in ringing) if (other != id) post(other, on)` (RingService.kt:99). The
  comment says "Android takes down the previous foreground alert when the id changes; put the others back"
  (RingService.kt:98). The re-posted copy is the service's own copy of alert 1. It carries **FLAG_ONLY_ALERT_ONCE
  and still has its fullScreenIntent**, since nothing removes it. It does not carry FLAG_FOREGROUND_SERVICE. For
  the race with Android's cancel of the old foreground id, see Findings.
- The tone does **not** restart. `AlarmSound.start()` returns at once when it is already running: `if (started)
  return tone` (AlarmSound.kt:44-46). The buzz is not restarted either. The ring log gets the tone that is already
  playing for alert 2 (RingService.kt:81-82).
- The minute **restarts**: `handler.removeCallbacks(cap); handler.postDelayed(cap, RING_MS)` (RingService.kt:83-84),
  with RING_MS = 60_000 (RingService.kt:148). When the minute is over, `quiet()` calls `shutDown(removeAlert =
  false)`, which detaches the front alert (alert 2). Alert 1 stays as it was posted (RingService.kt:120-133).

## 3. Alert 2 after alert 1's minute is over

- At the end of the minute, `shutDown(false)` runs `ServiceCompat.stopForeground(this, STOP_FOREGROUND_DETACH)`,
  then `ringing.clear()`, `front = null` and `stopSelf()` (RingService.kt:125-133). onDestroy stops the sound and
  clears `instance` (RingService.kt:62-67). Alert 1 stays in the shade as an ordinary notification.
- Alert 2 starts a **new** service instance (onCreate makes a new AlarmSound, RingService.kt:43-47). `ringing`
  holds only id2, so the re-post loop does nothing. The path is the same as alert 1's in every way: post, start
  the foreground service, startForeground on the same id with ONLY_ALERT_ONCE, start the tone, start the minute.
- Nothing in that path reads or changes alert 1.

## 4. The full-screen intent

- The condition: `if ((critical || overnight()) && canFullScreen(ctx)) b.setFullScreenIntent(open, true)`
  (Notifications.kt:104).
  - `overnight()` is `h >= 22 || h < 7`, using Calendar.getInstance(), so the device's time zone, at build time
    (Notifications.kt:114-117).
  - `canFullScreen` is `SDK_INT < 34 || canUseFullScreenIntent()` (Notifications.kt:111-112).
  - Repeats (nags) always pass `critical = true` (Receivers.kt:60, 65).
  - Engine steps marked critical: fire, serve and some others (engine/plan.ts:591, 601, 620, 665, 685, 696).
    `critical` is `g.some(s => s.event.critical)` (engine/alarms.ts:127).
- The PendingIntent: `PendingIntent.getActivity(ctx, alarmId.hashCode(), launchIntent(ctx).putExtra("pitAlarmId",
  alarmId).addFlags(FLAG_ACTIVITY_NEW_TASK or FLAG_ACTIVITY_SINGLE_TOP), FLAG_UPDATE_CURRENT or FLAG_IMMUTABLE)`
  (Notifications.kt:61-65). The same PendingIntent is also the content intent (Notifications.kt:91).
- **Alert 1 and alert 2 get distinct PendingIntents.** Their intents are filterEquals-equal: same action, category
  and component; extras and flags do not count. So the request code is the only thing that tells them apart, and
  the request codes differ (`id1.hashCode()` vs `id2.hashCode()`). FLAG_UPDATE_CURRENT merges only with the same
  request code, which in practice means a repeat of the same step. They would collide only if the two ids had the
  same hash code. The status-bar clock PendingIntent uses request code 0 with the same launch intent
  (AlarmScheduler.kt:170-173), so it collides only with an id whose hashCode() is 0.
- The activity: `getLaunchIntentForPackage(packageName)` (Notifications.kt:27-28), which opens MainActivity. The
  generated manifest has `android:launchMode="singleTask"` and nothing else that affects the lock screen
  (android/app/src/main/AndroidManifest.xml:20).
- showWhenLocked and turnScreenOn: **not set anywhere.** I grepped app.config.ts, plugins/, modules/pit-alarms,
  src/, app/ and android/app/src/main for showWhenLocked, turnScreenOn, setShowWhenLocked, setTurnScreenOn,
  FLAG_TURN_SCREEN_ON and FLAG_SHOW_WHEN_LOCKED: no hits in code or manifests. MainActivity.kt
  (android/app/src/main/java/io/github/mecheng70/pitplanner/debug/MainActivity.kt) sets no window flags.
- The JS side never reads the `pitAlarmId` extra: there is no hit for it in src/ or app/.

## 5. Does anything swallow, delay or throttle a second ring?

No, for the notification and its full-screen intent:

- FLAG_ONLY_ALERT_ONCE is set **only on the service's copies**: the startForeground copy and the copies of other
  ringing alerts that get re-posted (RingService.kt:74, 99). The first post from the receiver is built with
  `setOnlyAlertOnce(false)` (Notifications.kt:96) and is posted before the service exists (Receivers.kt:26-27).
  The service's copy is a separate object, unparceled from the start intent, so setting the flag on it does not
  change the receiver's object.
- "Already ringing" only affects the tone: `AlarmSound.start` skips the restart (AlarmSound.kt:45). It never
  blocks a post.
- Quiet holds back **repeats only**: the NAG branch checks `Quiet.active` (Receivers.kt:46-52). The FIRE branch has
  no Quiet check. For first rings, the engine holds the steps that fall inside the window and gives them one
  summary alarm at the window's end (engine/alarms.ts:101-115).
- The engine's only dedup is grouping steps that fall in the same minute into one alarm (engine/alarms.ts:117-129).
- A FIRE whose alarm is no longer in the store returns silently, with no log (Receivers.kt:39). That does not apply
  here, since alert 2 was posted.
- If startForeground throws, the alert stays posted but does not ring. The logcat shows `ring service refused`
  (RingService.kt:92-96), and the ring log keeps tone `none`.
- The JS side does not touch notifications when a step fires.
  - `onFired` only writes an event-log line (src/lib/eventLogWiring.ts:12).
  - `onAction` and onResume run `drainAlerts(false)` (src/lib/alarmWiring.ts:20). That applies queued Done and
    +15 taps and resyncs nothing unless the cook changed (src/lib/store.tsx:311-348).
  - A cold start runs `drainAlerts(true)`, which leads to syncAlarms: acknowledge for done keys only, setQuiet,
    then replaceAll (src/lib/cook.ts:215-240). replaceAll changes the scheduled alarms and nags, never the posted
    notifications (AlarmScheduler.kt:26-36).

## 6. Nags

- First repeat: `nextAt = Quiet.defer(now + NAG_EVERY_MS, quietUntil)`, with NAG_EVERY_MS = 10 min
  (AlarmScheduler.kt:16, 103-108). After that, every 10 min for NAG_REPEATS = 6, then one last "Cook needs you"
  (Receivers.kt:54-66). Test alarms do not repeat (Receivers.kt:16).
- Repeats are critical (`critical = true`), so they are full-screen at any hour when allowed (Receivers.kt:60, 65).
- **Confirmed:** in a 3-minute gap no nag fires. Alert 1's first repeat comes at T+10 min and alert 2's at
  T+13 min.

## 7. State before alert 2 after Done or a swipe on alert 1

- **Done** (ActionReceiver, Receivers.kt:83-106):
  1. `RingService.stop(id)` (Receivers.kt:86). If alert 1 is still ringing and alone, `shutDown(removeAlert =
     true)` runs STOP_FOREGROUND_REMOVE and stopSelf, then cancels the id (RingService.kt:104-112). If the minute is
     over, `instance` is null and nothing happens (RingService.kt:168).
  2. `AlarmScheduler.acknowledge(keys)` drops the nag, cancels its alarm and cancels the notification
     (AlarmScheduler.kt:75-87).
  3. `Notifications.cancel(id)` (Receivers.kt:92).
  4. `queueAction("done")` and `emit(EVENT_ACTION)` (Receivers.kt:95-96), which makes the JS side apply the tap
     and resync.
  - Left over: no service, no alert 1 and no nag for it. Alert 2's FIRE alarm stays set. The resync's replaceAll
    cancels it and sets it again with the same PendingIntent.
- **Swipe** (DISMISS, the delete intent, Notifications.kt:76-80, 92): `RingService.stop(id)` and then return
  (Receivers.kt:86-87). The notification is gone. The service is stopped if alert 1 was the only one ringing, and
  nothing happens if the minute was already over. **The nag stays** and rings at T+10 min. Nothing is queued for
  the app.

## 8. Evidence an adb tester can read

- **Logcat**, tag `PitAlarms`. These are all of the module's Log calls:
  - `W ring service refused` + stack (RingService.kt:94)
  - `I ring cap reached for N alert(s)` (RingService.kt:121)
  - `W ring service did not start` + stack (RingService.kt:164)
  - `W buzz did not start` (AlarmSound.kt:50)
  - `W system tone did not start` / `W bundled tone did not start` (AlarmSound.kt:86)
  - `W ring tone not logged` (RingLog.kt:111)
  - `W ring not logged` (RingLog.kt:146)

  A normal ring logs **nothing** except `ring cap reached for 1 alert(s)` (or 2) one minute after the last ring.
  Nothing is logged for the post or the full-screen intent. Command: `adb logcat -s PitAlarms`.
- **Ring log.** It is device-protected storage (`createDeviceProtectedStorageContext()`, RingLog.kt:89-90), in
  prefs file `pit_alarm_rings`, key `rings`. The value is one JSON array, XML-escaped inside the prefs file. Each
  entry has these fields (RingLog.kt:41-47):
  - `alarmId`, `keys`
  - `plannedAt`: when the ring was due
  - `actualAt`: wall clock when the receiver ran
  - `elapsedRealtime`
  - `repeat`: 0 for a first ring, 1 to 6 for a repeat, 7 for the last one
  - `last`
  - `source`: `alarm`, `restore` or `snooze`
  - `test`
  - `idle` and `interactive`: read **before** the post
  - `posted`: true when notify() did not throw
  - `tone`: `none` from the receiver, later overwritten by the service with `system`, `bundled` or `none`

  `interactive: false` on alert 2 confirms the screen was off when it fired. If `tone` is still `none`, the service
  never ran for that ring.
- **Alarm store.** Also device-protected (AlarmStore.kt:84-94), in prefs file `pit_alarms`, with keys `alarms`,
  `nags`, `quietUntil` and `actions`. The `pit_alarms_meta` file holds the `migrated` flag.
- **Commands** (debuggable build only; the dev variant is `io.github.mecheng70.pitplanner.debug`, app.config.ts:71).
  Use absolute paths: run-as starts in /data/user/0, the credential storage, but these files are in user_de.
  ```
  P=io.github.mecheng70.pitplanner.debug
  adb shell run-as $P cat /data/user_de/0/$P/shared_prefs/pit_alarm_rings.xml
  adb shell run-as $P cat /data/user_de/0/$P/shared_prefs/pit_alarms.xml
  ```
  Writes use commit(), so the files are current (RingLog.kt:179-181, AlarmStore.kt:155-157). A release-signed
  build, such as the production id `io.github.mecheng70.pitplanner`, is not debuggable. There, use the app's
  getRings and getScheduled through the debug screen instead.
- **Android-side cross-checks** (standard Android output, not app code):
  - `adb shell dumpsys notification --noredact`: each record's flags, fullscreenIntent, interruptive, groupKey and
    overrideGroupKey. Look for `ranker_group`.
  - `adb shell dumpsys activity services $P/io.github.mecheng70.pitplanner.alarms.RingService`: whether the
    service is running and in the foreground.
  - `adb logcat | grep -E "Waking up from|full_screen_intent|START u0"`: PowerManagerService logs every wake with
    its reason. A full-screen-intent wake normally says `com.android.systemui:full_screen_intent`. ActivityTaskManager
    logs `START u0 ... MainActivity` when the full-screen intent launches the activity.

## 9. Can the app itself cause "alert 2 posted, screen not woken"?

From the code alone: **no app-side cause in the reported scenario.** With alert 1's minute over, alert 2 is
posted the same way as alert 1:

- its own id
- the same channel
- PRIORITY_MAX and CATEGORY_ALARM
- `setFullScreenIntent(open, true)` with its own PendingIntent
- no ONLY_ALERT_ONCE on the first post
- a fresh foreground service whose startForeground is a non-alerting update of the same id

What Android sees differently the second time (none of it decided by app code):

1. **Alert 1 is still posted.** It is an ordinary notification on the same channel, with its own full-screen
   intent, unanswered, after STOP_FOREGROUND_DETACH. The app now has two visible alarm-category notifications.
2. **No group key**, so only Android's auto-grouping could group them. Its threshold in AOSP has been several
   ungrouped notifications (4 historically), so two should not trigger it. Check `overrideGroupKey` in dumpsys.
   Auto-group children keep GROUP_ALERT_ALL, so grouping should not suppress the full-screen intent anyway.
3. **MainActivity already exists in a task.** Alert 1's full-screen intent started it 3 minutes earlier, and the
   screen was turned off while it was in front. Alert 2's full-screen intent targets the same singleTask activity,
   so Android brings it forward and delivers onNewIntent instead of creating it.
4. **The activity has no turnScreenOn or showWhenLocked**, so only SystemUI's full-screen-intent handling can wake
   the screen. SystemUI decides from interactive, dozing, dreaming and keyguard state, and from DND and HUN
   snooze. Its wake call has historically been conditional on its doze or going-to-sleep state. A screen turned
   off by hand on an emulator with no doze support could plausibly land in a state where SystemUI launches the
   activity without waking. That is a hypothesis for the emulator test, not something the code shows.
5. The ringing case (not this run) is the only place the app treats a second alert differently, through the
   alert 1 re-post race in Findings.

Tests that cover two rings, and what they assert:

- `RingServiceTest.aSecondRingRestartsTheMinuteAndShowsTheNewestAlert` (RingServiceTest.kt:257-278) asserts:
  - both ids are ringing and the foreground id is `wrap`
  - one tone was started, not two
  - the minute restarts
  - both alerts are posted after the cap
- `doneForOneOfTwoRingingStepsKeepsTheOtherRinging` (RingServiceTest.kt:281-293) and
  `aLaterRingLogsTheToneAlreadyPlaying` (RingServiceTest.kt:383-393) also cover two rings.
- No test asserts that a second alert has a fullScreenIntent, the flags of the re-posted copy, or anything about
  the screen.
- FullScreenTest covers a single critical ring only: `withFullScreenOnACriticalStepTakesOverTheScreen`
  (FullScreenTest.kt:83-85), and full-screen switched off (FullScreenTest.kt:65-80).
- ReceiversTest has no two-step test. Its repeat test asserts the 10-min cadence and the "Still waiting" text
  (ReceiversTest.kt:58-77).
