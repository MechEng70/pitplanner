package io.github.mecheng70.pitplanner.billing

/**
 * Google Play for the tests: answers at once with what the test set, and counts every call. With
 * `holdConnection` a connection waits until the test calls `finishConnection`.
 */
class FakePlay : PlayBilling {
  var connectCode = PlayCode.OK
  var holdConnection = false
  var connections = 0
  private val waitingConnections = mutableListOf<(Int) -> Unit>()

  var productCode = PlayCode.OK
  var product: PlayProduct? = PlayProduct(Billing.PRODUCT_ID, "$4.99")
  var productQueries = 0

  var purchasesCode = PlayCode.OK
  var purchases: List<PlayPurchase> = emptyList()
  var purchaseQueries = 0

  var launchCode = PlayCode.OK
  var launches = 0

  var acknowledgeCode = PlayCode.OK
  val acknowledged = mutableListOf<String>()

  private var lastSetupListener: ((Int) -> Unit)? = null

  override fun startConnection(done: (code: Int) -> Unit) {
    connections++
    lastSetupListener = done
    if (holdConnection) waitingConnections.add(done) else done(connectCode)
  }

  fun finishConnection(code: Int) {
    val waiting = waitingConnections.toList()
    waitingConnections.clear()
    waiting.forEach { it(code) }
  }

  /** Play calls the setup listener of the last startConnection once more (as after a reconnection). */
  fun answerSetupAgain(code: Int) {
    lastSetupListener?.invoke(code)
  }

  override fun queryProduct(id: String, done: (code: Int, product: PlayProduct?) -> Unit) {
    productQueries++
    done(productCode, if (productCode == PlayCode.OK) product else null)
  }

  override fun launch(product: PlayProduct, done: (code: Int) -> Unit) {
    launches++
    done(launchCode)
  }

  override fun queryPurchases(done: (code: Int, purchases: List<PlayPurchase>) -> Unit) {
    purchaseQueries++
    done(purchasesCode, if (purchasesCode == PlayCode.OK) purchases else emptyList())
  }

  override fun acknowledge(token: String, done: (code: Int) -> Unit) {
    acknowledged.add(token)
    done(acknowledgeCode)
  }
}
