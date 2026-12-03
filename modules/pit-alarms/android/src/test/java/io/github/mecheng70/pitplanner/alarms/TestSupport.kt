package io.github.mecheng70.pitplanner.alarms

import android.app.AlarmManager
import android.app.Application
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.os.Looper
import androidx.appcompat.app.AppCompatDelegate
import java.io.File
import java.time.Duration
import org.junit.After
import org.junit.Before
import org.robolectric.Robolectric
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.android.controller.ServiceController
import org.robolectric.shadows.ShadowAlarmManager

/**
 * One color role of each of the six sets as src/theme/palettes.ts writes it, by palette ("a", "b", "c") and
 * scheme ("dark", "light"), as ARGB. There `PALETTES[id].colors` is the dark set and `PALETTES[id].light.colors`
 * the light one, so a palette's block is cut at its `light: {`. The tests run from modules/pit-alarms/android.
 */
fun paletteColorsInTheApp(role: String): Map<String, Map<String, Int>> {
  val ts = File("../../../src/theme/palettes.ts").readText()
  val ids = listOf("a", "b", "c")
  val starts = ids.associateWith { ts.indexOf("\n  $it: {") }
  val value = Regex("""\n\s+$role: '#([0-9a-fA-F]{6})'""")
  fun argb(part: String): Int = (0xFF000000 or value.find(part)!!.groupValues[1].toLong(16)).toInt()
  return ids.associateWith { id ->
    val start = starts.getValue(id)
    check(start >= 0) { "palette $id not found in palettes.ts" }
    val block = ts.substring(start, starts.values.filter { it > start }.minOrNull() ?: ts.length)
    val light = block.indexOf("\n    light: {")
    check(light > 0) { "palette $id has no light set in palettes.ts" }
    mapOf("dark" to argb(block.substring(0, light)), "light" to argb(block.substring(light)))
  }
}

/** Shared by the alarm tests: the app context, what AlarmManager holds, what the shade shows, the clock. */
abstract class AlarmTestBase {
  protected val context: Context = RuntimeEnvironment.getApplication()
  private val app: Application get() = RuntimeEnvironment.getApplication()
  protected val store get() = AlarmStore(context)
  protected val min = 60_000L

  /** The clocks the alarm code reads (Clock.source, Clock.elapsedSource), moved only by `advance`. */
  private var clockMs = 1_800_000_000_000L
  private var elapsedMs = 5_000_000L

  @Before
  fun useTestClock() {
    Clock.source = { clockMs }
    Clock.elapsedSource = { elapsedMs }
  }

  @After
  fun useRealClock() {
    Clock.source = { System.currentTimeMillis() }
    Clock.elapsedSource = { android.os.SystemClock.elapsedRealtime() }
    RingLog.open = ::RingLog
    ringService?.destroy()
    ringService = null
    // What the light and dark code keeps for the process (AppScheme), AppCompat's night mode with it.
    AppScheme.reset()
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM)
  }

  // ---- the ring service (T-105) ----

  /** The one RingService the system would run, while it runs. */
  private var ringService: ServiceController<RingService>? = null
  private var startId = 0

  /** The ring service starts asked for since the last look, oldest first. Other started services are dropped. */
  protected fun ringStarts(): List<Intent> =
    generateSequence { shadowOf(app).nextStartedService }
      .filter { it.component?.className == RingService::class.java.name }
      .toList()

  /**
   * Run the ring service starts asked for so far on one RingService, as the system would (Robolectric only
   * records them), and return the service while it runs. A service that stopped itself is destroyed.
   */
  protected fun runRingService(): RingService? {
    for (i in ringStarts()) {
      // A service that stopped itself (Done, the cap) is gone before the next start, as on a phone.
      reapRingService()
      val c = ringService ?: Robolectric.buildService(RingService::class.java, i).create().also { ringService = it }
      c.withIntent(i).startCommand(0, ++startId)
      reapRingService()
    }
    return ringService?.get()
  }

  /** The running ring service, or null when none runs. */
  protected fun ringing(): RingService? {
    reapRingService()
    return ringService?.get()
  }

  /** Let `ms` pass on the main thread (the ring cap is a main-thread timer). */
  protected fun idleMain(ms: Long) {
    shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))
    reapRingService()
  }

  private fun reapRingService() {
    val c = ringService ?: return
    if (shadowOf(c.get()).isStoppedBySelf) {
      c.destroy()
      ringService = null
    }
  }

  protected fun now() = clockMs
  protected fun elapsed() = elapsedMs
  protected fun advance(ms: Long) {
    clockMs += ms
    elapsedMs += ms
  }

  /** The wall clock jumps (a time change), the elapsed clock does not. */
  protected fun setWallClock(ms: Long) {
    clockMs = ms
  }

  protected val rings get() = RingLog(context).all()

  protected fun alarm(id: String, at: Long, vararg keys: String, critical: Boolean = false) =
    Alarm(id, at, "Title $id", "Body $id", critical, keys.toList().ifEmpty { listOf(id) })

  /** Everything set in AlarmManager, soonest first. */
  protected fun scheduled(): List<ShadowAlarmManager.ScheduledAlarm> =
    shadowOf(context.getSystemService(AlarmManager::class.java)).scheduledAlarms.sortedBy { it.triggerAtMs }

  /** The intent a scheduled alarm delivers: `pitplanner://alarm/<id>` to fire, `pitplanner://nag/<id>` to repeat. */
  protected fun intentOf(a: ShadowAlarmManager.ScheduledAlarm): Intent = shadowOf(a.operation!!).savedIntent
  protected fun targets(): List<String> = scheduled().map { intentOf(it).data.toString() }

  /** Deliver a scheduled alarm to its receiver, as AlarmManager would at its time. */
  protected fun deliver(a: ShadowAlarmManager.ScheduledAlarm) {
    a.operation?.let(context.getSystemService(AlarmManager::class.java)::cancel)
    AlarmReceiver().onReceive(context, intentOf(a))
  }

  protected fun notifications(): List<Notification> =
    shadowOf(context.getSystemService(NotificationManager::class.java)).allNotifications

  protected fun Notification.title(): String? = extras.getString(Notification.EXTRA_TITLE)
  protected fun Notification.text(): String? = extras.getString(Notification.EXTRA_TEXT)
}
