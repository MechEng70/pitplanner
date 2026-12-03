package io.github.mecheng70.pitplanner.alarms

import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

/**
 * T-087, alpha.5: the step alert's accent follows the saved palette and the scheme the app draws (the saved
 * Mode; System as the phone is set): each set's `accent` in src/theme/palettes.ts. An alert already posted
 * keeps its color.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class NotificationColorTest : AlarmTestBase() {
  /** Ring one step a minute out, from a clean slate, and return the color of the alert it posts. */
  private fun ringOne(id: String): Int {
    AlarmScheduler.cancelAll(context) // the last step's repeat and alert
    AlarmScheduler.replaceAll(context, listOf(alarm(id, now() + min, "$id:b:p1")))
    advance(min)
    deliver(scheduled().single())
    return notifications().single().color
  }

  private fun accent(palette: String, scheme: String): Int = Notifications.ACCENT_ARGB.getValue(palette).getValue(scheme)

  @Test
  fun theAccentsAreTheSixSetsAccents() {
    // Catches: a set's accent changed in the app but not here (or the reverse), or dark and light swapped.
    assertEquals(paletteColorsInTheApp("accent"), Notifications.ACCENT_ARGB)
    assertEquals(0xFFF2B33D.toInt(), accent("a", "dark"))
    assertEquals(0xFFE9A21B.toInt(), accent("a", "light"))
    assertEquals(0xFF45C8F0.toInt(), accent("b", "dark"))
    assertEquals(0xFF0272B0.toInt(), accent("b", "light"))
    assertEquals(0xFF7DDBA3.toInt(), accent("c", "dark"))
    assertEquals(0xFF1F7A55.toInt(), accent("c", "light"))
  }

  @Test
  fun withNothingSavedOnADarkPhoneAStepAlertIsTintedWithDarkAsAccent() {
    RuntimeEnvironment.setQualifiers("+night")
    assertEquals(0xFFF2B33D.toInt(), ringOne("wrap"))
  }

  @Test
  fun aStepAlertIsTintedWithTheAccentOfTheSavedPaletteAndMode() {
    // Catches: the builder still carrying the dark accent in Light (or one fixed color).
    RuntimeEnvironment.setQualifiers("+night") // the phone is dark: Light must not follow it
    for (id in listOf("b", "c", "a")) {
      for (mode in listOf("light", "dark")) {
        store.palette = id
        store.mode = mode
        assertEquals("palette $id, $mode", accent(id, mode), ringOne("step$id$mode"))
      }
    }
  }

  @Test
  fun withModeSystemAStepAlertIsTintedAsThePhoneIsSet() {
    store.palette = "b"
    store.mode = "system"
    RuntimeEnvironment.setQualifiers("+notnight")
    assertEquals(accent("b", "light"), ringOne("day"))
    RuntimeEnvironment.setQualifiers("+night")
    assertEquals(accent("b", "dark"), ringOne("night"))
  }
}
