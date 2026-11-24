package io.github.mecheng70.pitplanner.alarms

/**
 * Which tone a step rings with (T-105). Pure: the phone's setting and the player start are passed in.
 *
 * On Jason's OnePlus (OxygenOS, Android 16) `settings get system alarm_alert` is null, so a player set to "the
 * default alarm" never started and steps made no sound (fault 1). The phone's alarm tone is used only when it
 * is set, the phone has been unlocked since boot (the tone file cannot be read before that; the APK can) and
 * its player actually starts. Otherwise the app's own two beeps (res/raw/alarm_beep.wav). The name of the
 * tone that started goes into the ring log (T-068).
 */
object Tone {
    const val SYSTEM = "system"
    const val BUNDLED = "bundled"
    const val NONE = "none"

    /**
     * `alarmAlert`: Settings.System.ALARM_ALERT, null or empty when not set. `start` starts that tone and
     * returns its player, or null when it would not start. Returns the tone that started and its player.
     */
    fun <P : Any> choose(alarmAlert: String?, unlocked: Boolean, start: (String) -> P?): Pair<String, P?> {
        if (!alarmAlert.isNullOrBlank() && unlocked) start(SYSTEM)?.let { return SYSTEM to it }
        start(BUNDLED)?.let { return BUNDLED to it }
        return NONE to null
    }
}
