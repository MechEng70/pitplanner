package io.github.mecheng70.pitplanner.alarms

import android.content.Context
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/**
 * T-087: the saved color palette ("a", "b" or "c"), kept beside the alarms so the app reads it synchronously
 * at start and the alert's accent follows it with the app dead (getPalette / setPalette in PitAlarmsModule).
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class PaletteStoreTest : AlarmTestBase() {
  /** The preferences AlarmStore keeps, read and written directly (device-protected storage). */
  private val raw
    get() = context.createDeviceProtectedStorageContext().getSharedPreferences("pit_alarms", Context.MODE_PRIVATE)

  @Test
  fun nothingSavedReadsA() {
    assertEquals("a", store.palette)
  }

  @Test
  fun eachPaletteReadsBackAsSaved() {
    for (id in listOf("b", "c", "a")) {
      store.palette = id
      assertEquals(id, store.palette)
      assertEquals(id, raw.getString("palette", null))
    }
  }

  @Test
  fun theChoiceSurvivesANewStoreOverTheSameStorage() {
    // Catches: the value held in memory only, or written with apply() and lost before the reload.
    AlarmStore(context).palette = "c"
    assertEquals("c", AlarmStore(context).palette)
  }

  @Test
  fun anUnknownSavedValueReadsA() {
    for (junk in listOf("z", "", "B", " b", "palette-b")) {
      raw.edit().putString("palette", junk).commit()
      assertEquals("'$junk'", "a", store.palette)
    }
  }

  @Test
  fun writingAnUnknownValueStoresA() {
    store.palette = "b"
    store.palette = "z"
    assertEquals("a", raw.getString("palette", null))
    assertEquals("a", store.palette)
  }

  @Test
  fun thePaletteLeavesTheAlarmsAlone() {
    // Catches: a palette write that clears or rewrites the alarm set or Quiet.
    val alarms = listOf(alarm("wrap", 1_000L, "wrap:b:p1"))
    store.alarms = alarms
    store.quietUntil = 5_000L
    store.palette = "b"
    assertEquals(alarms, store.alarms)
    assertEquals(5_000L, store.quietUntil)
  }

  @Test
  fun aNewAlarmSetOrTheEndOfACookKeepsThePalette() {
    // Catches: replaceAll or cancelAll clearing the whole store, palette with it.
    store.palette = "c"
    AlarmScheduler.replaceAll(context, listOf(alarm("wrap", now() + min, "wrap:b:p1")))
    assertEquals("c", store.palette)
    AlarmScheduler.cancelAll(context)
    assertEquals("c", store.palette)
  }
}
