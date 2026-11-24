package io.github.mecheng70.pitplanner.alarms

import android.media.AudioManager
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** T-105: the low alarm volume check at Start cook reads the alarm stream, the one step alerts ring on. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class AlarmVolumeTest {
  @Test
  fun readsTheAlarmStreamNotTheRingerOrMedia() {
    val ctx = RuntimeEnvironment.getApplication()
    val am = ctx.getSystemService(AudioManager::class.java)
    shadowOf(am).setStreamMaxVolume(16)
    am.setStreamVolume(AudioManager.STREAM_RING, 12, 0)
    am.setStreamVolume(AudioManager.STREAM_MUSIC, 9, 0)
    am.setStreamVolume(AudioManager.STREAM_ALARM, 4, 0)
    assertEquals(AlarmVolume(volume = 4, max = 16), AlarmVolume.read(ctx))
    am.setStreamVolume(AudioManager.STREAM_ALARM, 0, 0)
    assertEquals(0, AlarmVolume.read(ctx).volume)
  }

  @Test
  fun theBridgeShapeIsVolumeAndMax() {
    assertEquals(mapOf("volume" to 4, "max" to 16), AlarmVolume(4, 16).toMap())
  }
}
