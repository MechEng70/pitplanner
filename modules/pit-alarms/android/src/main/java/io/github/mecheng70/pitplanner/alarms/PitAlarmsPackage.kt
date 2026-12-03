// The module's start hooks for the theme (T-087). Expo autolinking finds this class (a *Package.kt that imports
// Package). At process start, MainApplication.onCreate calls its application listener through
// ApplicationLifecycleDispatcher.onApplicationCreate, before any JavaScript: it sets the saved Mode as the app's
// night mode. When the activity is created, its activity listener sets the window's background and the bar
// icons for the saved palette and Mode (AppScheme.kt).
package io.github.mecheng70.pitplanner.alarms

import android.app.Activity
import android.app.Application
import android.content.Context
import android.os.Bundle
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

class PitAlarmsPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(
      object : ApplicationLifecycleListener {
        override fun onCreate(application: Application) {
          // The saved Mode as the app's night mode, before any activity exists (AppScheme.kt).
          AppScheme.applyNightMode(application)
        }
      },
    )

  // The activity's hooks. ReactActivityDelegateWrapper calls them in onCreate, in the order of Expo's package
  // list, where this module comes after expo-modules-core (React Native's edge-to-edge setup, which sets the
  // navigation bar from the configuration) and expo-system-ui (which sets AppCompat's night mode): the window
  // and the bars set here are the ones that stay. Before the first frame and before any JavaScript.
  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(
      object : ReactActivityLifecycleListener {
        override fun onCreate(activity: Activity, savedInstanceState: Bundle?) = AppScheme.activityCreated(activity)

        override fun onDestroy(activity: Activity) = AppScheme.activityDestroyed(activity)
      },
    )
}
