package io.github.mecheng70.pitplanner.billing

import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.android.billingclient.api.Purchase
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * Billing.kt keeps Play's response codes as its own plain numbers, so its rules run without the library.
 * This holds them to the library's: a new library version that moved a code fails here.
 */
class PlayCodeTest {
  @Suppress("DEPRECATION") // SERVICE_TIMEOUT: Play may still send it
  @Test
  fun theCodesAreTheLibrarys() {
    assertEquals(BillingResponseCode.SERVICE_TIMEOUT, PlayCode.SERVICE_TIMEOUT)
    assertEquals(BillingResponseCode.FEATURE_NOT_SUPPORTED, PlayCode.FEATURE_NOT_SUPPORTED)
    assertEquals(BillingResponseCode.SERVICE_DISCONNECTED, PlayCode.SERVICE_DISCONNECTED)
    assertEquals(BillingResponseCode.OK, PlayCode.OK)
    assertEquals(BillingResponseCode.USER_CANCELED, PlayCode.USER_CANCELED)
    assertEquals(BillingResponseCode.SERVICE_UNAVAILABLE, PlayCode.SERVICE_UNAVAILABLE)
    assertEquals(BillingResponseCode.BILLING_UNAVAILABLE, PlayCode.BILLING_UNAVAILABLE)
    assertEquals(BillingResponseCode.ITEM_UNAVAILABLE, PlayCode.ITEM_UNAVAILABLE)
    assertEquals(BillingResponseCode.DEVELOPER_ERROR, PlayCode.DEVELOPER_ERROR)
    assertEquals(BillingResponseCode.ERROR, PlayCode.ERROR)
    assertEquals(BillingResponseCode.ITEM_ALREADY_OWNED, PlayCode.ITEM_ALREADY_OWNED)
    assertEquals(BillingResponseCode.ITEM_NOT_OWNED, PlayCode.ITEM_NOT_OWNED)
    assertEquals(BillingResponseCode.NETWORK_ERROR, PlayCode.NETWORK_ERROR)
  }

  @Test
  fun thePurchaseStatesAreReadAsTheLibraryNumbersThem() {
    assertEquals(PurchaseState.PURCHASED, PurchaseState.of(Purchase.PurchaseState.PURCHASED))
    assertEquals(PurchaseState.PENDING, PurchaseState.of(Purchase.PurchaseState.PENDING))
    assertEquals(PurchaseState.OTHER, PurchaseState.of(Purchase.PurchaseState.UNSPECIFIED_STATE))
    assertEquals("a state Play adds later is not bought", PurchaseState.OTHER, PurchaseState.of(7))
  }
}
