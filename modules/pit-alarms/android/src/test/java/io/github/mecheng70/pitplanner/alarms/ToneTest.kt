package io.github.mecheng70.pitplanner.alarms

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * T-105, fault 1: on Jason's OnePlus `settings get system alarm_alert` is null, so a player set to the phone's
 * alarm tone never started and a step made no sound. The tone choice is pure: the phone's tone only when it
 * is set, readable and its player starts; the bundled two-beep tone otherwise.
 */
class ToneTest {
  /** A fake player start: records what was tried, and starts only the tones in `works`. */
  private class Starts(vararg works: String) {
    val works = works.toSet()
    val tried = mutableListOf<String>()
    fun start(tone: String): String? {
      tried += tone
      return if (tone in works) "player:$tone" else null
    }
  }

  @Test
  fun noAlarmToneSetGivesTheBundledTone() {
    val s = Starts(Tone.SYSTEM, Tone.BUNDLED)
    assertEquals(Tone.BUNDLED to "player:bundled", Tone.choose(null, unlocked = true, start = s::start))
    // The phone's tone is not even tried: there is none.
    assertEquals(listOf(Tone.BUNDLED), s.tried)
  }

  @Test
  fun anEmptyAlarmToneCountsAsNotSet() {
    val s = Starts(Tone.SYSTEM, Tone.BUNDLED)
    assertEquals(Tone.BUNDLED, Tone.choose("", unlocked = true, start = s::start).first)
    assertEquals(listOf(Tone.BUNDLED), s.tried)
  }

  @Test
  fun anAlarmToneThatIsSetButWillNotPlayGivesTheBundledTone() {
    val s = Starts(Tone.BUNDLED)
    assertEquals(Tone.BUNDLED to "player:bundled", Tone.choose("content://media/internal/audio/media/7", unlocked = true, start = s::start))
    assertEquals(listOf(Tone.SYSTEM, Tone.BUNDLED), s.tried)
  }

  @Test
  fun anAlarmToneThatIsSetAndStartsIsUsed() {
    val s = Starts(Tone.SYSTEM, Tone.BUNDLED)
    assertEquals(Tone.SYSTEM to "player:system", Tone.choose("content://media/internal/audio/media/7", unlocked = true, start = s::start))
    assertEquals(listOf(Tone.SYSTEM), s.tried)
  }

  @Test
  fun beforeTheFirstUnlockOnlyTheBundledToneIsTried() {
    // The phone's tone lives in storage that cannot be read until the first unlock; the APK can.
    val s = Starts(Tone.SYSTEM, Tone.BUNDLED)
    assertEquals(Tone.BUNDLED, Tone.choose("content://media/internal/audio/media/7", unlocked = false, start = s::start).first)
    assertEquals(listOf(Tone.BUNDLED), s.tried)
  }

  @Test
  fun whenNothingStartsTheToneIsNone() {
    val s = Starts()
    assertEquals(Tone.NONE to null, Tone.choose("content://media/internal/audio/media/7", unlocked = true, start = s::start))
    assertEquals(listOf(Tone.SYSTEM, Tone.BUNDLED), s.tried)
  }
}
