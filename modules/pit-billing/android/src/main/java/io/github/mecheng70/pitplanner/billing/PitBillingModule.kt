package io.github.mecheng70.pitplanner.billing

import android.os.Handler
import android.os.Looper
import android.util.Log
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * JS bridge for Google Play Billing (modules/pit-billing/src/index.ts): the price of the one product, buying
 * it, what the Google account owns, and an event when a purchase changes outside a buy(). This class only
 * passes calls through: the rules are in Billing.kt, the Play Billing Library is behind PlayStore.kt.
 *
 * Nothing is stored and nothing is sent anywhere by this module. No function rejects: a phone without the
 * Play Store gets null / "unavailable" / "unknown".
 */
class PitBillingModule : Module() {
  private val lock = Any()
  private var store: PlayStore? = null
  private var billing: Billing? = null

  override fun definition() = ModuleDefinition {
    Name(MODULE_NAME)
    Events(EVENT_CHANGED)

    OnDestroy { close() }

    /** Play's formatted price of the product ("$4.99"), or null. */
    AsyncFunction("getPrice") { promise: Promise ->
      val rules = billing() ?: return@AsyncFunction promise.resolve(null)
      rules.price { promise.resolve(it) }
    }

    /** Play's purchase sheet, from the current activity: purchased, pending, canceled, unavailable or error. */
    AsyncFunction("buy") { promise: Promise ->
      val rules = billing() ?: return@AsyncFunction promise.resolve(Billing.UNAVAILABLE)
      rules.buy { promise.resolve(it) }
    }

    /** What the Google account owns now: owned, pending, none or unknown. */
    AsyncFunction("owned") { promise: Promise ->
      val rules = billing() ?: return@AsyncFunction promise.resolve(Billing.UNKNOWN)
      rules.owned { promise.resolve(it) }
    }
  }

  /**
   * Made at the first call, not when the app starts, and connected by that call. Null when there is no
   * context or the library cannot be set up: the caller then answers as for "no Play Store".
   */
  private fun billing(): Billing? = synchronized(lock) {
    billing?.let { return@synchronized it }
    val context = appContext.reactContext ?: return@synchronized null
    try {
      var rules: Billing? = null
      val play = PlayStore(context, { appContext.currentActivity }) { code, purchases ->
        rules?.onPurchasesUpdated(code, purchases)
      }
      // Logged: the call, the result and Play's response code. Never a purchase token or an order id.
      val made = Billing(
        play,
        onChange = ::changed,
        log = { Log.i(TAG, it) },
        // The time limit of the first connection (Billing.CONNECT_TIMEOUT_MS).
        later = { ms, run -> Handler(Looper.getMainLooper()).postDelayed({ run() }, ms) },
      )
      rules = made
      store = play
      billing = made
      made
    } catch (_: Exception) {
      null
    }
  }

  /** A purchase changed outside a buy(): JS asks owned() again. */
  private fun changed() {
    runCatching { sendEvent(EVENT_CHANGED) }
  }

  private fun close() = synchronized(lock) {
    store?.close()
    store = null
    billing = null
  }

  companion object {
    const val MODULE_NAME = "PitBilling"
    const val EVENT_CHANGED = "purchasesChanged"
    private const val TAG = "PitBilling"
  }
}
