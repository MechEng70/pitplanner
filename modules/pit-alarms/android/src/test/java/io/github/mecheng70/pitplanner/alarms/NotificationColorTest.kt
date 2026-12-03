package io.github.mecheng70.pitplanner.alarms

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/**
 * T-087: the step alert's accent follows the saved palette: each set's `accent` in src/theme/palettes.ts
 * (A #f2b33d, B #45c8f0, C #7ddba3). An alert already posted keeps its color.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class NotificationColorTest : AlarmTestBase() {
  /** Each palette's `accent` as src/theme/palettes.ts writes it (the tests run from modules/pit-alarms/android). */
  private fun accentsInTheApp(): Map<String, Int> {
    val ts = File("../../../src/theme/palettes.ts").readText()
    return listOf("a", "b", "c").associateWith { id ->
      val block = ts.substring(ts.indexOf("\n  $id: {"))
      val hex = Regex("""\n\s+accent: '#([0-9a-fA-F]{6})'""").find(block)!!.groupValues[1]
      (0xFF000000 or hex.toLong(16)).toInt()
    }
  }

  /** Ring one step a minute out, from a clean slate, and return the color of the alert it posts. */
  private fun ringOne(id: String): Int {
    AlarmScheduler.cancelAll(context) // the last step's repeat and alert
    AlarmScheduler.replaceAll(context, listOf(alarm(id, now() + min, "$id:b:p1")))
    advance(min)
    deliver(scheduled().single())
    return notifications().single().color
  }

  @Test
  fun theAccentsAreThePalettesAccents() {
    // Catches: a palette's accent changed in the app but not here (or the reverse).
    assertEquals(accentsInTheApp(), Notifications.ACCENT_ARGB)
    assertEquals(0xFFF2B33D.toInt(), Notifications.ACCENT_ARGB["a"])
    assertEquals(0xFF45C8F0.toInt(), Notifications.ACCENT_ARGB["b"])
    assertEquals(0xFF7DDBA3.toInt(), Notifications.ACCENT_ARGB["c"])
  }

  @Test
  fun withNothingSavedAStepAlertIsTintedWithAsAccent() {
    assertEquals(0xFFF2B33D.toInt(), ringOne("wrap"))
  }

  @Test
  fun aStepAlertIsTintedWithTheSavedPalettesAccent() {
    // Catches: the builder still carrying one fixed color instead of the saved palette's.
    for (id in listOf("b", "c", "a")) {
      AlarmStore(context).palette = id
      assertEquals("palette $id", Notifications.ACCENT_ARGB.getValue(id), ringOne("step$id"))
    }
  }
}
