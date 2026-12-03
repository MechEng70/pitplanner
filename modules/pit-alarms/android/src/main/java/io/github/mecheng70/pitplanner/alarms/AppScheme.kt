package io.github.mecheng70.pitplanner.alarms

import android.app.Activity
import android.app.UiModeManager
import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.view.WindowInsetsControllerCompat
import java.lang.ref.WeakReference

/**
 * Light and dark on the native side (alpha.5; Jason, 2026-12-03). The setting is Colors (a, b, c) x Mode
 * (system, light, dark); AlarmStore keeps both. What is drawn is the RESOLVED scheme: Light and Dark as saved,
 * System as the phone has it. Everything native that has a color follows it:
 *  - the app's night mode, so Android's own widgets match (date and time pickers, dialogs, the text selection
 *    toolbar) and, on Android 12 and up, the splash screen: applyNightMode, at process start and at each save;
 *  - the window's background, the saved palette's `bg` of the scheme, so a start or a reload shows the right
 *    color behind the first frame, and the status and navigation bar icons: applyToWindow, when the activity
 *    is created, at each save and at each JavaScript start;
 *  - the alert's accent (Notifications).
 * The JavaScript side reads the same two saved values and the same phone setting when it starts (src/theme).
 */
object AppScheme {
    const val SYSTEM = "system"
    const val LIGHT = "light"
    const val DARK = "dark"

    /** The Android version. A variable so the tests can run the branches for Android 11 and lower. */
    internal var sdk: Int = Build.VERSION.SDK_INT

    /**
     * Each set's `bg` (ARGB), by palette and scheme. Each must equal that set's `bg` in src/theme/palettes.ts
     * (AppSchemeWindowTest reads that file and checks).
     */
    internal val BG_ARGB: Map<String, Map<String, Int>> = mapOf(
        "a" to mapOf(DARK to 0xFF0E1012.toInt(), LIGHT to 0xFFF4F5F7.toInt()),
        "b" to mapOf(DARK to 0xFF0A0E14.toInt(), LIGHT to 0xFFF3F6FA.toInt()),
        "c" to mapOf(DARK to 0xFF0F1311.toInt(), LIGHT to 0xFFF4F6F3.toInt()),
    )

    // What React Native puts behind a 3-button navigation bar below Android 10 (WindowUtil.kt), where the
    // system adds no scrim of its own.
    internal const val NAV_SCRIM_LIGHT = 0xE6FFFFFF.toInt()
    internal const val NAV_SCRIM_DARK = 0x801B1B1B.toInt()

    /** How long a dropped override may still show in the configuration: the system delivers the change in a few ms. */
    internal const val SETTLE_MS = 1_000L

    /** Android 12 and up: this process asked the system to force Light or Dark. */
    @Volatile
    private var forced = false

    /** Android 12 and up: until this instant (Clock.elapsed) a just dropped override may still be in the configuration. */
    @Volatile
    private var settlingUntil = 0L

    /** The app's one activity while it exists (the module cannot name MainActivity). */
    @Volatile
    private var activity: WeakReference<Activity>? = null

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

    /**
     * True while the app's own night mode may show in the process configuration (Android 12 and up): a Mode is
     * forced, or it was until a moment ago and the configuration without it may not have arrived yet.
     */
    private fun overridden(context: Context): Boolean =
        AlarmStore(context).mode != SYSTEM || Clock.elapsed() < settlingUntil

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

    // ---- the app's night mode ----

    /**
     * Makes the app's night mode the saved Mode's: Light never night, Dark always, System as the phone.
     *
     * Android 12 and up: UiModeManager.setApplicationNightMode. The system keeps it for the app and applies it
     * to the process's configuration from its start and to the splash screen. MODE_NIGHT_AUTO there means "no
     * override" (UiModeManagerService turns it into UI_MODE_NIGHT_UNDEFINED), which is System.
     *
     * Android 11 and lower: AppCompatDelegate.setDefaultNightMode, which lasts for the process, so it is set at
     * each process start, and again when the activity is created because expo-system-ui sets its own there.
     * The splash screen there is drawn by the system as the phone is set, whatever the Mode.
     *
     * MainActivity handles `uiMode` itself, so it is not recreated: the change reaches it as
     * onConfigurationChanged (React Native's Appearance reports it), and the window is updated by hand below.
     * Never throws: this runs at every process start, an alarm's too.
     */
    fun applyNightMode(context: Context) {
        runCatching {
            val mode = AlarmStore(context).mode
            if (sdk >= 31 && Build.VERSION.SDK_INT >= 31) {
                if (mode == SYSTEM && forced) settlingUntil = Clock.elapsed() + SETTLE_MS
                forced = mode != SYSTEM
                context.getSystemService(UiModeManager::class.java)?.setApplicationNightMode(
                    when (mode) {
                        LIGHT -> UiModeManager.MODE_NIGHT_NO
                        DARK -> UiModeManager.MODE_NIGHT_YES
                        else -> UiModeManager.MODE_NIGHT_AUTO
                    },
                )
            } else {
                val night = when (mode) {
                    LIGHT -> AppCompatDelegate.MODE_NIGHT_NO
                    DARK -> AppCompatDelegate.MODE_NIGHT_YES
                    else -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
                }
                // It changes the live activity's resources: main thread only.
                onMain { AppCompatDelegate.setDefaultNightMode(night) }
            }
        }
    }

    // ---- the window ----

    /** The saved palette's `bg` in the scheme drawn now. */
    fun background(context: Context): Int =
        BG_ARGB[AlarmStore(context).palette]?.get(resolved(context)) ?: BG_ARGB.getValue("a").getValue(DARK)

    /**
     * The window's background and the bar icons for the saved palette and the scheme drawn now. Main thread.
     * Dark icons on a light scheme, light icons on a dark one, for the status bar and the navigation bar.
     * The app is edge to edge with transparent bars: behind a 3-button navigation bar Android 10 and up draws
     * its own scrim, light or dark by the same flag (React Native leaves isNavigationBarContrastEnforced on);
     * below Android 10 the scrim is the bar's color, set here. The gesture bar has no scrim and follows the flag.
     */
    fun applyToWindow(activity: Activity) {
        runCatching {
            val window = activity.window ?: return
            val light = resolved(activity) == LIGHT
            window.setBackgroundDrawable(ColorDrawable(background(activity)))
            WindowInsetsControllerCompat(window, window.decorView).apply {
                isAppearanceLightStatusBars = light
                isAppearanceLightNavigationBars = light
            }
            // Below Android 8 the navigation bar's icons are always light: keep the dark scrim there.
            @Suppress("DEPRECATION")
            if (sdk < 29) window.navigationBarColor = if (light && sdk >= 26) NAV_SCRIM_LIGHT else NAV_SCRIM_DARK
        }
    }

    /** The activity is being created (PitAlarmsPackage), after expo-system-ui and React Native's edge-to-edge setup. */
    fun activityCreated(created: Activity) {
        activity = WeakReference(created)
        if (sdk < 31) applyNightMode(created)
        applyToWindow(created)
    }

    fun activityDestroyed(destroyed: Activity) {
        if (activity?.get() === destroyed) activity = null
    }

    /**
     * The Mode or the palette was just saved (setMode, setPalette): the app reloads its JavaScript next. The
     * night mode first, then the window, so the reload shows the new background behind its first frame.
     */
    fun saved(context: Context) {
        applyNightMode(context)
        applyToLiveWindow()
    }

    /**
     * JavaScript is starting (the module's OnCreate: the first start and every reload). The theme reads the
     * Mode, the palette and the phone's setting now; the window is set from the same three once more, in case
     * the phone's setting was not yet known at the save (the configuration without a dropped override arrives
     * a moment later).
     */
    fun jsStarted() = applyToLiveWindow()

    private fun applyToLiveWindow() = onMain { activity?.get()?.let(::applyToWindow) }

    private fun onMain(work: () -> Unit) {
        if (Looper.myLooper() == Looper.getMainLooper()) work() else Handler(Looper.getMainLooper()).post(work)
    }

    /** Tests only: forget what this process did. */
    internal fun reset() {
        sdk = Build.VERSION.SDK_INT
        forced = false
        settlingUntil = 0L
        activity = null
    }
}
