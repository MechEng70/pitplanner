package io.github.mecheng70.pitplanner.alarms

import android.app.UiModeManager
import android.content.Context
import android.os.PowerManager
import androidx.appcompat.app.AppCompatDelegate
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/**
 * alpha.5: the resolved scheme (Light and Dark as saved, System as the phone has it) and the phone's own
 * setting, which must not be the night mode the app forces on itself (getPhoneScheme in PitAlarmsModule).
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class AppSchemeTest : AlarmTestBase() {
  private val uiModeManager get() = context.getSystemService(UiModeManager::class.java)

  /** The night mode the system holds for this app (UiModeManager.setApplicationNightMode, Android 12+). */
  private fun systemNightModeForTheApp(): Int = shadowOf(uiModeManager).applicationNightMode

  /** The configuration this process has: the phone's, or on Android 12+ the app's own override when it holds one. */
  private fun configurationIs(scheme: String) =
    RuntimeEnvironment.setQualifiers(if (scheme == "dark") "+night" else "+notnight")

  /** The phone's dark theme setting (Settings, Display). */
  private fun phoneSettingIs(nightMode: Int) {
    shadowOf(RuntimeEnvironment.getApplication()).grantPermissions("android.permission.MODIFY_DAY_NIGHT_MODE")
    context.getSystemService(UiModeManager::class.java).nightMode = nightMode
    assertEquals(nightMode, context.getSystemService(UiModeManager::class.java).nightMode)
  }

  private fun batterySaver(on: Boolean) =
    shadowOf(context.getSystemService(Context.POWER_SERVICE) as PowerManager).setIsPowerSaveMode(on)

  @Test
  fun lightAndDarkAreThemselvesAndSystemIsThePhone() {
    for (phone in listOf("light", "dark")) {
      assertEquals("light", AppScheme.resolve("light", phone))
      assertEquals("dark", AppScheme.resolve("dark", phone))
      assertEquals(phone, AppScheme.resolve("system", phone))
      // AlarmStore never hands out anything else; if something did, it is System.
      assertEquals(phone, AppScheme.resolve("auto", phone))
    }
  }

  @Test
  fun theResolvedSchemeForEachModeAndPhoneSetting() {
    // Mode System: the app holds no override, so the configuration is the phone's.
    for (phone in listOf("light", "dark")) {
      store.mode = "system"
      configurationIs(phone)
      assertEquals("system on a $phone phone", phone, AppScheme.resolved(context))
      for (mode in listOf("light", "dark")) {
        store.mode = mode
        assertEquals("$mode on a $phone phone", mode, AppScheme.resolved(context))
      }
    }
  }

  @Test
  fun withModeSystemThePhoneSchemeIsTheConfiguration() {
    // Catches: asking UiModeManager when nothing is forced. Its answer is the setting, not the state: with
    // Battery Saver or a schedule the phone is dark while the setting says Light or Auto.
    store.mode = "system"
    phoneSettingIs(UiModeManager.MODE_NIGHT_NO)
    configurationIs("dark")
    assertEquals("dark", AppScheme.phone(context))
    phoneSettingIs(UiModeManager.MODE_NIGHT_YES)
    configurationIs("light")
    assertEquals("light", AppScheme.phone(context))
  }

  @Test
  fun aForcedModeDoesNotChangeThePhoneSchemeOnAndroid12AndUp() {
    // Catches: reading the configuration while the app forces a scheme. On Android 12+ that configuration is
    // the app's own override, so Light would read back as a light phone and System could never get out of it.
    phoneSettingIs(UiModeManager.MODE_NIGHT_YES)
    store.mode = "light"
    configurationIs("light") // what setApplicationNightMode(MODE_NIGHT_NO) makes of this process
    assertEquals("dark", AppScheme.phone(context))

    phoneSettingIs(UiModeManager.MODE_NIGHT_NO)
    store.mode = "dark"
    configurationIs("dark")
    assertEquals("light", AppScheme.phone(context))
  }

  @Test
  fun whileForcedAPhoneThatIsNotFixedReadsAsTheConfiguration() {
    // A schedule (Auto, Custom) or Battery Saver decides the phone's state and the app cannot ask for it.
    store.mode = "dark"
    configurationIs("dark")
    for (setting in listOf(UiModeManager.MODE_NIGHT_AUTO, UiModeManager.MODE_NIGHT_CUSTOM)) {
      phoneSettingIs(setting)
      assertEquals("setting $setting", "dark", AppScheme.phone(context))
    }
    // Battery Saver turns dark on while the setting stays Light: Light is not to be trusted then.
    phoneSettingIs(UiModeManager.MODE_NIGHT_NO)
    batterySaver(true)
    assertEquals("dark", AppScheme.phone(context))
    batterySaver(false)
    assertEquals("light", AppScheme.phone(context))
  }

  @Test
  fun onAndroid11AndLowerThePhoneSchemeIsAlwaysTheSystemConfiguration() {
    // There the app's night mode is AppCompat's: it changes the activity's resources, not the system's.
    AppScheme.sdk = 30
    phoneSettingIs(UiModeManager.MODE_NIGHT_YES)
    for (mode in listOf("system", "light", "dark")) {
      store.mode = mode
      configurationIs("light")
      assertEquals(mode, "light", AppScheme.phone(context))
      configurationIs("dark")
      assertEquals(mode, "dark", AppScheme.phone(context))
    }
  }

  // ---- the app's night mode ----

  @Test
  fun onAndroid12AndUpTheSystemHoldsTheNightModeOfTheSavedMode() {
    // Catches: a Mode that leaves Android's own widgets (date picker, dialogs) and the splash in the other
    // scheme. Auto is how the system is told "no override": System.
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM)
    for ((mode, night) in listOf(
      "light" to UiModeManager.MODE_NIGHT_NO,
      "dark" to UiModeManager.MODE_NIGHT_YES,
      "system" to UiModeManager.MODE_NIGHT_AUTO,
    )) {
      store.mode = mode
      AppScheme.applyNightMode(context)
      assertEquals(mode, night, systemNightModeForTheApp())
    }
    // AppCompat's own night mode is left alone there (expo-system-ui sets it to follow the system).
    assertEquals(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM, AppCompatDelegate.getDefaultNightMode())
  }

  @Test
  fun onAndroid11AndLowerAppCompatHoldsTheNightModeOfTheSavedMode() {
    store.mode = "dark"
    AppScheme.applyNightMode(context) // as Android 12+: the system's is now Dark, and must stay as it is below
    AppScheme.sdk = 30
    for ((mode, night) in listOf(
      "light" to AppCompatDelegate.MODE_NIGHT_NO,
      "dark" to AppCompatDelegate.MODE_NIGHT_YES,
      "system" to AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM,
    )) {
      store.mode = mode
      AppScheme.applyNightMode(context)
      assertEquals(mode, night, AppCompatDelegate.getDefaultNightMode())
    }
    assertEquals(UiModeManager.MODE_NIGHT_YES, systemNightModeForTheApp())
  }

  @Test
  fun onAndroid11AndLowerANightModeSavedOffTheMainThreadIsSetOnIt() {
    // setMode runs on the JavaScript thread; AppCompat changes the live activity's resources.
    AppScheme.sdk = 30
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM)
    store.mode = "light"
    Thread { AppScheme.saved(context) }.apply { start(); join() }
    assertEquals(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM, AppCompatDelegate.getDefaultNightMode())
    idleMain(0)
    assertEquals(AppCompatDelegate.MODE_NIGHT_NO, AppCompatDelegate.getDefaultNightMode())
  }

  @Test
  fun theSavedModeIsAppliedAtProcessStart() {
    // The module's app start hook (PitAlarmsPackage), before any activity or JavaScript.
    val app = RuntimeEnvironment.getApplication()
    fun start() = PitAlarmsPackage().createApplicationLifecycleListeners(context).forEach { it.onCreate(app) }
    store.mode = "light"
    start()
    assertEquals(UiModeManager.MODE_NIGHT_NO, systemNightModeForTheApp())
    store.mode = "system"
    start()
    assertEquals(UiModeManager.MODE_NIGHT_AUTO, systemNightModeForTheApp())
    AppScheme.sdk = 30
    store.mode = "dark"
    start()
    assertEquals(AppCompatDelegate.MODE_NIGHT_YES, AppCompatDelegate.getDefaultNightMode())
  }

  @Test
  fun rightAfterAForcedModeIsDroppedTheOldConfigurationIsNotTakenForThePhone() {
    // Light on a phone fixed to Dark, then System: the configuration without the override arrives a moment
    // later. Catches: System resolving to the light the app itself had just forced.
    phoneSettingIs(UiModeManager.MODE_NIGHT_YES)
    store.mode = "light"
    AppScheme.applyNightMode(context)
    configurationIs("light")
    store.mode = "system"
    AppScheme.applyNightMode(context)
    assertEquals("dark", AppScheme.phone(context))
    assertEquals("dark", AppScheme.resolved(context))
    // The system delivers it: from then on the configuration is the phone's again, whatever the setting says.
    configurationIs("dark")
    advance(AppScheme.SETTLE_MS)
    assertEquals("dark", AppScheme.phone(context))
    phoneSettingIs(UiModeManager.MODE_NIGHT_NO)
    assertEquals("dark", AppScheme.phone(context))
  }
}
