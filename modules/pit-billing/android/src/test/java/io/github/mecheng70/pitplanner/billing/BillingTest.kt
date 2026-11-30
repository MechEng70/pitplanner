package io.github.mecheng70.pitplanner.billing

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The purchase rules of pit-billing, against a fake Google Play. Plain JUnit: no Android class is touched. */
class BillingTest {
  private val play = FakePlay()
  private var changes = 0
  private val logged = mutableListOf<String>()
  private val timeLimits = mutableListOf<() -> Unit>()
  private val billing = Billing(
    play,
    onChange = { changes++ },
    log = { logged.add(it) },
    later = { ms, run ->
      assertEquals(Billing.CONNECT_TIMEOUT_MS, ms)
      timeLimits.add(run)
    },
  )

  private val pro = Billing.PRODUCT_ID
  private fun bought(acknowledged: Boolean = false, token: String = TOKEN, product: String = pro) =
    PlayPurchase(listOf(product), PurchaseState.PURCHASED, acknowledged, token)

  private fun pending(token: String = TOKEN) = PlayPurchase(listOf(pro), PurchaseState.PENDING, false, token)

  /** The answers of one call; every call must answer exactly once. */
  private fun price(): String? {
    val answers = mutableListOf<String?>()
    billing.price { answers.add(it) }
    assertEquals("price() answers once", 1, answers.size)
    return answers[0]
  }

  private fun owned(): String {
    val answers = mutableListOf<String>()
    billing.owned { answers.add(it) }
    assertEquals("owned() answers once", 1, answers.size)
    return answers[0]
  }

  /** buy() up to Play's sheet: the answers so far (empty while the sheet is open). */
  private fun buy(): MutableList<String> {
    val answers = mutableListOf<String>()
    billing.buy { answers.add(it) }
    return answers
  }

  /** buy(), then Play's sheet closes with this update. */
  private fun buyThen(code: Int, purchases: List<PlayPurchase> = emptyList()): String {
    val answers = buy()
    assertEquals("the sheet is open: no answer yet", 0, answers.size)
    billing.onPurchasesUpdated(code, purchases)
    assertEquals("buy() answers once", 1, answers.size)
    return answers[0]
  }

  // ---- price ----

  @Test
  fun thePriceIsPlaysFormattedPrice() {
    assertEquals("$4.99", price())
  }

  @Test
  fun thePriceIsNullWhenPlayCannotBeReached() {
    for (code in listOf(PlayCode.BILLING_UNAVAILABLE, PlayCode.SERVICE_DISCONNECTED, PlayCode.SERVICE_UNAVAILABLE, PlayCode.ERROR)) {
      play.connectCode = code
      assertNull("connect code $code", price())
    }
    assertEquals("no product is asked for without a connection", 0, play.productQueries)
  }

  @Test
  fun thePriceIsNullWhenTheProductQueryFails() {
    for (code in listOf(PlayCode.SERVICE_DISCONNECTED, PlayCode.NETWORK_ERROR, PlayCode.DEVELOPER_ERROR)) {
      play.productCode = code
      assertNull("product code $code", price())
    }
  }

  @Test
  fun thePriceIsNullWhenTheProductIsNotFound() {
    play.product = null
    assertNull(price())
    play.product = PlayProduct("another_product", "$1.99")
    assertNull("another product's price is not ours", price())
    play.product = PlayProduct(pro, null)
    assertNull("a product without an offer has no price", price())
    play.product = PlayProduct(pro, " ")
    assertNull(price())
  }

  // ---- owned ----

  @Test
  fun ownedWithNoPurchasesIsNone() {
    assertEquals("none", owned())
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun ownedIsUnknownWhenPlayGivesNoAnswer() {
    for (code in FAILURES) {
      play.purchasesCode = code
      assertEquals("purchases code $code", "unknown", owned())
    }
    play.purchasesCode = PlayCode.OK
    for (code in FAILURES) {
      val offline = FakePlay().apply { connectCode = code }
      val answers = mutableListOf<String>()
      Billing(offline, onChange = {}).owned { answers.add(it) }
      assertEquals("connect code $code", listOf("unknown"), answers)
      assertEquals(0, offline.purchaseQueries)
    }
  }

  @Test
  fun aFailedQueryNeverReadsAsNotOwned() {
    // A refund turns Pro off only on a clear "none" (the plan, question 5): an error must not look like one.
    play.purchases = listOf(bought(acknowledged = true))
    play.purchasesCode = PlayCode.SERVICE_DISCONNECTED
    assertEquals("unknown", owned())
  }

  @Test
  fun aBoughtPurchaseIsOwnedAndAcknowledgedExactlyOnce() {
    play.purchases = listOf(bought(acknowledged = false))
    assertEquals("owned", owned())
    assertEquals(listOf(TOKEN), play.acknowledged)
    // Play's own copy can still say "not acknowledged" for a moment: no second call for the same purchase.
    assertEquals("owned", owned())
    assertEquals(listOf(TOKEN), play.acknowledged)
  }

  @Test
  fun anAcknowledgedPurchaseIsNotAcknowledgedAgain() {
    play.purchases = listOf(bought(acknowledged = true))
    assertEquals("owned", owned())
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun aFailedAcknowledgementIsTriedAgainAtTheNextOwned() {
    play.purchases = listOf(bought(acknowledged = false))
    play.acknowledgeCode = PlayCode.NETWORK_ERROR
    assertEquals("bought is owned, acknowledged or not", "owned", owned())
    play.acknowledgeCode = PlayCode.OK
    assertEquals("owned", owned())
    assertEquals(listOf(TOKEN, TOKEN), play.acknowledged)
    assertEquals("owned", owned())
    assertEquals("and not a third time", 2, play.acknowledged.size)
  }

  @Test
  fun aPendingPurchaseIsPendingAndNeverAcknowledged() {
    play.purchases = listOf(pending())
    assertEquals("pending", owned())
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun aPurchaseInNoKnownStateIsNotOwned() {
    play.purchases = listOf(PlayPurchase(listOf(pro), PurchaseState.OTHER, false, TOKEN))
    assertEquals("none", owned())
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun anotherProductsPurchaseIsIgnored() {
    play.purchases = listOf(bought(product = "another_product", token = "other-token"))
    assertEquals("none", owned())
    assertTrue("and it is not ours to acknowledge", play.acknowledged.isEmpty())
  }

  @Test
  fun aBoughtPurchaseWinsOverAPendingOne() {
    play.purchases = listOf(pending("pending-token"), bought(acknowledged = false))
    assertEquals("owned", owned())
    assertEquals(listOf(TOKEN), play.acknowledged)
  }

  // ---- buy ----

  @Test
  fun aPurchaseIsPurchasedAndAcknowledgedExactlyOnce() {
    assertEquals("purchased", buyThen(PlayCode.OK, listOf(bought(acknowledged = false))))
    assertEquals(1, play.launches)
    assertEquals(listOf(TOKEN), play.acknowledged)
    // The app asks again right after: the same purchase is not acknowledged a second time.
    play.purchases = listOf(bought(acknowledged = false))
    assertEquals("owned", owned())
    assertEquals(listOf(TOKEN), play.acknowledged)
  }

  @Test
  fun aPurchaseIsPurchasedEvenWhenItsAcknowledgementFails() {
    play.acknowledgeCode = PlayCode.SERVICE_DISCONNECTED
    assertEquals("purchased", buyThen(PlayCode.OK, listOf(bought(acknowledged = false))))
    play.acknowledgeCode = PlayCode.OK
    play.purchases = listOf(bought(acknowledged = false))
    assertEquals("owned", owned())
    assertEquals("tried again when owned() saw it", listOf(TOKEN, TOKEN), play.acknowledged)
  }

  @Test
  fun anAcknowledgedPurchaseFromTheSheetIsNotAcknowledgedAgain() {
    assertEquals("purchased", buyThen(PlayCode.OK, listOf(bought(acknowledged = true))))
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun aPendingPaymentIsPendingAndNotAcknowledged() {
    assertEquals("pending", buyThen(PlayCode.OK, listOf(pending())))
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun backingOutOfTheSheetIsCanceled() {
    assertEquals("canceled", buyThen(PlayCode.USER_CANCELED))
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun anUpdateWithoutOurProductIsAnError() {
    assertEquals("error", buyThen(PlayCode.OK, emptyList()))
    val other = bought(product = "another_product", token = "other-token")
    assertEquals("error", buyThen(PlayCode.OK, listOf(other)))
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun everyPlayCodeFromTheSheetMapsToItsResult() {
    for ((code, result) in RESULTS) assertEquals("sheet code $code", result, buyThen(code))
    assertEquals("a code Play adds later", "error", buyThen(99))
  }

  @Test
  fun everyPlayCodeFromTheLaunchMapsToItsResult() {
    for ((code, result) in RESULTS) {
      play.launchCode = code
      assertEquals("launch code $code", listOf(result), buy())
    }
  }

  @Test
  fun everyPlayCodeFromTheProductQueryMapsToItsResult() {
    for ((code, result) in RESULTS) {
      play.productCode = code
      assertEquals("product code $code", listOf(result), buy())
    }
    assertEquals("nothing is launched without the product", 0, play.launches)
  }

  @Test
  fun everyPlayCodeFromTheConnectionMapsToItsResult() {
    for ((code, result) in RESULTS) {
      val offline = FakePlay().apply { connectCode = code }
      val answers = mutableListOf<String>()
      Billing(offline, onChange = {}).buy { answers.add(it) }
      assertEquals("connect code $code", listOf(result), answers)
      assertEquals(0, offline.launches)
    }
  }

  @Test
  fun aPhoneWithoutThePlayStoreIsUnavailableNotACrash() {
    play.connectCode = PlayCode.BILLING_UNAVAILABLE
    assertEquals(listOf("unavailable"), buy())
    assertNull(price())
    assertEquals("unknown", owned())
  }

  @Test
  fun aProductPlayDoesNotKnowIsUnavailable() {
    play.product = null
    assertEquals(listOf("unavailable"), buy())
    play.product = PlayProduct("another_product", "$1.99")
    assertEquals(listOf("unavailable"), buy())
    assertEquals(0, play.launches)
  }

  @Test
  fun aSheetThatCannotOpenIsAnError() {
    // No activity to launch from: the Play side answers ERROR.
    play.launchCode = PlayCode.ERROR
    assertEquals(listOf("error"), buy())
  }

  @Test
  fun aPurchaseAlreadyOwnedIsPurchasedWithoutTheSheet() {
    play.purchases = listOf(bought(acknowledged = false))
    assertEquals(listOf("purchased"), buy())
    assertEquals("Play's sheet is not opened for what is owned", 0, play.launches)
    assertEquals("and it is acknowledged on the way", listOf(TOKEN), play.acknowledged)
  }

  @Test
  fun aPaymentAlreadyPendingIsPendingWithoutTheSheet() {
    play.purchases = listOf(pending())
    assertEquals(listOf("pending"), buy())
    assertEquals(0, play.launches)
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun theSheetStillOpensWhenThePurchasesCannotBeRead() {
    play.purchasesCode = PlayCode.ERROR
    assertEquals("purchased", buyThen(PlayCode.OK, listOf(bought())))
    assertEquals(1, play.launches)
  }

  @Test
  fun itemAlreadyOwnedIsPurchasedOnceThePurchaseIsSeen() {
    // Play's sheet says "already owned" (its list was stale when buy() looked): read the purchases again.
    val answers = buy()
    play.purchases = listOf(bought(acknowledged = false))
    billing.onPurchasesUpdated(PlayCode.ITEM_ALREADY_OWNED, emptyList())
    assertEquals(listOf("purchased"), answers)
    assertEquals(listOf(TOKEN), play.acknowledged)
  }

  @Test
  fun itemAlreadyOwnedFromTheLaunchIsPurchasedToo() {
    play.launchCode = PlayCode.ITEM_ALREADY_OWNED
    val late = object : PlayBilling by play {
      // The purchase shows up only after the launch was refused.
      override fun launch(product: PlayProduct, done: (code: Int) -> Unit) {
        play.purchases = listOf(bought(acknowledged = true))
        play.launch(product, done)
      }
    }
    val answers = mutableListOf<String>()
    Billing(late, onChange = {}).buy { answers.add(it) }
    assertEquals(listOf("purchased"), answers)
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun itemAlreadyOwnedWithThePaymentStillPendingIsPending() {
    val answers = buy()
    play.purchases = listOf(pending())
    billing.onPurchasesUpdated(PlayCode.ITEM_ALREADY_OWNED, emptyList())
    assertEquals("a pending payment is never reported as bought", listOf("pending"), answers)
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun itemAlreadyOwnedIsNotTakenOnPlaysWordAlone() {
    // Pro turns on only for a purchase Play shows as bought.
    val answers = buy()
    billing.onPurchasesUpdated(PlayCode.ITEM_ALREADY_OWNED, emptyList())
    assertEquals(listOf("error"), answers)

    val again = buy()
    play.purchasesCode = PlayCode.SERVICE_DISCONNECTED
    billing.onPurchasesUpdated(PlayCode.ITEM_ALREADY_OWNED, emptyList())
    assertEquals(listOf("unavailable"), again)
  }

  @Test
  fun aRefusedLaunchThatPlayReportsTwiceAnswersOnce() {
    // The library hands a failed launch to the purchases listener as well as returning it.
    play.launchCode = PlayCode.SERVICE_UNAVAILABLE
    val answers = buy()
    billing.onPurchasesUpdated(PlayCode.SERVICE_UNAVAILABLE, emptyList())
    assertEquals(listOf("unavailable"), answers)
    assertEquals("and the second report is not a change", 0, changes)
  }

  @Test
  fun aSecondBuyTakesOverFromOneStillWaiting() {
    val first = buy()
    val second = buy()
    assertEquals("the first is closed, never left hanging", listOf("error"), first)
    billing.onPurchasesUpdated(PlayCode.OK, listOf(bought()))
    assertEquals(listOf("purchased"), second)
    assertEquals(listOf("error"), first)
    assertEquals(listOf(TOKEN), play.acknowledged)
  }

  // ---- the change listener ----

  @Test
  fun aPurchaseUpdateOutsideBuyFiresTheChangeListenerAndIsAcknowledged() {
    // A promo code redeemed in the Play Store while the app is open.
    billing.onPurchasesUpdated(PlayCode.OK, listOf(bought(acknowledged = false)))
    assertEquals(1, changes)
    assertEquals(listOf(TOKEN), play.acknowledged)
  }

  @Test
  fun aPendingPaymentThatCompletesFiresTheChangeListener() {
    assertEquals("pending", buyThen(PlayCode.OK, listOf(pending())))
    assertEquals(0, changes)
    billing.onPurchasesUpdated(PlayCode.OK, listOf(bought(acknowledged = false)))
    assertEquals(1, changes)
    assertEquals("acknowledged as soon as it is bought", listOf(TOKEN), play.acknowledged)
  }

  @Test
  fun aPendingUpdateOutsideBuyFiresTheChangeListenerWithoutAcknowledging() {
    billing.onPurchasesUpdated(PlayCode.OK, listOf(pending()))
    assertEquals(1, changes)
    assertTrue(play.acknowledged.isEmpty())
  }

  @Test
  fun theEndOfABuyDoesNotFireTheChangeListener() {
    buyThen(PlayCode.OK, listOf(bought()))
    buyThen(PlayCode.USER_CANCELED)
    assertEquals("buy() itself gives the answer", 0, changes)
  }

  @Test
  fun anUpdateThatIsNotAboutOurProductIsNotAChange() {
    billing.onPurchasesUpdated(PlayCode.USER_CANCELED, emptyList())
    billing.onPurchasesUpdated(PlayCode.ERROR, emptyList())
    billing.onPurchasesUpdated(PlayCode.OK, emptyList())
    billing.onPurchasesUpdated(PlayCode.OK, listOf(bought(product = "another_product", token = "other-token")))
    assertEquals(0, changes)
    assertTrue(play.acknowledged.isEmpty())
  }

  // ---- the connection ----

  @Test
  fun theFirstUseConnectsAndLaterCallsDoNotConnectAgain() {
    assertEquals("nothing connects until the first call", 0, play.connections)
    price()
    owned()
    buyThen(PlayCode.USER_CANCELED)
    assertEquals(1, play.connections)
  }

  @Test
  fun aConnectionThatFailedIsTriedAgainAtTheNextCall() {
    play.connectCode = PlayCode.SERVICE_UNAVAILABLE
    assertEquals("unknown", owned())
    play.connectCode = PlayCode.OK
    assertEquals("none", owned())
    assertEquals(2, play.connections)
  }

  @Test
  fun callsMadeWhileConnectingShareOneConnection() {
    play.holdConnection = true
    val prices = mutableListOf<String?>()
    val owns = mutableListOf<String>()
    billing.price { prices.add(it) }
    billing.owned { owns.add(it) }
    assertEquals("a second startConnection while connecting is an error in the library", 1, play.connections)
    assertTrue(prices.isEmpty() && owns.isEmpty())
    play.finishConnection(PlayCode.OK)
    assertEquals(listOf<String?>("$4.99"), prices)
    assertEquals(listOf("none"), owns)
  }

  @Test
  fun callsMadeWhileConnectingAllFailWhenTheConnectionFails() {
    play.holdConnection = true
    val prices = mutableListOf<String?>()
    val owns = mutableListOf<String>()
    val buys = mutableListOf<String>()
    billing.price { prices.add(it) }
    billing.owned { owns.add(it) }
    billing.buy { buys.add(it) }
    play.finishConnection(PlayCode.BILLING_UNAVAILABLE)
    assertEquals(listOf<String?>(null), prices)
    assertEquals(listOf("unknown"), owns)
    assertEquals(listOf("unavailable"), buys)
  }

  @Test
  fun aConnectionPlayNeverAnswersIsGivenUpSoNoCallWaitsForever() {
    play.holdConnection = true
    val prices = mutableListOf<String?>()
    val owns = mutableListOf<String>()
    val buys = mutableListOf<String>()
    billing.price { prices.add(it) }
    billing.owned { owns.add(it) }
    billing.buy { buys.add(it) }
    assertEquals("one time limit for the one connection", 1, timeLimits.size)
    timeLimits[0]()
    assertEquals(listOf<String?>(null), prices)
    assertEquals(listOf("unknown"), owns)
    assertEquals(listOf("unavailable"), buys)
    // The next call tries again.
    play.holdConnection = false
    assertEquals("none", owned())
    assertEquals(2, play.connections)
  }

  @Test
  fun theTimeLimitDoesNothingOnceTheConnectionAnswered() {
    assertEquals("none", owned())
    timeLimits.forEach { it() }
    assertEquals("none", owned())
    assertEquals(1, play.connections)

    // And a time limit that is over does not end a later connection attempt.
    val slow = FakePlay().apply { holdConnection = true }
    val limits = mutableListOf<() -> Unit>()
    val answers = mutableListOf<String>()
    val other = Billing(slow, onChange = {}, later = { _, run -> limits.add(run) })
    other.owned { answers.add(it) }
    limits[0]()
    other.owned { answers.add(it) }
    limits[0]()
    assertEquals("the second call still waits for its own connection", listOf("unknown"), answers)
    slow.finishConnection(PlayCode.OK)
    assertEquals(listOf("unknown", "none"), answers)
  }

  @Test
  fun aLateAnswerAfterTheTimeLimitStillConnects() {
    play.holdConnection = true
    val owns = mutableListOf<String>()
    billing.owned { owns.add(it) }
    timeLimits[0]()
    assertEquals(listOf("unknown"), owns)
    play.finishConnection(PlayCode.OK)
    assertEquals("answered once, by the time limit", listOf("unknown"), owns)
    assertEquals("none", owned())
    assertEquals("the connection that came late is the one in use", 1, play.connections)
  }

  @Test
  fun aLostConnectionIsNoAnswerNowAndWorksAgainOnceItIsBack() {
    // After the first connection the library reconnects by itself at the next call (auto service
    // reconnection); until it has, its answer is SERVICE_DISCONNECTED.
    assertEquals("none", owned())
    play.purchasesCode = PlayCode.SERVICE_DISCONNECTED
    play.productCode = PlayCode.SERVICE_DISCONNECTED
    assertEquals("unknown", owned())
    assertNull(price())
    assertEquals(listOf("unavailable"), buy())
    play.purchasesCode = PlayCode.OK
    play.productCode = PlayCode.OK
    play.purchases = listOf(bought(acknowledged = true))
    assertEquals("owned", owned())
    assertEquals("$4.99", price())
    assertEquals("we never start a second connection over the library's own", 1, play.connections)
  }

  @Test
  fun aSecondSetupAnswerFromPlayChangesNothing() {
    val owns = mutableListOf<String>()
    billing.owned { owns.add(it) }
    play.answerSetupAgain(PlayCode.OK)
    play.answerSetupAgain(PlayCode.SERVICE_DISCONNECTED)
    assertEquals("the call that connected is answered once", listOf("none"), owns)
    assertEquals("none", owned())
    assertEquals(1, play.connections)
  }

  // ---- nothing secret is logged ----

  @Test
  fun thePurchaseTokenIsNeverLogged() {
    play.purchases = listOf(bought(acknowledged = false))
    owned()
    price()
    buy()
    play.purchases = emptyList()
    buyThen(PlayCode.OK, listOf(bought(acknowledged = false, token = "second-$TOKEN")))
    buyThen(PlayCode.ITEM_ALREADY_OWNED)
    billing.onPurchasesUpdated(PlayCode.OK, listOf(pending()))
    assertFalse("something was logged", logged.isEmpty())
    for (line in logged) assertFalse(line, line.contains(TOKEN))
    assertFalse(bought().toString().contains(TOKEN))
    assertFalse(pending().toString().contains(TOKEN))
  }

  private companion object {
    const val TOKEN = "token-that-must-stay-secret"

    /** Play's answer to a buy that did not go through, and what JS is told. */
    val RESULTS = listOf(
      PlayCode.USER_CANCELED to "canceled",
      PlayCode.SERVICE_DISCONNECTED to "unavailable",
      PlayCode.SERVICE_UNAVAILABLE to "unavailable",
      PlayCode.SERVICE_TIMEOUT to "unavailable",
      PlayCode.BILLING_UNAVAILABLE to "unavailable",
      PlayCode.NETWORK_ERROR to "unavailable",
      PlayCode.ITEM_UNAVAILABLE to "unavailable",
      PlayCode.FEATURE_NOT_SUPPORTED to "unavailable",
      PlayCode.DEVELOPER_ERROR to "error",
      PlayCode.ERROR to "error",
      PlayCode.ITEM_NOT_OWNED to "error",
    )

    /** Every code but OK: none of them is an answer about what the account owns. */
    val FAILURES = RESULTS.map { it.first } + PlayCode.ITEM_ALREADY_OWNED
  }
}
