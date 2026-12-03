# Second full-screen intent does not fire on Android 16: research

Written 2026-12-03, 9:38 AM EST. Read-only research from AOSP source (android.googlesource.com, fetched as raw
text), developer.android.com and source.android.com. Nothing was run on a device. Every claim is tagged
[source], [doc] or [inference]. Sources I could not open are listed at the end.

Link bases used below:

- FB16 = https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/
- FB16r1 = https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-16.0.0_r1/
- FB16r3 = https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-16.0.0_r3/
- FB15 = https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android15-release/
- FB14 = https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android14-release/
- REL16 = https://android.googlesource.com/platform/build/release/+/refs/heads/android16-release/

## The 10-line answer

1. Most likely cause: Android 16.0's forced grouping, but not through the group-alert check. In the 16.0 code
   (tags android-16.0.0_r1 and _r2, build IDs BP2A.*, and still in android16-security-release) the notification
   service sets the hidden `FLAG_SILENT` on every notification it force-groups, and for the notification that
   triggers the grouping (the 2nd ungrouped one of a package in a section) it does this before SystemUI is told
   about it. SystemUI's full-screen check then returns `NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION`.
2. The same flag also suppresses the pulse and the heads-up ("notification isSilent"), so nothing at all wakes
   the screen. `NO_FSI_SUPPRESSIVE_GROUP_ALERT_BEHAVIOR` is not the reason: `suppressAlertingDueToGrouping()`
   looks at the app's own group key, which an auto-grouped child does not have.
3. How sure: high (about 85 to 90%) IF the emulator image is a 16.0 build (anything before BP3A). It is read
   straight from source and fits every observed fact (first fires, second with the first still posted does not,
   "Aggregate_AlertingSection" present). It is not confirmed on a device and I do not know the image's build ID.
4. Builds: fixed in source from android-16.0.0_r3 (Android 16 QPR1, BP3A, September 2025) and in _r4 (QPR2,
   BP4A, API 36.1): the flag is now set only on children that had an app-set group. Android 14 and 15: forced
   grouping is off, auto-grouped children get no `FLAG_SILENT`, and old-style auto-grouping (also at 2
   notifications) does not block a full-screen intent.
5. To confirm on the emulator: `adb shell getprop ro.build.id`; then repeat the test and dump
   `NotifInterruptLog`. Expect `FSI suppressed: suppressive setSilent notification (key=...)` for the second
   notification, no `sysui_fullscreen_notification` event, no `Waking up ... details=com.android.systemui:full_screen_intent`.
   In `dumpsys notification`, `flags=` should show `SILENT` where `originalFlags=` does not (at least on the
   first one; this is my inference from the code).
6. Counter-tests: cancel the first notification before the second is posted (the second should fire), or run
   the same test on an API 36.1 image (should fire).
7. The full-screen launch is decided once, when SystemUI first adds the entry. An update of the same id never
   launches it (only exception: a DND-only suppression lifted within 2 s). So the `startForeground` update with
   `FLAG_ONLY_ALERT_ONCE` cannot cancel or pre-empt the launch, and the FGS notification deferral does not apply
   to a notification that is already posted. I found no per-package rate limit or "once per" rule.
8. What an app can do (options, nothing decided): give each alarm notification its own group key, or one shared
   group with an app-posted summary, keeping the default `GROUP_ALERT_ALL` (never `GROUP_ALERT_SUMMARY` on the
   child: that one really does block the launch); or cancel the earlier alarm notification before posting the
   next. `setGroupAlertBehavior` alone does not help. Reusing one id does not help (updates never launch).
9. On a locked phone the wake comes from SystemUI calling `PowerManager.wakeUp`, not from the activity. An
   activity without showWhenLocked stays behind the keyguard: the user sees the lock screen with the notification.
   Without a full-screen launch a high-importance notification only pulses the ambient display, and only if the
   device has one and "wake screen for notifications" is on.
10. Known issue: Google issue 424448500 ("subsequent notifications are not playing any sounds" on Android 16,
    fix promised for the next quarterly release). I found no public report that names full-screen intents; the
    link between that bug and the lost full-screen launch is my reading of the source.

---

## 1. How SystemUI decides to launch a full-screen intent

### Which class, per release

- Android 14: `NotificationInterruptStateProviderImpl.getFullScreenIntentDecision`.
  [source] FB14 packages/SystemUI/src/com/android/systemui/statusbar/notification/interruption/NotificationInterruptStateProviderImpl.java#246
- Android 15 and 16: `VisualInterruptionDecisionProviderImpl.makeUnloggedFullScreenIntentDecision`, which calls
  `FullScreenIntentDecisionProvider.makeFullScreenIntentDecision`. The choice is made in
  `NotificationsModule.provideVisualInterruptionDecisionProvider` on `VisualInterruptionRefactor.isEnabled()`.
  [source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/notification/dagger/NotificationsModule.java#273
- The flag `com.android.systemui.visual_interruptions_refactor` is ENABLED in the release configs ap3a
  (Android 15), ap4a (15 QPR1), bp1a (15 QPR2) and bp2a (16).
  [source] REL16 aconfig/ap3a/com.android.systemui/visual_interruptions_refactor_flag_values.textproto (same file name under ap4a, bp1a, bp2a)

### Android 16 (android16-release), the code

[source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/notification/interruption/FullScreenIntentDecisionProvider.kt#119

```kotlin
fun makeFullScreenIntentDecision(entry: NotificationEntry, couldHeadsUp: Boolean): Decision {
    val reasonWithoutDnd = makeDecisionWithoutDnd(entry, couldHeadsUp)
    val suppressedWithoutDnd = !reasonWithoutDnd.shouldFsi
    val suppressedByDnd = entry.shouldSuppressFullScreenIntent()
    val reasonWithDnd =
        when {
            reasonWithoutDnd.supersedesDnd -> reasonWithoutDnd
            suppressedByDnd && !suppressedWithoutDnd -> NO_FSI_SUPPRESSED_ONLY_BY_DND
            suppressedByDnd -> NO_FSI_SUPPRESSED_BY_DND
            else -> reasonWithoutDnd
        }
    return reasonWithDnd
}

private fun makeDecisionWithoutDnd(entry: NotificationEntry, couldHeadsUp: Boolean): DecisionImpl {
    val sbn = entry.sbn
    val notification = sbn.notification!!

    if (notification.fullScreenIntent == null) {
        return if (entry.isStickyAndNotDemoted) NO_FSI_SHOW_STICKY_HUN else NO_FSI_NO_FULL_SCREEN_INTENT
    }
    if (entry.importance < IMPORTANCE_HIGH) return NO_FSI_NOT_IMPORTANT_ENOUGH
    if (sbn.isGroup && notification.suppressAlertingDueToGrouping()) {
        return NO_FSI_SUPPRESSIVE_GROUP_ALERT_BEHAVIOR
    }
    if (android.service.notification.Flags.notificationSilentFlag()) {
        if (sbn.notification.isSilent) return NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION
    }
    val bubbleMetadata = notification.bubbleMetadata
    if (bubbleMetadata != null && bubbleMetadata.isNotificationSuppressed) {
        return NO_FSI_SUPPRESSIVE_BUBBLE_METADATA
    }
    if (entry.ranking.isSuspended) return NO_FSI_PACKAGE_SUSPENDED
    if (!powerManager.isInteractive) return FSI_DEVICE_NOT_INTERACTIVE
    if (statusBarStateController.isDreaming) return FSI_DEVICE_DREAMING
    if (statusBarStateController.state == KEYGUARD) return FSI_KEYGUARD_SHOWING
    if (couldHeadsUp) return NO_FSI_EXPECTED_TO_HUN
    if (keyguardStateController.isShowing) {
        return if (keyguardStateController.isOccluded) FSI_KEYGUARD_OCCLUDED else FSI_LOCKED_SHADE
    }
    if (!deviceProvisionedController.isDeviceProvisioned) return FSI_DEVICE_NOT_PROVISIONED
    if (!deviceProvisionedController.isCurrentUserSetup) return FSI_USER_SETUP_INCOMPLETE
    return NO_FSI_NO_HUN_OR_KEYGUARD
}
```

(Condensed by me to one-line returns; the order and conditions are unchanged from the file.)

### Every decision value in Android 16, in check order, with its log reason

[source] same file, lines 66 to 117 (the `DecisionImpl` enum) and 136 to 207.

| Order | Value | Launch? | logReason | Condition |
|---|---|---|---|---|
| 1 | NO_FSI_SHOW_STICKY_HUN | no | "full-screen intents are disabled" | no fullScreenIntent and entry is sticky (the app asked for one but lacks the permission) |
| 1 | NO_FSI_NO_FULL_SCREEN_INTENT | no | "no full-screen intent" (not logged) | no fullScreenIntent |
| 2 | NO_FSI_NOT_IMPORTANT_ENOUGH | no | "not important enough" | ranking importance < HIGH |
| 3 | NO_FSI_SUPPRESSIVE_GROUP_ALERT_BEHAVIOR | no | "suppressive group alert behavior" (warning) | `sbn.isGroup && notification.suppressAlertingDueToGrouping()` |
| 4 | NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION | no | "suppressive setSilent notification" | `notificationSilentFlag()` and `FLAG_SILENT` set. New in 16. |
| 5 | NO_FSI_SUPPRESSIVE_BUBBLE_METADATA | no | "suppressive bubble metadata" (warning) | bubble metadata suppresses the notification |
| 6 | NO_FSI_PACKAGE_SUSPENDED | no | "package suspended" | package suspended |
| 7 | FSI_DEVICE_NOT_INTERACTIVE | yes | "device is not interactive" | `!powerManager.isInteractive` |
| 8 | FSI_DEVICE_DREAMING | yes | "device is dreaming" | screensaver |
| 9 | FSI_KEYGUARD_SHOWING | yes | "keyguard is showing" | status bar state is KEYGUARD |
| 10 | NO_FSI_EXPECTED_TO_HUN | no | "expected to heads-up instead" | the heads-up decision says it would show |
| 11 | FSI_KEYGUARD_OCCLUDED | yes | "keyguard is occluded" | keyguard showing and occluded |
| 11 | FSI_LOCKED_SHADE | yes | "locked shade" | keyguard showing, not occluded |
| 12 | FSI_DEVICE_NOT_PROVISIONED | yes | "device not provisioned" | new in 15 |
| 13 | FSI_USER_SETUP_INCOMPLETE | yes | "user setup incomplete" | new in 15 |
| 14 | NO_FSI_NO_HUN_OR_KEYGUARD | no | "no HUN or keyguard" (warning) | fall-through |
| after | NO_FSI_SUPPRESSED_ONLY_BY_DND | no | "suppressed only by DND" | DND suppresses and the rest would have launched |
| after | NO_FSI_SUPPRESSED_BY_DND | no | "suppressed by DND" | DND suppresses and something else did too |

Where 14 and 15 differ:

- Android 15 (android15-release): same class and order, but without step 4. There is no
  `NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION`. [source] FB15 .../interruption/FullScreenIntentDecisionProvider.kt
  (I listed the `if`/`return` lines of `makeDecisionWithoutDnd`: fullScreenIntent, importance, group alert,
  bubble, suspended, interactive, dreaming, keyguard, couldHeadsUp, keyguard showing, provisioned, user setup.)
- Android 14: the legacy enum `NotificationInterruptStateProvider.FullScreenIntentDecision`:
  NO_FSI_SHOW_STICKY_HUN, NO_FULL_SCREEN_INTENT, NO_FSI_SUPPRESSED_BY_DND, NO_FSI_SUPPRESSED_ONLY_BY_DND,
  NO_FSI_NOT_IMPORTANT_ENOUGH, NO_FSI_SUPPRESSIVE_GROUP_ALERT_BEHAVIOR, NO_FSI_SUPPRESSIVE_BUBBLE_METADATA,
  FSI_DEVICE_NOT_INTERACTIVE, FSI_DEVICE_IS_DREAMING, FSI_KEYGUARD_SHOWING, NO_FSI_EXPECTED_TO_HUN,
  FSI_KEYGUARD_OCCLUDED, FSI_LOCKED_SHADE, NO_FSI_NO_HUN_OR_KEYGUARD, NO_FSI_SUSPENDED.
  [source] FB14 .../interruption/NotificationInterruptStateProvider.java#34
  Order of checks in 14: fullScreenIntent null, DND noted, importance, group alert, bubble metadata, suspended,
  not interactive, dreaming, keyguard, `checkHeadsUp`, keyguard showing (occluded or locked shade), fall-through.
  [source] FB14 .../interruption/NotificationInterruptStateProviderImpl.java#246
- `FSI_EXPECTED_NOT_TO_HUN` and `NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION` from the question: the first does not
  exist in 14, 15 or 16 (my search of the three files); the second exists only from 16.

The group check uses the Notification's own group key, in all three releases:

```java
// Notification.java
public boolean isGroupChild() { return mGroupKey != null && (flags & FLAG_GROUP_SUMMARY) == 0; }
public boolean suppressAlertingDueToGrouping() {
    if (isGroupSummary() && getGroupAlertBehavior() == Notification.GROUP_ALERT_CHILDREN) return true;
    else if (isGroupChild() && getGroupAlertBehavior() == Notification.GROUP_ALERT_SUMMARY) return true;
    return false;
}
public boolean isSilent() {
    if (android.service.notification.Flags.notificationSilentFlag()) {
        return (flags & Notification.FLAG_SILENT) != 0;
    } else {
        return GROUP_KEY_SILENT.equals(getGroup()) && suppressAlertingDueToGrouping();
    }
}
```

[source] FB16 core/java/android/app/Notification.java#4396 (isGroupSummary), #4404, #4411, #4486;
`FLAG_SILENT = 1 << 17` at #777 ("set by the system if this notification is silent ... applications cannot set
this flag directly").

### What a launch does

[source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/phone/StatusBarNotificationActivityStarter.java#688

```java
void launchFullScreenIntent(NotificationEntry entry) {
    if (mPresenter.isDeviceInVrMode()) { mLogger.logFullScreenIntentSuppressedByVR(entry); return; }
    mUiBgExecutor.execute(() -> { try { mDreamManager.awaken(); } catch (RemoteException e) { ... } });
    final PendingIntent fullScreenIntent = entry.getSbn().getNotification().fullScreenIntent;
    mLogger.logSendingFullScreenIntent(entry, fullScreenIntent);
    try {
        EventLog.writeEvent(EventLogTags.SYSUI_FULLSCREEN_NOTIFICATION, entry.getKey());
        mPowerInteractor.wakeUpForFullScreenIntent();
        ActivityOptions options = ActivityOptions.makeBasic();
        options.setPendingIntentBackgroundActivityStartMode(MODE_BACKGROUND_ACTIVITY_START_ALLOWED);
        fullScreenIntent.sendAndReturnResult(null, 0, null, null, null, null, options.toBundle());
        entry.notifyFullScreenIntentLaunched();
        ...
    } catch (PendingIntent.CanceledException e) {
        // ignore
    }
}
```

[source] FB16 packages/SystemUI/src/com/android/systemui/power/domain/interactor/PowerInteractor.kt#117

```kotlin
fun wakeUpForFullScreenIntent() {
    if (repository.wakefulness.value.isAsleep() || statusBarStateController.isDozing) {
        repository.wakeUp(why = FSI_WAKE_WHY, wakeReason = PowerManager.WAKE_REASON_APPLICATION)
    }
}
// FSI_WAKE_WHY = "full_screen_intent"; PowerRepository.wakeUp passes "${applicationContext.packageName}:$why"
```

Android 14 does the same from `CentralSurfacesImpl.wakeUpForFullScreenIntent` with the condition
`isGoingToSleep() || mDozing` and the literal details string `"com.android.systemui:full_screen_intent"`.
[source] FB14 packages/SystemUI/src/com/android/systemui/statusbar/phone/CentralSurfacesImpl.java#1954

Note [source]: a cancelled PendingIntent (for example a FLAG_ONE_SHOT intent already used) is swallowed
silently, but the wake call comes before the send, so that case would still wake the screen.

## 2. When the launch happens, and what an update does

- The launch is in `HeadsUpCoordinator`'s collection listener, in `onEntryAdded` only:
  [source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/notification/collection/coordinator/HeadsUpCoordinator.kt#564

```kotlin
override fun onEntryAdded(entry: NotificationEntry) {
    // First check whether this notification should launch a full screen intent, and
    // launch it if needed.
    val fsiDecision = mVisualInterruptionDecisionProvider.makeUnloggedFullScreenIntentDecision(entry)
    mVisualInterruptionDecisionProvider.logFullScreenIntentDecision(fsiDecision)
    if (fsiDecision.shouldInterrupt) {
        mLaunchFullScreenIntentProvider.launchFullScreenIntent(entry)
    } else if (fsiDecision.wouldInterruptWithoutDnd) {
        // If DND was the only reason this entry was suppressed, note it for potential
        // reconsideration on later ranking updates.
        addForFSIReconsideration(entry, mSystemClock.currentTimeMillis())
    }
    ...
```

  The same code is in android14-release (#387) and android15-release (#393). [source]
- `onEntryUpdated` (same file, #604) makes only the heads-up decision. It contains no full-screen code. [source]
- The one later path is `onRankingApplied` (#700): an entry that was suppressed ONLY by DND is re-checked for
  `MAX_RANKING_UPDATE_DELAY_MS = 2000` ms after it was added. Any other "no" (silent flag, group alert,
  expected to heads-up) is final for that entry. [source] same file #725, #823, #1005
- `FLAG_ONLY_ALERT_ONCE` in SystemUI is read only by `shouldHunAgain` (heads-up on update), #784. It has no
  effect on a full-screen decision. [source]. In the notification service it mutes sound and vibration of an
  update (`record.isUpdate && FLAG_ONLY_ALERT_ONCE` gives `MUTE_REASON_SILENT_UPDATE`).
  [source] FB16 services/core/java/com/android/server/notification/NotificationAttentionHelper.java#647
- So: `notify()` adds the entry and decides the launch; the `startForeground` update milliseconds later arrives
  as an update and cannot cancel a launch that already happened (the PendingIntent is sent synchronously inside
  `onEntryAdded`). [inference from the two points above]
- Could the update replace the first version before SystemUI sees it? No. For a notification that arrives with
  a group key, SystemUI's `GroupCoalescer` holds it for 200 to 500 ms, but a second post for the same key first
  emits the held batch (`maybeEmitBatch`: "logEarlyEmit"), so the first version is added, then the second is
  applied as an update. [source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/notification/collection/coalescer/GroupCoalescer.java#132, #183, #358
  In the notification service each enqueue gets its own `PostNotificationRunnable`; the later one is marked
  `r.isUpdate = true`. [source] FB16 services/core/java/com/android/server/notification/NotificationManagerService.java#9812
- "Updated to a foreground-service notification" effect: none in the full-screen path. What happens in the
  service is: `startForeground` adds `FLAG_FOREGROUND_SERVICE`, and the enqueue asks the activity manager for a
  policy. [source] NotificationManagerService.java#8421 and ActiveServices.java#3023

```java
// NotificationManagerService.enqueueNotificationInternal
final ServiceNotificationPolicy policy = mAmi.applyForegroundServiceNotification(notification, tag, id, pkg, userId);
...
if (policy == ServiceNotificationPolicy.UPDATE_ONLY) {
    // Proceed if the notification is already showing/known, otherwise ignore
    // because the service lifecycle logic has retained responsibility for its handling.
    if (!isNotificationShownInternal(pkg, tag, id, userId)) {
        reportForegroundServiceUpdate(false, notification, id, pkg, userId);
        return false;
    }
}
```

  `isNotificationShownInternal` counts both posted and still-enqueued notifications (`findNotificationLocked`,
  #11552). So with this app's order (notify first, then startForeground with the same id) the FGS version is
  never held back: it is "an FGS adopting a previously-posted Notification" (comment in ActiveServices #3071).
  [source]
- The 10-second deferral itself (`shouldShowFgsNotificationLocked`, ActiveServices.java#3089): shown at once if
  the app targets below S, if it was already shown, if `shouldShowForegroundImmediately()`, or if the service
  type is in `FGS_IMMEDIATE_DISPLAY_MASK` (media playback, phone call, connected device, media projection;
  #284). `systemExempted` is not in the mask. `shouldShowForegroundImmediately()` (Notification.java#8021) is
  true for `FOREGROUND_SERVICE_IMMEDIATE`, media notifications, `CATEGORY_CALL`, `CATEGORY_NAVIGATION`, or
  (in 16) any notification with at least one action. `CATEGORY_ALARM` is not exempt. [source]
  This only matters if an app posts the alarm notification through `startForeground` alone, with no `notify()`
  first: then a deferral could delay the first post, and the full-screen launch with it, by up to the deferral
  interval. [inference]
- One more thing in the service code, not about full-screen but relevant to "two notifications, one service":
  when a service calls `startForeground` with a different id than before, the old id's notification is
  cancelled unless another foreground service of the app shares it.
  [source] ActiveServices.java#2622 (`if (r.foregroundId != id) { cancelForegroundNotificationLocked(r); r.foregroundId = id; }`) and #3519.
  The observation says both notifications stayed in the shade, so either two services are involved or the first
  was detached; I did not look at the app. [inference]

## 3. Android 16 forced grouping, and what it does to a full-screen intent

### What turns it on, and where

- Flags (namespace systemui): `android.service.notification.notification_force_grouping` ("controls the forced
  auto-grouping feature"), `android.service.notification.notification_silent_flag` ("Guards the new FLAG_SILENT
  Notification flag"), `android.app.check_autogroup_before_post` ("Does a check to see if notification should
  be autogrouped before posting, and if so groups before post").
  [source] FB16 core/java/android/service/notification/flags.aconfig#49, #56; core/java/android/app/notification.aconfig#121
- Release config bp2a (Android 16; build IDs BP2A.*): all three are `state: ENABLED, permission: READ_ONLY`.
  [source] REL16 aconfig/bp2a/android.service.notification/notification_force_grouping_flag_values.textproto,
  .../notification_silent_flag_flag_values.textproto, aconfig/bp2a/android.app/check_autogroup_before_post_flag_values.textproto.
  Also ENABLED in bp2a: `com.android.server.notification.notification_force_group_singletons`,
  `android.service.notification.notification_classification`.
- Android 15 configs: there is no value file for `notification_force_grouping` or `notification_silent_flag`
  under ap3a (15), ap4a (15 QPR1) or bp1a (15 QPR2) (my fetches returned "not found"), so they are at the
  declared default, which for an aconfig flag is disabled. `check_autogroup_before_post` is ENABLED in bp1a,
  absent in ap3a and ap4a. [source for the files; inference for "default is disabled"]
- So: forced grouping is on in released Android 16 (and the emulator log line "Aggregate_AlertingSection" shows
  it is on in that image), off in 14 and 15. READ_ONLY means it cannot be flipped with adb on a user or
  userdebug build. [source for the values; inference for the last sentence]
- Pixels: Pixel builds are the same release configs (BP2A, BP3A, BP4A). I could not check Google's device
  overlays. [inference]

### How many notifications trigger it

- `config_autoGroupAtCount` is 2 in AOSP 13, 14, 15 and 16; it was 4 in AOSP 12.
  [source] FB16 core/res/res/values/config.xml#5220, FB15 #4986, FB14 #4630; android13-release and
  android12-release config.xml (value only, line not noted).
- developer.android.com still says "If your app sends four or more notifications and doesn't specify a group,
  the system automatically groups them on Android 7.0 and higher" and "Automatic grouping behavior might vary
  on some device types." [doc] https://developer.android.com/develop/ui/views/notifications/group
  The page says nothing about Android 16's forced grouping or about alerting of auto-grouped children.
- In 16 there is one aggregate group per package and section. Sections for ordinary notifications are
  "AlertingSection" (importance >= DEFAULT) and "SilentSection" (< DEFAULT); the group name is
  `"Aggregate_" + sectionName`, the full key `userId|pkg|g:Aggregate_AlertingSection`.
  [source] FB16 services/core/java/com/android/server/notification/GroupHelper.java#87, #195 to #200, #1935
- Not groupable at all: conversations (unless another flag), CallStyle, media notifications, and a COLORIZED
  foreground-service notification (`isColorizedFGS`). [source] GroupHelper.java, `isNotificationGroupable` (about #2011)
- App-grouped notifications are force-grouped too in some cases: a child without a summary or a summary without
  children, checked 3 seconds after the post (`DELAY_FORCE_REGROUP_TIME = 3000`), and "sparse" groups (fewer
  than 3 children) once an app has 6 of them (`AUTOGROUP_SPARSE_GROUPS_AT_COUNT = 6`).
  [source] NotificationManagerService.java#541, #641; GroupHelper.java#91, #825 to #860

### What happens to the second ungrouped notification on 16.0 (the finding)

Step by step, all [source] unless marked:

1. Posting the second notification runs, BEFORE listeners are told
   (NotificationManagerService.java#9832, `PostNotificationRunnable`):

```java
if (android.app.Flags.checkAutogroupBeforePost()) {
    if (notification.getSmallIcon() != null && !isCritical(r)) {
        StatusBarNotification oldSbn = (old != null) ? old.getSbn() : null;
        if (oldSbn == null || ...group, flags or channel changed...) {
            synchronized (mNotificationLock) {
                final String autogroupName = notificationForceGrouping()
                        ? GroupHelper.getFullAggregateGroupKey(r) : GroupHelper.AUTOGROUP_KEY;
                boolean willBeAutogrouped =
                        mGroupHelper.onNotificationPosted(r, hasAutoGroupSummaryLocked(r));
                if (willBeAutogrouped) {
                    // The newly posted notification will be autogrouped, but
                    // was not autogrouped onPost, to avoid an unnecessary sort.
                    // We add the autogroup key to the notification without a
                    // sort here, and it'll be sorted below with extractSignals.
                    addAutogroupKeyLocked(key, autogroupName, /*requestSort=*/false);
                } else { ...3 second delayed re-check... }
            }
        }
    }
}
mRankingHelper.extractSignals(r);
...
buzzBeepBlinkLoggingCode = mAttentionHelper.buzzBeepBlinkLocked(r, ...);
...
notifyListenersPostedAndLogLocked(r, old, mTracker, maybeReport);
```

2. `GroupHelper.maybeGroupWithSections` (GroupHelper.java#586 to #665): the package now has 2 ungrouped
   notifications in the section, `ungrouped.size() >= mAutoGroupAtCount`, so it creates the summary, calls
   `mCallback.addAutoGroup` for the older one and returns true for the one being posted.
3. `addAutogroupKeyLocked` in android-16.0.0_r1 (FB16r1 services/core/java/com/android/server/notification/NotificationManagerService.java#7455):

```java
void addAutogroupKeyLocked(String key, String groupName, boolean requestSort) {
    NotificationRecord r = mNotificationsByKey.get(key);
    if (r == null) { return; }
    if (r.getSbn().getOverrideGroupKey() == null) {
        if (notificationForceGrouping()) {
            if (r.getSbn().isAppGroup()) {
                // Override group key early for forced grouped notifications
                r.setOverrideGroupKey(groupName);
            }
            r.getNotification().flags |= Notification.FLAG_SILENT;
        }
        addAutoGroupAdjustment(r, groupName);
        EventLogTags.writeNotificationAutogrouped(key);
        ...
```

   The `FLAG_SILENT` line is outside the `isAppGroup()` test: every force-grouped notification gets it.
   Identical in android-16.0.0_r2, android16-s1-release, android16-s2-release and android16-security-release
   (line 7466 or 7495 in those; I grepped each).
4. SystemUI receives the second notification already carrying `FLAG_SILENT` and the override group key.
   In `onEntryAdded`: importance is HIGH; `sbn.isGroup` is true but `suppressAlertingDueToGrouping()` is false
   (the Notification has no group key of its own, so `isGroupChild()` is false); then
   `notificationSilentFlag()` is on and `isSilent` is true, so the result is
   `NO_FSI_SUPPRESSIVE_SILENT_NOTIFICATION`. The screen-off check that would have returned
   `FSI_DEVICE_NOT_INTERACTIVE` is never reached. [inference, combining the code in sections 1 and 3]
5. The heads-up/pulse decision for the same entry is suppressed by `HunSilentNotificationSuppressor`
   ("notification isSilent", types PEEK and PULSE). So there is no ambient pulse either.
   [source] FB16 .../interruption/CommonVisualInterruptionSuppressors.kt#229
6. The service also treats it as muted: `MUTE_REASON_FLAG_SILENT`.
   [source] NotificationAttentionHelper.java#676. (This is the widely reported "second notification is silent"
   bug, section 7. For this app the channel has no sound, so only the launch and the pulse are lost.)
7. The `startForeground` update that follows carries a fresh Notification object. Whether that copy has the flag
   depends on timing in the service (the override group key is copied from the old record only if the first
   post already happened, NotificationRecord.java#460 and NotificationManagerService.java#9630). Either way it
   reaches SystemUI as an update, and updates never launch. [source for the code; inference for the outcome]
8. The first notification also gets `FLAG_SILENT` at that moment (through `addAutoGroup`), on its live record.
   That is harmless for it (its launch already happened) but it is visible in `dumpsys notification`.
   [inference from step 2 and 3]

This answers the question in the brief: yes, on Android 16.0 a second ungrouped notification of the same app
that is auto-grouped loses its full-screen launch, through `FLAG_SILENT`, not through
`NO_FSI_SUPPRESSIVE_GROUP_ALERT_BEHAVIOR`. The auto-group summary itself is created with
`GROUP_ALERT_CHILDREN` and no full-screen intent and does not suppress anything on the children.
[source] GroupHelper.java#319 to #359, NotificationManagerService.java#7608 (createAutoGroupSummary), #1080

### On which builds

| Code | Build IDs | FLAG_SILENT on a force-grouped child that had no app group | Second FSI |
|---|---|---|---|
| android14-release | UP1A... | no (no forced grouping; grouping runs after listeners are told) | launches [inference] |
| android15-release, 15 QPR1, 15 QPR2 | AP3A, AP4A, BP1A | no (`addAutogroupKeyLocked` has no FLAG_SILENT line) | launches [inference] |
| android-16.0.0_r1, _r2; android16-s1/s2/security-release | BP2A.250605.031.A2 / .A3 | YES, unconditional | lost [inference from source] |
| android-16.0.0_r3 (16 QPR1) | BP3A.250905.014 | no: only `if (r.getSbn().isAppGroup())` | launches [inference] |
| android-16.0.0_r4 (16 QPR2, API 36.1) | BP4A.251205.006 | no, same as r3 | launches [inference] |

[source] for the code column: FB14 NotificationManagerService.java#7949 (grouping posted to the handler after
`notifyListenersPostedAndLogLocked`); android15-release #6621, android15-qpr1-release #6846,
android15-qpr2-release #7098; FB16r1 #7455; FB16r3 #7633:

```java
// android-16.0.0_r3 and _r4
if (notificationForceGrouping()) {
    if (r.getSbn().isAppGroup()) {
        // Override group key early for forced grouped notifications
        r.setOverrideGroupKey(groupName);
        r.getNotification().flags |= Notification.FLAG_SILENT;
    }
}
```

[doc] for tag to build ID: https://source.android.com/docs/setup/reference/build-numbers (BP2A.250605.031.A2 =
android-16.0.0_r1, .A3 = _r2, BP3A.250905.014 = _r3, BP4A.251205.006 = _r4).

The emulator image: I do not know which build the "Android 16 Google APIs" image is. `adb shell getprop
ro.build.id` and `ro.build.version.security_patch` will say. An API 36 image that predates September 2025 code
would have the 16.0 behaviour; an API 36.1 image is QPR2. [inference]

Other vendors: the fix is in the QPR tags, and android16-security-release still has the unconditional line, so
a vendor Android 16 built from the 16.0 code without the QPR change would behave like 16.0. Not checked for any
vendor. [inference]

### Children's group key and GROUP_ALERT after auto-grouping

- The child's Notification object keeps `mGroupKey == null`; only the StatusBarNotification's
  `overrideGroupKey` is set (through a `KEY_GROUP_KEY` adjustment, NotificationRecord.java#746). With forced
  grouping the group key becomes the override string itself:
  `if (overrideGroupKey != null) { if (Flags.notificationForceGrouping()) return overrideGroupKey; ... }`.
  [source] FB16 core/java/android/service/notification/StatusBarNotification.java#192. `isGroup()` is then true (#215).
- The child's `getGroupAlertBehavior()` is not changed. The summary's is computed: `GROUP_ALERT_CHILDREN`
  unless all children have `GROUP_ALERT_SUMMARY`. [source] GroupHelper.java#495
- Because `suppressAlertingDueToGrouping()` needs the app's own group key, `GROUP_ALERT_*` never mutes a child
  that the app did not group. Setting `setGroupAlertBehavior` on an ungrouped notification has no effect, which
  matches the API text "This is only applicable for notifications that belong to a group".
  [source for the code; doc: https://developer.android.com/reference/android/app/Notification.Builder#setGroupAlertBehavior(int)]

### What the app-side options would do, from the code (not tested, nothing decided)

- Own group key on each alarm notification (a distinct key each, default `GROUP_ALERT_ALL`): at post time
  `onNotificationPosted` takes the `isAppGroup()` branch (`maybeUngroupOnAppGrouped`), nothing is grouped
  synchronously, no `FLAG_SILENT` when SystemUI adds the entry, so the decision reaches the screen-off check.
  Three seconds later a child without a summary is force-grouped anyway (and from 16.0 through QPR2 gets
  `FLAG_SILENT` then, re-posted to listeners as an update), which is after the launch. [inference from
  GroupHelper.java#250 to #262, #800 to #860 and the code above]
- One shared group key with an app-posted summary: not force-grouped unless the app has 6 sparse groups; the
  children keep alerting with `GROUP_ALERT_ALL`. A child with `GROUP_ALERT_SUMMARY` would get
  `NO_FSI_SUPPRESSIVE_GROUP_ALERT_BEHAVIOR`. [inference]
- Cancelling the earlier alarm notification before posting the next keeps the ungrouped count at 1
  (`onNotificationRemoved` removes the key from the ungrouped map, GroupHelper.java#955). [inference]
- A colorized foreground-service notification is exempt from grouping, but only once it carries
  `FLAG_FOREGROUND_SERVICE`, which a plain `notify()` before `startForeground` does not. [inference]
- A home-automation forum thread reports the same remedy for the sound side of the bug: "after the second
  notification if there was no group set then all notifications from the app join a single group ... Only fix
  was to add your own group" (19 August 2025, Android 16). [forum lead]
  https://community.home-assistant.io/t/possible-bug-found-with-clearing-app-notifications-android/921538

## 4. Rate limits and "once per" rules

- I found none for full-screen intents in SystemUI. The decision function (section 1) has no package history,
  no "launched recently", no check that the app's activity is already resumed. `mNotificationLaunchHistory`
  and "launched FSI recently" do not appear in the files I read (HeadsUpCoordinator, the decision providers,
  StatusBarNotificationActivityStarter, NotificationEntry); I did not search the whole tree. [source for the
  files read; the absence elsewhere is not proven]
- Per entry there is `LAUNCH_COOLDOWN = 2000` ms: after a launch, that same entry's heads-up and pulse are
  suppressed ("just launched FSI"). It is per notification key, not per package, and does not block a launch.
  [source] FB16 .../collection/NotificationEntry.java#534, #1175; CommonVisualInterruptionSuppressors.kt#235
- The notification "avalanche" suppressor (15 and later) applies to heads-up and pulse only, and lets through
  `CATEGORY_ALARM` and anything with a full-screen intent. [source] CommonVisualInterruptionSuppressors.kt#275, #441, #463
- The service's `isAlertRateLimited` and the Android 15/16 "notification cooldown" (polite notifications) act
  on sound and vibration only (`NotificationAttentionHelper`). [source] #682; not on the launch [inference]
- Screen turned off by the power key seconds earlier: the decision only asks `powerManager.isInteractive`
  (false once asleep), and the wake runs when `wakefulness.isAsleep() || isDozing`. In 14 the condition is
  `isGoingToSleep() || mDozing`. Three minutes after the power key both are settled. [source, section 1]
- Sending the PendingIntent to an activity that already exists delivers a new intent to it or brings the task
  forward; that by itself does not turn the screen on unless the activity asks for it. The wake comes from
  SystemUI's `wakeUp`. [inference]

## 5. What the user sees on a locked phone

- Documentation: "the notification must also be posted to a channel with importance level set to
  IMPORTANCE_HIGH or higher"; "From TIRAMISU, the system UI will display a heads up notification, instead of
  launching this intent, while the user is using the device." [doc]
  https://developer.android.com/reference/android/app/Notification.Builder#setFullScreenIntent(android.app.PendingIntent,%20boolean)
- AOSP's table: permission granted and "locked screen, off screen, or AOD" gives "Launch FSI"; granted and
  unlocked gives a persistent heads-up; permission denied and screen off gives a heads-up for 60 s on the
  ambient display. [doc] https://source.android.com/docs/core/permissions/fsi-limits
- "If your notification includes a full-screen intent to display an activity when the device is locked, the
  system UI displays a heads-up notification instead while the user actively uses the device." [doc]
  https://developer.android.com/develop/ui/views/notifications/time-sensitive (the current page does not
  mention showWhenLocked or turnScreenOn at all)
- Screen on: with a launch, SystemUI calls `PowerManager.wakeUp(..., WAKE_REASON_APPLICATION,
  "com.android.systemui:full_screen_intent")` before sending the intent (section 1). That is a full wake
  (the device becomes interactive), independent of what the activity declares. [source]
- What is shown: the activity is started, but an activity without showWhenLocked cannot draw over a showing
  keyguard, so on a secure lock screen the user sees the lock screen, with the notification on it
  (`VISIBILITY_PUBLIC`: full content). The activity appears after unlocking. On an emulator with no lock or
  swipe-none, the activity comes straight to the front, which matches the first launch observed. [inference;
  I did not read the window manager code for this]
- A notification's own wake is a different mechanism: the pulse. When dozing, the heads-up decision is of type
  PULSE (`statusBarStateController.isDozing`). It is suppressed when: "pulse disabled by user setting"
  (`!ambientDisplayConfiguration.pulseOnNotificationEnabled(user)`), battery saver, DND, lock screen
  visibility override, "importance < DEFAULT", suppressive group alert, "notification isSilent",
  "just launched FSI", app suspended, hidden on keyguard, avalanche.
  [source] FB16 .../interruption/VisualInterruptionDecisionProviderImpl.kt#166 to #186, #235 to #270;
  CommonVisualInterruptionSuppressors.kt#114 to #260
- `pulseOnNotificationEnabled` = secure setting `doze_enabled` (default on, the "Wake screen for
  notifications" switch) AND `config_pulseOnNotificationsAvailable` (AOSP default true) AND a non-empty
  `config_dozeComponent` (AOSP default EMPTY).
  [source] FB16 core/java/android/hardware/display/AmbientDisplayConfiguration.java#94, #100, #261, #271;
  core/res/res/values/config.xml#2890, #7131
- So on stock AOSP resources a high-importance notification without a full-screen launch does not light the
  screen at all. A phone whose vendor sets a doze component (Pixels do, as far as I know) shows the dim ambient
  pulse if the user setting is on; the device stays non-interactive. [source for AOSP; inference for Pixels]
- Emulator: the AOSP emulator overlay I could open
  (device/generic/goldfish, phone/overlay/frameworks/base/core/res/res/values/config.xml, android16-release)
  sets no doze component. The Google APIs image may add its own overlays, which are not in AOSP. A
  `PULSE suppressed: pulse disabled by user setting` line in NotifInterruptLog would settle it. [source for the
  goldfish file; the rest unknown]

## 6. Seeing the decision on a device

All from source unless marked. The Google APIs emulator image is a userdebug build, so the echo command is
available (`Build.isDebuggable()` selects `LogcatEchoTrackerDebug`, FB16 .../log/dagger/LogModule.java#291).

Build and flags first:

```
adb shell getprop ro.build.id
adb shell getprop ro.build.version.security_patch
adb shell aflags list | grep -E "notification_force_grouping|notification_silent_flag|check_autogroup_before_post"
```

(`aflags` is from my memory of Android 15+ tooling, not checked in source. [inference])

Dump a SystemUI log buffer (DumpHandler's own help text,
FB16 packages/SystemUI/src/com/android/systemui/dump/DumpHandler.kt#55 and #298):

```
adb shell dumpsys activity service com.android.systemui/.SystemUIService NotifInterruptLog
adb shell dumpsys activity service com.android.systemui/.SystemUIService NotifHeadsUpLog --tail 200
adb shell dumpsys activity service com.android.systemui/.SystemUIService NotifLog --tail 300
adb shell dumpsys activity service com.android.systemui/.SystemUIService buffers --list
```

Buffer names in 16: "NotifInterruptLog" (100 lines), "NotifHeadsUpLog" (1000), "NotifLog" (1000),
"NotifInteractionLog", "NotifInflationLog", "NotifLockscreenLog", "NotifSectionLog", "DozeLog".
[source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/notification/logging/dagger/NotificationsLogModule.kt#46 to #144
(in 14 and 15 they are created in log/dagger/LogModule.java with the same names). There is no buffer called
"HeadsUpLog". NotifInterruptLog holds only 100 lines: dump it soon after the event.

Echo a buffer to logcat as it is written:

```
# Android 15 and 16 (LogcatEchoTrackerCommand, "Invoked via $adb shell cmd statusbar echo <usage>")
adb shell cmd statusbar echo -b NotifInterruptLog:V
adb shell cmd statusbar echo -b NotifHeadsUpLog:V
adb shell cmd statusbar echo -b NotifLog:V
adb shell cmd statusbar echo --list
adb shell cmd statusbar echo --clear-all

# Android 14 (LogcatEchoTrackerDebug.kt header comment)
adb shell settings put global systemui/buffer/NotifInterruptLog v
adb shell settings put global systemui/tag/InterruptionStateProvider v
```

[source] FB16 packages/SystemUI/src/com/android/systemui/log/echo/LogcatEchoTrackerCommand.kt (the file also
exists in android15-release); FB14 packages/SystemUI/log/src/com/android/systemui/log/LogcatEchoTrackerDebug.kt#33.
In 16 the overrides are stored in the global setting `systemui/logbuffer_echo_overrides`
(LogcatEchoTrackerDebug.kt#172); I did not check whether the old per-buffer settings are still read in 16.

Literal messages:

- Android 15/16, buffer NotifInterruptLog, tag `VisualInterruptionDecisionProvider`:
  `"FSI $outcome: $str1 (key=$str2)"` with outcome "allowed", "suppressed only by DND" or "suppressed", and
  str1 the logReason from the table in section 1. Heads-up and pulse: `"$str1 $outcome: $str2 (key=$str3)"`,
  str1 = PEEK, PULSE or BUBBLE.
  [source] FB16 .../interruption/VisualInterruptionDecisionLogger.kt
  Expected on a 16.0 image for the second notification:
  `FSI suppressed: suppressive setSilent notification (key=...)` and `PULSE suppressed: notification isSilent (key=...)`
  (or a PEEK line if the device is not dozing). For the first: `FSI allowed: device is not interactive (key=...)`.
  [inference]
- Android 14, buffer NotifInterruptLog, tag `InterruptionStateProvider`:
  `"FullScreenIntent: $str2: $str1"` (reason = the enum name, for example FSI_DEVICE_NOT_INTERACTIVE),
  `"No FullScreenIntent: $str2: $str1"`, `"No FullScreenIntent: WARNING: $str2: $str1"`.
  [source] FB14 .../interruption/NotificationInterruptLogger.kt#266 to #291
- The send, tag `NotifActivityStarter` (buffer NotifInteractionLog, as far as I can tell from the logger's
  qualifier; not verified): `"Notification $str1 has fullScreenIntent; sending fullScreenIntent $str2"` and
  `"No Fullscreen intent: suppressed by VR mode: $str1"`.
  [source] FB16 packages/SystemUI/src/com/android/systemui/statusbar/phone/StatusBarNotificationActivityStarterLogger.kt#112, #120
- HeadsUpCoordinator (buffer NotifHeadsUpLog, tag `HeadsUpCoordinator`):
  `"updating entry to launch full screen intent: $str1 because $str2"`,
  `"updated entry no longer qualifies for full screen intent: $str1 because $str2"`,
  `"updating entry via ranking applied: $str1 updated shouldHeadsUp=$bool1 because $str2"`.
  [source] FB16 .../collection/coordinator/HeadsUpCoordinatorLogger.kt#91 to #127
- Add versus update (buffer NotifLog, tag `NotifCollection`): `"POSTED $str1"`, `"UPDATED $str1"`,
  `"POSTED GROUP $str1 ($int1 events)"`. [source] FB16 .../collection/notifcollection/NotifCollectionLogger.kt#70 to #91
- Event log (`adb logcat -b events`): `sysui_fullscreen_notification (key|3)` (tag 36002) is written on every
  launch attempt; `notification_autogrouped (key|3)` (27533) when a key is auto-grouped;
  `notification_enqueue` (2750); `notification_alert (key,buzz,beep,blink,politeness,mute_reason)` (27532),
  written only when something buzzes, beeps or blinks, so probably absent for a soundless channel.
  [source] FB16 packages/SystemUI/src/com/android/systemui/EventLogTags.logtags#10;
  services/core/java/com/android/server/EventLogTags.logtags#66, #90, #92

```
adb logcat -b events -v time | grep -E "sysui_fullscreen_notification|notification_autogrouped|notification_enqueue"
```

- Power manager (logcat, main/system):
  `"Waking up power group from " + wakefulness + " (groupId=" + id + ", uid=" + uid + ", reason=" + reason + ", details=" + details + ")..."`
  and `"Waking up from " + wakefulness + " (uid=" + uid + ", reason=" + reason + ", details=" + details + ")..."`.
  For a full-screen launch expect `reason=WAKE_REASON_APPLICATION, details=com.android.systemui:full_screen_intent`.
  Sleep: `"Sleeping power group (groupId=..., uid=..., reason=...)..."` and `"Going to sleep due to ..."`.
  [source] FB16 services/core/java/com/android/server/power/PowerGroup.java#280, #350;
  PowerManagerService.java#2346, #2364

```
adb logcat -v time | grep -E "Waking up|Going to sleep|Sleeping power group|full_screen_intent|START u0"
```

- Activity start (tag ActivityTaskManager): the message is built as
  `"START u" + userId + " {" + intent.toShortString(...) + "} with " + launchMode + " from uid " + callingUid`
  (more is appended later in the method; I did not read the tail).
  [source] FB16 services/core/java/com/android/server/wm/ActivityStarter.java#1094
- Service side, `adb shell dumpsys notification`: each record prints `flags=` and `originalFlags=` through
  `Notification.flagsToString`, which prints `SILENT` for `FLAG_SILENT`, plus `groupKey=` and
  `fullscreenIntent=`. [source] FB16 services/core/java/com/android/server/notification/NotificationRecord.java#530 to #605;
  core/java/android/app/Notification.java#4157.
  On a 16.0 build the first alarm notification should show `SILENT` in `flags=` but not in `originalFlags=`
  once the second one has been posted. [inference] The GroupHelper section of the same dump lists
  "Ungrouped notifications:" and the aggregate groups (GroupHelper.java#1952).

## 7. Known issues

- Google issue 424448500, reported June 2025: on Android 16 "subsequent notifications are not playing any
  sounds"; "Upon dismissing the notifications, the next notification WILL play a sound." Google, 7 August 2025:
  "It's fixed internally and will be included in the next quarterly release." Reported on Pixel 6 to Pixel 9
  (other outlets add Pixel 10). [press, quoting the tracker]
  https://www.androidauthority.com/google-notification-bug-android-16-3593042/ (1 September 2025)
  This matches the code: `MUTE_REASON_FLAG_SILENT` for the force-grouped notification in 16.0, and the narrowed
  condition in android-16.0.0_r3 (QPR1, September 2025). The press could not say whether QPR1 or QPR2 carries
  the fix; the source shows it in the QPR1 tag. [inference linking the two]
- Android 16 forced grouping in general: https://www.androidauthority.com/android-16-force-group-notifications-3565400/
  (10 June 2025: Android 16 will "automatically group all notifications from the same app"). [press]
- Forum lead that an app-set group avoids it: the home-automation thread quoted in section 3. [forum]
- Full-screen intents specifically: I found no public bug report or developer post saying that a second
  full-screen intent, or one on a force-grouped notification, does not fire on Android 15 or 16. Two searches,
  no hit. A thread titled "Intermittent Opsgenie mobile notification issue (Android 16 / Pixel)" on the
  Atlassian community may be related (an alerting app), but only its title loaded.
  https://community.atlassian.com/forums/Opsgenie-questions/Intermittent-Opsgenie-mobile-notification-issue-Android-16-Pixel/qaq-p/3121461

## Could not open, or not checked

- https://issuetracker.google.com/issues/424448500: the page needs JavaScript or sign-in; I have its content
  only through the press quotes above.
- Gitiles history pages (`+log`) on android.googlesource.com answer "Please sign in to view the history
  pages", so I could not find the commit, bug number or date of the QPR1 change to `addAutogroupKeyLocked`. I
  compared the file at tags and branch heads instead.
- A mirrored commit that a search suggested was about FLAG_SILENT and auto-group summaries
  (gitlab.e.foundation, commit 831d5dc7dd22) returned HTTP 429 twice.
- cs.android.com was not used; all source is from android.googlesource.com raw files.
- Not read: the window manager side of launching an activity behind the keyguard, `DozeTrigger` (how a pulse
  is shown), Google's own overlays for Pixel and for the Google APIs emulator image, any vendor's Android 16.
- The Android 16 behavior-change pages on developer.android.com: I did not find a page section on forced
  grouping; the grouping guide (section 3) is the only developer page I read on it, and it does not mention it.
- Nothing here was run on a device or emulator.
