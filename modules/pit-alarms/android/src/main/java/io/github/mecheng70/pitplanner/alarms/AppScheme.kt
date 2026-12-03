package io.github.mecheng70.pitplanner.alarms

import android.app.UiModeManager
import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import android.os.Build
import android.os.PowerManager

/**
 * Light and dark on the native side (alpha.5; Jason, 2026-12-03). The setting is Colors (a, b, c) x Mode
 * (system, light, dark); AlarmStore keeps both. What is drawn is the RESOLVED scheme: Light and Dark as saved,
 * System as the phone has it.
 */
object AppScheme {
    const val SYSTEM = "system"
    const val LIGHT = "light"
    const val DARK = "dark"

    /** The Android version. A variable so the tests can run the branches for Android 11 and lower. */
    internal var sdk: Int = Build.VERSION.SDK_INT

    /** What a Mode draws: Light and Dark are themselves, System (and anything else) is the phone's setting. */
    fun resolve(mode: String, phone: String): String = if (mode == LIGHT || mode == DARK) mode else phone

    /** The scheme to draw now: the saved Mode, with System resolved by the phone. */
    fun resolved(context: Context): String = resolve(AlarmStore(context).mode, phone(context))

    /**
     * The phone's own light or dark setting: what System resolves to, not the night mode the app forces on
     * itself.
     *
     * Android 11 and lower: the system Resources' configuration. The app's night mode there is AppCompat's,
     * which changes the activity's resources only.
     *
     * Android 12 and up: the app's night mode is the system's per-app one (UiModeManager.setApplicationNightMode),
     * and the system puts it into the process configuration, system Resources included (AOSP: the package's
     * night mode is applied to its WindowProcessController, and ResourcesManager.applyConfigurationToResources
     * passes that configuration to Resources.updateSystemConfiguration). So the configuration is the phone's
     * only while the Mode is System (the app then holds no override). While Light or Dark is forced, the
     * phone's setting is asked from UiModeManager.getNightMode(): Dark or Light when the phone is fixed to one.
     * With a scheduled dark theme, or with Battery Saver on (it turns dark on while the setting stays Light),
     * the phone's state now cannot be known from inside the app: it then reads as the configuration, which is
     * the app's own forced scheme. Nothing is resolved from that answer, because the Mode is not System.
     */
    fun phone(context: Context): String {
        val shown = schemeOf(Resources.getSystem().configuration)
        if (sdk < 31 || !overridden(context)) return shown
        return fixedPhoneSetting(context) ?: shown
    }

    /** True while the app's own night mode may show in the process configuration (Android 12 and up). */
    private fun overridden(context: Context): Boolean = AlarmStore(context).mode != SYSTEM

    /** The phone's dark theme setting when it is fixed and nothing else decides it; null when it is not. */
    private fun fixedPhoneSetting(context: Context): String? = runCatching {
        when (context.getSystemService(UiModeManager::class.java)?.nightMode) {
            UiModeManager.MODE_NIGHT_YES -> DARK
            UiModeManager.MODE_NIGHT_NO ->
                if (context.getSystemService(PowerManager::class.java)?.isPowerSaveMode == true) null else LIGHT
            else -> null
        }
    }.getOrNull()

    private fun schemeOf(config: Configuration): String =
        if (config.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES) DARK else LIGHT
}
