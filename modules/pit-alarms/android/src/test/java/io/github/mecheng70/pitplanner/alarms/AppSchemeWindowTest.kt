package io.github.mecheng70.pitplanner.alarms

import android.app.Activity
import android.graphics.drawable.ColorDrawable
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.view.WindowInsetsControllerCompat
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

/**
 * alpha.5: the window behind the first frame is the saved palette's `bg` in the scheme drawn (the six sets of
 * src/theme/palettes.ts), and the status and navigation bar icons are dark on a light scheme, light on a dark
 * one: when the activity is created, when the Mode or the palette is saved, and when JavaScript starts.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class AppSchemeWindowTest : AlarmTestBase() {
  private val palettes = listOf("a", "b", "c")
  private val schemes = listOf("light", "dark")

  private fun newActivity(): Activity = Robolectric.buildActivity(Activity::class.java).create().get()

  private fun background(activity: Activity): Int = (activity.window.decorView.background as ColorDrawable).color

  private fun bars(activity: Activity) = WindowInsetsControllerCompat(activity.window, activity.window.decorView)

  /** "light" when both bars have dark icons, "dark" when both have light ones, "mixed" otherwise. */
  private fun barIcons(activity: Activity): String = bars(activity).run {
    when {
      isAppearanceLightStatusBars && isAppearanceLightNavigationBars -> "light"
      !isAppearanceLightStatusBars && !isAppearanceLightNavigationBars -> "dark"
      else -> "mixed"
    }
  }

  /** The module's activity hooks, as ReactActivityDelegateWrapper calls them. */
  private fun hooks() = PitAlarmsPackage().createReactActivityLifecycleListeners(context)

  private fun phoneIs(scheme: String) = RuntimeEnvironment.setQualifiers(if (scheme == "dark") "+night" else "+notnight")

  private fun expected(palette: String, scheme: String): Int = paletteColorsInTheApp("bg").getValue(palette).getValue(scheme)

  @Test
  fun theBackgroundsAreTheSixSetsBackgrounds() {
    // Catches: a set's bg changed in the app but not here (or the reverse), or dark and light swapped.
    assertEquals(paletteColorsInTheApp("bg"), AppScheme.BG_ARGB)
    assertEquals(0xFF0E1012.toInt(), expected("a", "dark"))
    assertEquals(0xFFF4F5F7.toInt(), expected("a", "light"))
    assertEquals(0xFF0A0E14.toInt(), expected("b", "dark"))
    assertEquals(0xFFF3F6FA.toInt(), expected("b", "light"))
    assertEquals(0xFF0F1311.toInt(), expected("c", "dark"))
    assertEquals(0xFFF4F6F3.toInt(), expected("c", "light"))
  }

  @Test
  fun aNewActivityGetsTheBackgroundAndTheBarIconsOfEachOfTheSixSets() {
    // Catches: the theme's dark A behind the first frame of a B, C or Light start (alpha.4's blink).
    phoneIs("dark")
    for (palette in palettes) {
      for (scheme in schemes) {
        store.palette = palette
        store.mode = scheme
        val activity = newActivity()
        hooks().forEach { it.onCreate(activity, null) }
        assertEquals("$palette $scheme", expected(palette, scheme), background(activity))
        assertEquals("$palette $scheme", scheme, barIcons(activity))
      }
    }
  }

  @Test
  fun withModeSystemANewActivityIsAsThePhoneIsSet() {
    store.palette = "c"
    for (phone in schemes) {
      phoneIs(phone)
      val activity = newActivity()
      hooks().forEach { it.onCreate(activity, null) }
      assertEquals(phone, expected("c", phone), background(activity))
      assertEquals(phone, phone, barIcons(activity))
    }
  }

  @Test
  fun withNothingSavedOnADarkPhoneTheWindowIsDarkA() {
    phoneIs("dark")
    val activity = newActivity()
    hooks().forEach { it.onCreate(activity, null) }
    assertEquals(0xFF0E1012.toInt(), background(activity))
    assertEquals("dark", barIcons(activity))
  }

  @Test
  fun savingTheModeOrThePaletteChangesTheLiveWindow() {
    // What setMode and setPalette do after the store write, so the reload shows the new color behind it.
    phoneIs("dark")
    val activity = newActivity()
    hooks().forEach { it.onCreate(activity, null) }
    store.mode = "light"
    AppScheme.saved(context)
    assertEquals(expected("a", "light"), background(activity))
    assertEquals("light", barIcons(activity))
    store.palette = "b"
    AppScheme.saved(context)
    assertEquals(expected("b", "light"), background(activity))
    store.mode = "dark"
    AppScheme.saved(context)
    assertEquals(expected("b", "dark"), background(activity))
    assertEquals("dark", barIcons(activity))
  }

  @Test
  fun aSaveOffTheMainThreadChangesTheWindowOnIt() {
    // setMode runs on the JavaScript thread; a window belongs to the main thread.
    phoneIs("dark")
    val activity = newActivity()
    hooks().forEach { it.onCreate(activity, null) }
    store.mode = "light"
    Thread { AppScheme.saved(context) }.apply { start(); join() }
    assertEquals(expected("a", "dark"), background(activity))
    idleMain(0)
    assertEquals(expected("a", "light"), background(activity))
    assertEquals("light", barIcons(activity))
  }

  @Test
  fun aJavaScriptStartSetsTheWindowAgain() {
    // A reload: the theme reads the Mode, the palette and the phone now, and the window is set from the same.
    store.mode = "system"
    phoneIs("light")
    val activity = newActivity()
    hooks().forEach { it.onCreate(activity, null) }
    assertEquals(expected("a", "light"), background(activity))
    phoneIs("dark")
    store.palette = "c"
    AppScheme.jsStarted()
    assertEquals(expected("c", "dark"), background(activity))
    assertEquals("dark", barIcons(activity))
  }

  @Test
  fun aDestroyedActivityIsLeftAlone() {
    phoneIs("dark")
    val activity = newActivity()
    hooks().forEach { it.onCreate(activity, null) }
    hooks().forEach { it.onDestroy(activity) }
    store.mode = "light"
    AppScheme.saved(context)
    AppScheme.jsStarted()
    assertEquals(expected("a", "dark"), background(activity))
  }

  // Run on Android 13: from 15 on (edge to edge enforced) the window ignores a navigation bar color.
  @Test
  @Config(sdk = [33])
  @Suppress("DEPRECATION")
  fun belowAndroid10TheNavigationBarGetsItsOwnScrim() {
    // There the system draws no scrim behind a 3-button bar: light behind dark icons, dark behind light ones.
    val activity = newActivity()
    AppScheme.sdk = 28
    store.mode = "light"
    AppScheme.applyToWindow(activity)
    assertEquals(AppScheme.NAV_SCRIM_LIGHT, activity.window.navigationBarColor)
    store.mode = "dark"
    AppScheme.applyToWindow(activity)
    assertEquals(AppScheme.NAV_SCRIM_DARK, activity.window.navigationBarColor)
    // Below Android 8 the icons cannot be dark: the dark scrim in Light too.
    AppScheme.sdk = 25
    store.mode = "light"
    AppScheme.applyToWindow(activity)
    assertEquals(AppScheme.NAV_SCRIM_DARK, activity.window.navigationBarColor)
  }

  @Test
  @Config(sdk = [33])
  @Suppress("DEPRECATION")
  fun fromAndroid10TheNavigationBarsColorIsLeftAsItIs() {
    // Transparent (React Native's edge-to-edge setup); the system draws the scrim behind a 3-button bar.
    val activity = newActivity()
    activity.window.navigationBarColor = 0x00000000
    store.mode = "light"
    AppScheme.applyToWindow(activity)
    assertEquals(0x00000000, activity.window.navigationBarColor)
    assertEquals("light", barIcons(activity))
  }

  @Test
  fun onAndroid11AndLowerANewActivitySetsAppCompatsNightModeAgain() {
    // expo-system-ui sets AppCompat's night mode in the activity's onCreate, before this module's hook.
    AppScheme.sdk = 30
    store.mode = "dark"
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM)
    val activity = newActivity()
    hooks().forEach { it.onCreate(activity, null) }
    assertEquals(AppCompatDelegate.MODE_NIGHT_YES, AppCompatDelegate.getDefaultNightMode())
  }
}
