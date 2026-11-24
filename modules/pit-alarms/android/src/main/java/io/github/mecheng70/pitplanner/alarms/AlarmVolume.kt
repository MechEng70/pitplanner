package io.github.mecheng70.pitplanner.alarms

import android.content.Context
import android.media.AudioManager

/**
 * The alarm volume (STREAM_ALARM), which step alerts ring at (T-105, decision B). The app warns at Start cook
 * when it is under half (T-105b); 0 is muted.
 */
data class AlarmVolume(val volume: Int, val max: Int) {
    /** The bridge shape: { volume, max }. */
    fun toMap(): Map<String, Int> = mapOf("volume" to volume, "max" to max)

    companion object {
        fun read(ctx: Context): AlarmVolume {
            val am = ctx.getSystemService(AudioManager::class.java)
            return AlarmVolume(am.getStreamVolume(AudioManager.STREAM_ALARM), am.getStreamMaxVolume(AudioManager.STREAM_ALARM))
        }
    }
}
