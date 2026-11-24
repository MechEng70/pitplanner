package io.github.mecheng70.pitplanner.alarms

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.UserManager
import android.os.VibrationAttributes
import android.os.Vibrator
import android.provider.Settings
import java.io.File
import java.io.IOException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowMediaPlayer
import org.robolectric.shadows.util.DataSource

/**
 * T-105: a step rings out loud from a foreground service that runs only while it rings. On Jason's OnePlus
 * (OxygenOS, Android 16) the channel's sound never started (fault 1, see ToneTest), its vibration was cut to
 * one buzz with notification usage (fault 2), and the sound must follow the alarm volume (fault 3, decision B).
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class RingServiceTest : AlarmTestBase() {
  private val players = mutableListOf<Pair<MediaPlayer, ShadowMediaPlayer>>()
  private val systemTone = Uri.parse("content://media/internal/audio/media/7")

  @Before
  fun everyToneCanPlay() {
    // Robolectric plays nothing; a source it knows about "starts". The test players are recorded. A day long:
    // Robolectric simulates looping a short source on the main looper, which never idles.
    ShadowMediaPlayer.setMediaInfoProvider { ShadowMediaPlayer.MediaInfo(24 * 60 * 60_000, 0) }
    ShadowMediaPlayer.setCreateListener { p, s -> players += p to s }
  }

  private val nm get() = context.getSystemService(NotificationManager::class.java)
  private fun vibrator() = shadowOf(context.getSystemService(Vibrator::class.java))
  private fun started() = players.filter { it.second.state == ShadowMediaPlayer.State.STARTED }

  /** Schedule one step a minute out and let it ring; the service is not run yet. */
  private fun ring(id: String = "wrap", vararg keys: String = arrayOf("wrap:b:p1")): Long {
    AlarmScheduler.replaceAll(context, listOf(alarm(id, now() + min, *keys)))
    advance(min)
    deliver(scheduled().single { intentOf(it).data.toString() == "pitplanner://alarm/${Uri.encode(id)}" })
    return now()
  }

  private fun action(n: Notification, title: String): Intent =
    shadowOf(n.actions.single { it.title == title }.actionIntent).savedIntent

  private fun alert(id: String): Notification? = shadowOf(nm).getNotification(id.hashCode())

  // ---- the channel ----

  @Test
  fun stepsV2HasNoSoundAndNoVibrationAndStepsV1IsDeleted() {
    // A phone upgraded from 0.3.1-beta.1 has the old channel, which played the alarm tone itself.
    nm.createNotificationChannel(NotificationChannel("steps_v1", "Cook steps", NotificationManager.IMPORTANCE_HIGH))
    Notifications.ensureChannel(context)
    assertNull(nm.getNotificationChannel("steps_v1"))
    assertEquals("steps_v2", Notifications.CHANNEL)
    val ch = nm.getNotificationChannel("steps_v2")
    assertEquals(NotificationManager.IMPORTANCE_HIGH, ch.importance)
    assertNull(ch.sound)
    assertFalse(ch.shouldVibrate())
    assertEquals(Notification.VISIBILITY_PUBLIC, ch.lockscreenVisibility)
    assertEquals(listOf("steps_v2"), nm.notificationChannels.map { it.id })
  }

  @Test
  fun theAlertGoesOnStepsV2WithDonePlus15AndAlarmCategory() {
    ring()
    val n = alert("wrap")!!
    assertEquals("steps_v2", n.channelId)
    assertEquals(Notification.CATEGORY_ALARM, n.category)
    assertEquals(listOf("Done", "+15 min"), n.actions.map { it.title.toString() })
  }

  // ---- what starts it ----

  @Test
  fun aStepFiringStartsTheRingServiceWithItsAlert() {
    ring()
    val svc = runRingService()!!
    assertEquals(listOf("wrap"), svc.ringingIds())
    val s = shadowOf(svc)
    assertEquals("wrap".hashCode(), s.lastForegroundNotificationId)
    assertEquals("Title wrap", s.lastForegroundNotification.extras.getString(Notification.EXTRA_TITLE))
    assertEquals(ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED, svc.foregroundServiceType)
  }

  @Test
  fun aRepeatStartsItAgain() {
    ring()
    runRingService()
    idleMain(RingService.RING_MS)
    assertNull(ringing())
    advance(10 * min)
    deliver(scheduled().single())
    val svc = runRingService()!!
    assertEquals("Still waiting: Title wrap", shadowOf(svc).lastForegroundNotification.extras.getString(Notification.EXTRA_TITLE))
  }

  @Test
  fun theLastCookNeedsYouRingStartsItToo() {
    ring()
    repeat(7) {
      advance(10 * min)
      deliver(scheduled().single())
    }
    assertEquals(8, ringStarts().size)
  }

  @Test
  fun aPlus15RingStartsIt() {
    ring()
    runRingService()
    ActionReceiver().onReceive(context, action(alert("wrap")!!, "+15 min"))
    advance(15 * min)
    deliver(scheduled().single())
    assertEquals(listOf("wrap~snooze"), runRingService()!!.ringingIds())
  }

  @Test
  fun aStepMissedWhileThePhoneWasOffStartsItOnRestore() {
    store.alarms = listOf(alarm("wrap", now() - 20 * min, "wrap:b:p1"))
    RestoreReceiver().onReceive(context, Intent(Intent.ACTION_LOCKED_BOOT_COMPLETED))
    assertEquals(listOf("wrap"), runRingService()!!.ringingIds())
  }

  @Test
  fun aRepeatHeldByQuietDoesNotRing() {
    val t = ring()
    assertNotNull(runRingService())
    idleMain(RingService.RING_MS)
    store.quietUntil = t + 30 * min
    advance(10 * min)
    deliver(scheduled().single())
    assertEquals(emptyList<Intent>(), ringStarts())
    // When the window ends the repeat rings.
    advance(20 * min)
    deliver(scheduled().single())
    assertEquals(1, ringStarts().size)
  }

  // ---- what stops it ----

  @Test
  fun doneOnTheAlertStopsTheRingAtOnce() {
    ring()
    runRingService()
    ActionReceiver().onReceive(context, action(alert("wrap")!!, "Done"))
    assertNull(ringing())
    assertNull(alert("wrap"))
    assertTrue(vibrator().isCancelled)
    assertEquals(emptyList<Any>(), started())
  }

  @Test
  fun plus15OnTheAlertStopsTheRing() {
    ring()
    assertEquals(listOf("wrap"), runRingService()?.ringingIds())
    ActionReceiver().onReceive(context, action(alert("wrap")!!, "+15 min"))
    assertNull(ringing())
    assertNull(alert("wrap"))
    assertEquals(emptyList<Any>(), started())
  }

  @Test
  fun doneInTheAppStopsTheRing() {
    ring("wrap", "wrap:b:p1")
    assertEquals(listOf("wrap"), runRingService()?.ringingIds())
    AlarmScheduler.acknowledge(context, listOf("wrap:b:p1"))
    assertNull(ringing())
    assertNull(alert("wrap"))
  }

  @Test
  fun doneInTheAppForOnlyPartOfAnAlertKeepsItRinging() {
    ring("wrap", "wrap:b:p1", "wrap:b:p2")
    runRingService()
    AlarmScheduler.acknowledge(context, listOf("wrap:b:p1"))
    assertEquals(listOf("wrap"), ringing()?.ringingIds())
  }

  @Test
  fun endingTheCookStopsTheRing() {
    ring()
    assertEquals(listOf("wrap"), runRingService()?.ringingIds())
    AlarmScheduler.cancelAll(context)
    assertNull(ringing())
    assertEquals(emptyList<Any>(), notifications())
  }

  @Test
  fun swipingTheAlertAwayStopsTheRingButNotTheRepeats() {
    ring()
    runRingService()
    val swipe = shadowOf(alert("wrap")!!.deleteIntent).savedIntent
    assertEquals(ActionReceiver.DISMISS, swipe.action)
    ActionReceiver().onReceive(context, swipe)
    assertNull(ringing())
    assertEquals(emptyList<Any>(), started())
    // Swiping is not Done: the step still repeats in 10 minutes, and nothing is queued for the app.
    assertEquals(listOf("wrap"), store.nags.map { it.alarmId })
    assertEquals(emptyList<Any>(), store.peekActions())
  }

  @Test
  fun aStepRingsForOneMinuteThenStopsAndLeavesItsAlert() {
    ring()
    val svc = runRingService()!!
    idleMain(RingService.RING_MS - 1_000)
    assertEquals(listOf("wrap"), ringing()?.ringingIds())
    assertEquals(1, started().size)
    idleMain(1_000)
    assertNull(ringing())
    assertTrue(shadowOf(svc).isForegroundStopped)
    assertFalse(shadowOf(svc).notificationShouldRemoved)
    assertEquals(emptyList<Any>(), started())
    assertTrue(vibrator().isCancelled)
    // The alert stays with Done and +15 min, and the step still repeats in 10 minutes.
    assertEquals(listOf("Done", "+15 min"), alert("wrap")!!.actions.map { it.title.toString() })
    assertEquals(listOf("pitplanner://nag/wrap"), targets())
  }

  @Test
  fun aTestAlertRingsAndStopsAtTheCap() {
    AlarmScheduler.scheduleTest(context, alarm("test:1", now() + 10_000))
    advance(10_000)
    deliver(scheduled().single())
    val svc = runRingService()!!
    assertEquals(listOf("test:1"), svc.ringingIds())
    assertEquals(1, started().size)
    idleMain(RingService.RING_MS)
    assertNull(ringing())
    assertEquals(emptyList<Any>(), started())
    assertEquals("Title test:1", alert("test:1")!!.extras.getString(Notification.EXTRA_TITLE))
  }

  @Test
  fun aSecondRingRestartsTheMinuteAndShowsTheNewestAlert() {
    val t = now()
    AlarmScheduler.replaceAll(context, listOf(alarm("fire", t + min, "fire::"), alarm("wrap", t + min + 40_000, "wrap:b:p1")))
    advance(min)
    deliver(scheduled().first())
    val svc = runRingService()!!
    idleMain(40_000)
    advance(40_000)
    deliver(scheduled().single { intentOf(it).data.toString() == "pitplanner://alarm/wrap" })
    runRingService()
    assertEquals(listOf("fire", "wrap"), svc.ringingIds())
    assertEquals("wrap".hashCode(), shadowOf(svc).lastForegroundNotificationId)
    // One tone for both, not two.
    assertEquals(1, started().size)
    // The minute starts again from the second ring.
    idleMain(40_000)
    assertEquals(listOf("fire", "wrap"), ringing()?.ringingIds())
    idleMain(20_000)
    assertNull(ringing())
    assertNotNull(alert("fire"))
    assertNotNull(alert("wrap"))
  }

  @Test
  fun doneForOneOfTwoRingingStepsKeepsTheOtherRinging() {
    val t = now()
    AlarmScheduler.replaceAll(context, listOf(alarm("fire", t + min, "fire::"), alarm("wrap", t + min + 1_000, "wrap:b:p1")))
    advance(min + 1_000)
    scheduled().filter { intentOf(it).data.toString().startsWith("pitplanner://alarm/") }.forEach(::deliver)
    val svc = runRingService()!!
    ActionReceiver().onReceive(context, action(alert("wrap")!!, "Done"))
    assertEquals(listOf("fire"), ringing()?.ringingIds())
    assertEquals("fire".hashCode(), shadowOf(svc).lastForegroundNotificationId)
    assertNull(alert("wrap"))
    assertNotNull(alert("fire"))
    assertEquals(1, started().size)
  }

  // ---- the sound and the buzz ----

  @Test
  fun theBuzzRepeatsWithAlarmUsage() {
    // Fault 2: OxygenOS replaced the channel's pattern with one buzz (repeat=-1, mUsage=NOTIFICATION).
    ring()
    runRingService()
    val v = vibrator()
    assertEquals(0, v.repeat)
    assertEquals(VibrationAttributes.USAGE_ALARM, (v.vibrationAttributesFromLastVibration as VibrationAttributes).usage)
  }

  @Test
  @Config(sdk = [33])
  fun theBuzzRepeatsWithAlarmUsageOnAndroid13() {
    ring()
    runRingService()
    val v = vibrator()
    assertEquals(0, v.repeat)
    assertEquals(VibrationAttributes.USAGE_ALARM, (v.vibrationAttributesFromLastVibration as VibrationAttributes).usage)
  }

  @Test
  fun theToneLoopsOnTheAlarmStream() {
    // Fault 3 (decision B): USAGE_ALARM, so it follows the alarm volume and rings in silent mode and DND.
    ring()
    runRingService()
    val (player, shadow) = started().single()
    assertEquals(AudioAttributes.USAGE_ALARM, shadow.audioAttributes.usage)
    assertEquals(AudioAttributes.CONTENT_TYPE_SONIFICATION, shadow.audioAttributes.contentType)
    assertTrue(player.isLooping)
  }

  @Test
  fun withNoAlarmToneSetTheBundledToneRingsAndTheLogSaysSo() {
    // Jason's phone: alarm_alert is null.
    Settings.System.putString(context.contentResolver, Settings.System.ALARM_ALERT, null)
    ring()
    runRingService()
    assertEquals(1, started().size)
    assertEquals(listOf(Tone.BUNDLED), rings.map { it.tone })
  }

  @Test
  fun aSetAlarmToneThatPlaysIsUsed() {
    Settings.System.putString(context.contentResolver, Settings.System.ALARM_ALERT, systemTone.toString())
    ring()
    runRingService()
    assertEquals(DataSource.toDataSource(context, systemTone), started().single().second.dataSource)
    assertEquals(listOf(Tone.SYSTEM), rings.map { it.tone })
  }

  @Test
  fun aSetAlarmToneThatFailsFallsBackToTheBundledTone() {
    Settings.System.putString(context.contentResolver, Settings.System.ALARM_ALERT, systemTone.toString())
    ShadowMediaPlayer.addException(DataSource.toDataSource(context, systemTone), IOException("open failed: ENOENT"))
    ring()
    runRingService()
    assertEquals(1, started().size)
    assertEquals(listOf(Tone.BUNDLED), rings.map { it.tone })
  }

  @Test
  fun beforeTheFirstUnlockTheBundledToneRings() {
    Settings.System.putString(context.contentResolver, Settings.System.ALARM_ALERT, systemTone.toString())
    shadowOf(context.getSystemService(UserManager::class.java)).setUserUnlocked(false)
    store.alarms = listOf(alarm("wrap", now() - 5 * min, "wrap:b:p1"))
    RestoreReceiver().onReceive(context, Intent(Intent.ACTION_LOCKED_BOOT_COMPLETED))
    runRingService()
    assertEquals(listOf(Tone.BUNDLED), rings.map { it.tone })
  }

  @Test
  fun whenNoToneStartsTheLogSaysNoneAndTheBuzzStillRuns() {
    ShadowMediaPlayer.setMediaInfoProvider { null }
    ring()
    runRingService()
    assertEquals(listOf(Tone.NONE), rings.map { it.tone })
    assertEquals(0, vibrator().repeat)
  }

  @Test
  fun aRingTheServiceNeverPickedUpIsLoggedWithNoTone() {
    ring()
    assertEquals(listOf(Tone.NONE), rings.map { it.tone })
  }

  @Test
  fun aLaterRingLogsTheToneAlreadyPlaying() {
    val t = now()
    AlarmScheduler.replaceAll(context, listOf(alarm("fire", t + min, "fire::"), alarm("wrap", t + min + 1_000, "wrap:b:p1")))
    advance(min)
    deliver(scheduled().first())
    runRingService()
    advance(1_000)
    deliver(scheduled().single { intentOf(it).data.toString() == "pitplanner://alarm/wrap" })
    runRingService()
    assertEquals(listOf(Tone.BUNDLED, Tone.BUNDLED), rings.map { it.tone })
  }

  // ---- the declaration ----

  @Test
  fun theServiceIsDeclaredNotExportedDirectBootAwareAndSystemExempted() {
    val info = context.packageManager.getServiceInfo(ComponentName(context, RingService::class.java), 0)
    assertFalse(info.exported)
    assertTrue(info.directBootAware)
    assertEquals(ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED, info.foregroundServiceType)
    val manifest = File("src/main/AndroidManifest.xml").readText()
    for (p in listOf("FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SYSTEM_EXEMPTED")) {
      assertTrue(p, manifest.contains("""<uses-permission android:name="android.permission.$p" />"""))
    }
  }
}
