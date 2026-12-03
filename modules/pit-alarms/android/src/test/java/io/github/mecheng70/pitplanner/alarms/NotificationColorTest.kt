package io.github.mecheng70.pitplanner.alarms

import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** T-087: the step alert's accent is palette A dark's accent, colors.accent in src/theme/tokens.ts (#f2b33d). */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class NotificationColorTest : AlarmTestBase() {
  @Test
  fun theAccentIsPaletteADarksAccent() {
    assertEquals(0xFFF2B33D.toInt(), Notifications.ACCENT_ARGB)
  }

  @Test
  fun aStepAlertIsTintedWithTheAccent() {
    // Catches: the builder still carrying its own literal instead of the constant.
    AlarmScheduler.replaceAll(context, listOf(alarm("wrap", now() + min, "wrap:b:p1")))
    advance(min)
    deliver(scheduled().single())
    assertEquals(0xFFF2B33D.toInt(), notifications().single().color)
  }
}
