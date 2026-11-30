package io.github.mecheng70.pitplanner.billing

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Google Play through the Play Billing Library 9.1.0 (android/build.gradle has the version and the day it was
 * read). The only file that touches the library; the rules are in Billing.kt. No network code of our own:
 * the library talks to the Play Store app on the phone.
 *
 * Every call answers with Play's response code and never throws: a phone without the Play Store answers
 * BILLING_UNAVAILABLE from the library, and anything the library throws is answered as ERROR.
 *
 * @param activity the activity Play's purchase sheet opens from, when there is one.
 * @param onUpdate Play's purchases listener (Billing.onPurchasesUpdated).
 */
class PlayStore(
  context: Context,
  private val activity: () -> Activity?,
  onUpdate: (code: Int, purchases: List<PlayPurchase>) -> Unit,
) : PlayBilling {
  private val client: BillingClient = BillingClient.newBuilder(context)
    .setListener { result, purchases -> onUpdate(result.responseCode, purchases.orEmpty().map(::plain)) }
    // Pending purchases (a payment that takes time) for one-time products: the library needs this said.
    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
    // After the first connection the library reconnects by itself at the next call.
    .enableAutoServiceReconnection()
    .build()

  override fun startConnection(done: (code: Int) -> Unit) {
    val once = Once()
    try {
      client.startConnection(object : BillingClientStateListener {
        override fun onBillingSetupFinished(result: BillingResult) {
          if (once.first()) done(result.responseCode)
        }

        // Nothing to do: the library reconnects at the next call (enableAutoServiceReconnection), and a call
        // it cannot serve answers SERVICE_DISCONNECTED.
        override fun onBillingServiceDisconnected() = Unit
      })
    } catch (_: Exception) {
      if (once.first()) done(PlayCode.ERROR)
    }
  }

  override fun queryProduct(id: String, done: (code: Int, product: PlayProduct?) -> Unit) {
    val once = Once()
    try {
      val wanted = QueryProductDetailsParams.Product.newBuilder()
        .setProductId(id)
        .setProductType(BillingClient.ProductType.INAPP)
        .build()
      val params = QueryProductDetailsParams.newBuilder().setProductList(listOf(wanted)).build()
      client.queryProductDetailsAsync(params) { result, found ->
        // A product Play does not know, or offers to nobody here, is in unfetchedProductList, not in this list.
        val details = found.productDetailsList.firstOrNull { it.productId == id }
        // The offer of the purchase option marked backwards compatible: the one a plain one-time product has.
        val price = details?.oneTimePurchaseOfferDetails?.formattedPrice
        if (once.first()) done(result.responseCode, details?.let { PlayProduct(it.productId, price, it) })
      }
    } catch (_: Exception) {
      if (once.first()) done(PlayCode.ERROR, null)
    }
  }

  override fun launch(product: PlayProduct, done: (code: Int) -> Unit) {
    val details = product.handle as? ProductDetails
    val from = activity()
    if (details == null || from == null) return done(PlayCode.ERROR)
    // launchBillingFlow must be called on the main thread.
    from.runOnUiThread {
      val once = Once()
      try {
        // setProductDetails takes the offer token of a one-time product from the details itself.
        val item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details).build()
        val params = BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(item)).build()
        val code = client.launchBillingFlow(from, params).responseCode
        if (once.first()) done(code)
      } catch (_: Exception) {
        if (once.first()) done(PlayCode.ERROR)
      }
    }
  }

  override fun queryPurchases(done: (code: Int, purchases: List<PlayPurchase>) -> Unit) {
    val once = Once()
    try {
      val params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()
      client.queryPurchasesAsync(params) { result, purchases ->
        if (once.first()) done(result.responseCode, purchases.map(::plain))
      }
    } catch (_: Exception) {
      if (once.first()) done(PlayCode.ERROR, emptyList())
    }
  }

  override fun acknowledge(token: String, done: (code: Int) -> Unit) {
    val once = Once()
    try {
      val params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build()
      client.acknowledgePurchase(params) { result -> if (once.first()) done(result.responseCode) }
    } catch (_: Exception) {
      if (once.first()) done(PlayCode.ERROR)
    }
  }

  /** The module is going away (a reload in the dev build): a closed client cannot be used again. */
  fun close() {
    try {
      client.endConnection()
    } catch (_: Exception) {
      // Already closed or never connected.
    }
  }

  /**
   * One answer per call: Play's callback and the catch around the call must never both answer (a callback
   * that ran inside the call and then threw would otherwise be answered a second time as ERROR).
   */
  private class Once {
    private val used = AtomicBoolean(false)
    fun first() = used.compareAndSet(false, true)
  }

  private companion object {
    /** What Billing needs of a purchase, and nothing else: no order id, no signature, no account. */
    fun plain(purchase: Purchase) = PlayPurchase(
      products = purchase.products,
      state = PurchaseState.of(purchase.purchaseState),
      acknowledged = purchase.isAcknowledged,
      token = purchase.purchaseToken,
    )
  }
}
