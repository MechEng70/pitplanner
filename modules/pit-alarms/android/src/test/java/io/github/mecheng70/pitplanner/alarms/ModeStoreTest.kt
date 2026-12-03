package io.github.mecheng70.pitplanner.alarms

import android.content.Context
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/**
 * alpha.5: the saved Mode ("system", "light" or "dark"), kept beside the palette so the app reads it
 * synchronously at start and the native side follows it with the app dead (getMode / setMode in PitAlarmsModule).
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class ModeStoreTest : AlarmTestBase() {
  /** The preferences AlarmStore keeps, read and written directly (device-protected storage). */
  private val raw
    get() = context.createDeviceProtectedStorageContext().getSharedPreferences("pit_alarms", Context.MODE_PRIVATE)

  @Test
  fun nothingSavedReadsSystem() {
    assertEquals("system", store.mode)
  }

  @Test
  fun eachModeReadsBackAsSaved() {
    for (mode in listOf("light", "dark", "system")) {
      store.mode = mode
      assertEquals(mode, store.mode)
      assertEquals(mode, raw.getString("mode", null))
    }
  }

  @Test
  fun theChoiceSurvivesANewStoreOverTheSameStorage() {
    // Catches: the value held in memory only, or written with apply() and lost before the reload.
    AlarmStore(context).mode = "light"
    assertEquals("light", AlarmStore(context).mode)
  }

  @Test
  fun anUnknownSavedValueReadsSystem() {
    for (junk in listOf("z", "", "Light", " dark", "auto", "night")) {
      raw.edit().putString("mode", junk).commit()
      assertEquals("'$junk'", "system", store.mode)
    }
  }

  @Test
  fun writingAnUnknownValueStoresSystem() {
    store.mode = "dark"
    store.mode = "auto"
    assertEquals("system", raw.getString("mode", null))
    assertEquals("system", store.mode)
  }

  @Test
  fun theModeLeavesTheAlarmsAndThePaletteAlone() {
    // Catches: a mode write that clears or rewrites the alarm set, Quiet or the palette (and the reverse).
    val alarms = listOf(alarm("wrap", 1_000L, "wrap:b:p1"))
    store.alarms = alarms
    store.quietUntil = 5_000L
    store.palette = "b"
    store.mode = "light"
    assertEquals(alarms, store.alarms)
    assertEquals(5_000L, store.quietUntil)
    assertEquals("b", store.palette)
    store.palette = "c"
    assertEquals("light", store.mode)
  }

  @Test
  fun aNewAlarmSetOrTheEndOfACookKeepsTheMode() {
    // Catches: replaceAll or cancelAll clearing the whole store, the mode with it.
    store.mode = "light"
    AlarmScheduler.replaceAll(context, listOf(alarm("wrap", now() + min, "wrap:b:p1")))
    assertEquals("light", store.mode)
    AlarmScheduler.cancelAll(context)
    assertEquals("light", store.mode)
  }
}
