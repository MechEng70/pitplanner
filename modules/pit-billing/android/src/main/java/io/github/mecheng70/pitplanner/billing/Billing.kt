package io.github.mecheng70.pitplanner.billing

/**
 * The purchase rules of pit-billing (T-111), in plain Kotlin: no Android class and no billing library class,
 * so BillingTest runs them against a fake Google Play. PlayStore.kt is the real one.
 *
 * What JS is told (modules/pit-billing/src/index.ts):
 *  - price: Play's formatted price, or null.
 *  - buy: purchased, pending, canceled, unavailable or error.
 *  - owned: owned, pending, none or unknown.
 */

/** Play's response codes (BillingClient.BillingResponseCode). PlayCodeTest holds them to the library's. */
object PlayCode {
  const val SERVICE_TIMEOUT = -3
  const val FEATURE_NOT_SUPPORTED = -2
  const val SERVICE_DISCONNECTED = -1
  const val OK = 0
  const val USER_CANCELED = 1
  const val SERVICE_UNAVAILABLE = 2
  const val BILLING_UNAVAILABLE = 3
  const val ITEM_UNAVAILABLE = 4
  const val DEVELOPER_ERROR = 5
  const val ERROR = 6
  const val ITEM_ALREADY_OWNED = 7
  const val ITEM_NOT_OWNED = 8
  const val NETWORK_ERROR = 12
}

enum class PurchaseState {
  PURCHASED,
  PENDING,

  /** Unspecified, or a state Play adds later: never bought, never acknowledged. */
  OTHER;

  companion object {
    /** From Purchase.PurchaseState (1 is PURCHASED, 2 is PENDING). */
    fun of(playState: Int): PurchaseState = when (playState) {
      1 -> PURCHASED
      2 -> PENDING
      else -> OTHER
    }
  }
}

/**
 * One purchase as Play reports it. `token` is used for one thing, acknowledging the purchase: it is never
 * logged, stored or handed to JS, and `toString` leaves it out.
 */
class PlayPurchase(
  val products: List<String>,
  val state: PurchaseState,
  val acknowledged: Boolean,
  val token: String,
) {
  override fun toString() = "PlayPurchase(products=$products, state=$state, acknowledged=$acknowledged)"
}

/** A product Play found. `price` is Play's own wording ("$4.99"); `handle` is the library's object for the launch. */
class PlayProduct(val id: String, val price: String?, val handle: Any? = null)

/** What Billing needs of Google Play. Every `done` is called once, with Play's response code (0 is OK). */
interface PlayBilling {
  fun startConnection(done: (code: Int) -> Unit)

  /** The one-time product with this id; null with code OK when Play does not know it or offers it to nobody. */
  fun queryProduct(id: String, done: (code: Int, product: PlayProduct?) -> Unit)

  /** Open Play's purchase sheet. OK means it opened: the outcome then comes to `Billing.onPurchasesUpdated`. */
  fun launch(product: PlayProduct, done: (code: Int) -> Unit)

  /** The one-time purchases of the Google account on this phone. */
  fun queryPurchases(done: (code: Int, purchases: List<PlayPurchase>) -> Unit)

  fun acknowledge(token: String, done: (code: Int) -> Unit)
}

/**
 * @param onChange a purchase of ours changed outside a buy() (a promo code redeemed, a pending payment done).
 * @param log one line per answer: the call, the result and Play's code. Never a token or an order id.
 * @param later run this after so many milliseconds (the connection's time limit). The default never runs it.
 */
class Billing(
  private val play: PlayBilling,
  private val onChange: () -> Unit,
  private val log: (String) -> Unit = {},
  private val later: (ms: Long, run: () -> Unit) -> Unit = { _, _ -> },
) {
  private val lock = Any()

  /** Play answered OK to a startConnection once. From then on the library reconnects by itself. */
  private var connected = false

  /** The calls waiting for the startConnection that is under way; null when none is. */
  private var connecting: MutableList<(Int) -> Unit>? = null

  /** The answer of the buy() whose purchase sheet is open. */
  private var buying: ((result: String, code: Int) -> Unit)? = null

  /** Tokens being acknowledged or acknowledged since the app started. In memory only. */
  private val acknowledging = HashSet<String>()

  /** Play's formatted price of the product, or null: no Play, no connection, or Play does not know the product. */
  fun price(done: (String?) -> Unit) {
    connect { code ->
      if (code != PlayCode.OK) {
        log("price: none (connect $code)")
        return@connect done(null)
      }
      play.queryProduct(PRODUCT_ID) { queried, product ->
        val ours = product != null && product.id == PRODUCT_ID
        val price = if (queried == PlayCode.OK && ours) product?.price?.takeIf { it.isNotBlank() } else null
        log("price: ${if (price == null) "none" else "found"} (Play $queried)")
        done(price)
      }
    }
  }

  /**
   * What the Google account owns of the product now: owned (bought; acknowledged here when it was not),
   * pending (a payment Play has not finished), none, or unknown when Play gave no answer. An error is never
   * "none": the app turns Pro off only on a clear answer.
   */
  fun owned(done: (String) -> Unit) {
    connect { code ->
      if (code != PlayCode.OK) {
        log("owned: unknown (connect $code)")
        return@connect done(UNKNOWN)
      }
      play.queryPurchases { queried, purchases ->
        val answer = if (queried == PlayCode.OK) settle(purchases) else UNKNOWN
        log("owned: $answer (Play $queried)")
        done(answer)
      }
    }
  }

  /**
   * Buy the product. What is owned or pending already is answered without Play's sheet; otherwise the sheet
   * opens and the answer comes when it closes (onPurchasesUpdated).
   */
  fun buy(done: (String) -> Unit) {
    val answer = { result: String, code: Int ->
      log("buy: $result (Play $code)")
      done(result)
    }
    connect { code ->
      if (code != PlayCode.OK) return@connect answer(failure(code), code)
      play.queryPurchases { queried, purchases ->
        when (if (queried == PlayCode.OK) settle(purchases) else NONE) {
          OWNED -> answer(PURCHASED, queried)
          PENDING -> answer(PENDING, queried)
          // Nothing owned, or no answer: Play's sheet decides.
          else -> openSheet(answer)
        }
      }
    }
  }

  private fun openSheet(answer: (result: String, code: Int) -> Unit) {
    play.queryProduct(PRODUCT_ID) { queried, product ->
      if (queried != PlayCode.OK) return@queryProduct answer(failure(queried), queried)
      if (product == null || product.id != PRODUCT_ID) return@queryProduct answer(UNAVAILABLE, queried)
      // Set before the launch: Play's update can arrive before the launch call returns.
      val earlier = synchronized(lock) { buying.also { buying = answer } }
      // A buy() still waiting for a sheet is closed, never left hanging: this one takes over.
      earlier?.invoke(ERROR, PlayCode.OK)
      play.launch(product) { launched ->
        if (launched != PlayCode.OK) {
          // The library also hands a failed launch to the purchases listener: whichever comes first answers.
          val mine = synchronized(lock) { (buying === answer).also { if (it) buying = null } }
          if (mine) finish(launched, emptyList(), answer)
        }
      }
    }
  }

  /**
   * Play's purchases listener. With a buy() waiting this is its answer. Without one it is a change from
   * outside: bought purchases are acknowledged and JS is told to ask again.
   */
  fun onPurchasesUpdated(code: Int, purchases: List<PlayPurchase>) {
    val waiter = synchronized(lock) { buying.also { buying = null } }
    if (waiter != null) return finish(code, purchases, waiter)
    if (code != PlayCode.OK || purchases.none { PRODUCT_ID in it.products }) return
    val now = settle(purchases)
    log("change: $now")
    onChange()
  }

  private fun finish(code: Int, purchases: List<PlayPurchase>, answer: (result: String, code: Int) -> Unit) {
    when (code) {
      PlayCode.OK -> answer(bought(settle(purchases)), code)
      // Play says the account has it. Pro turns on only for a purchase Play shows as bought, so look.
      PlayCode.ITEM_ALREADY_OWNED -> play.queryPurchases { queried, found ->
        answer(if (queried == PlayCode.OK) bought(settle(found)) else failure(queried), code)
      }
      else -> answer(failure(code), code)
    }
  }

  /** The buy() result for what settle() found. A sheet that closed OK without a purchase of ours is an error. */
  private fun bought(have: String) = when (have) {
    OWNED -> PURCHASED
    PENDING -> PENDING
    else -> ERROR
  }

  /**
   * Looks at our product only. Acknowledges every bought purchase that is not acknowledged (Play refunds a
   * purchase not acknowledged within three days). A pending purchase is never acknowledged and never owned.
   */
  private fun settle(purchases: List<PlayPurchase>): String {
    val ours = purchases.filter { PRODUCT_ID in it.products }
    val bought = ours.filter { it.state == PurchaseState.PURCHASED }
    bought.forEach(::acknowledge)
    return when {
      bought.isNotEmpty() -> OWNED
      ours.any { it.state == PurchaseState.PENDING } -> PENDING
      else -> NONE
    }
  }

  private fun acknowledge(purchase: PlayPurchase) {
    if (purchase.acknowledged || purchase.token.isEmpty()) return
    // Once per purchase: Play's list can still say "not acknowledged" right after the call.
    if (!synchronized(lock) { acknowledging.add(purchase.token) }) return
    play.acknowledge(purchase.token) { code ->
      // Failed: owned() tries again the next time it sees the purchase.
      if (code != PlayCode.OK) synchronized(lock) { acknowledging.remove(purchase.token) }
      log("acknowledge: Play $code")
    }
  }

  /**
   * Connect on first use. Calls made while connecting wait for the one connection. A connection Play does
   * not answer within CONNECT_TIMEOUT_MS is given up as SERVICE_UNAVAILABLE, so no call waits forever; the
   * next call tries again.
   */
  private fun connect(then: (code: Int) -> Unit) {
    var started: MutableList<(Int) -> Unit>? = null
    val ready = synchronized(lock) {
      if (connected) return@synchronized true
      val waiting = connecting
      if (waiting != null) {
        waiting.add(then)
      } else {
        started = mutableListOf(then).also { connecting = it }
      }
      false
    }
    if (ready) return then(PlayCode.OK)
    val mine = started ?: return
    later(CONNECT_TIMEOUT_MS) {
      val waiting = synchronized(lock) {
        if (connecting === mine) mine.toList().also { connecting = null } else emptyList()
      }
      if (waiting.isNotEmpty()) log("connect: no answer from Play in $CONNECT_TIMEOUT_MS ms")
      waiting.forEach { it(PlayCode.SERVICE_UNAVAILABLE) }
    }
    play.startConnection { code ->
      // Also Play's late answer after the time limit, and any repeat of it: whoever waits now is answered.
      val waiting = synchronized(lock) {
        if (code == PlayCode.OK) connected = true
        connecting.orEmpty().toList().also { connecting = null }
      }
      waiting.forEach { it(code) }
    }
  }

  companion object {
    /** The one product: Pit Planner Pro, a one-time purchase. Nothing else counts. */
    const val PRODUCT_ID = "pitplanner_pro"

    const val PURCHASED = "purchased"
    const val PENDING = "pending"
    const val CANCELED = "canceled"
    const val UNAVAILABLE = "unavailable"
    const val ERROR = "error"
    const val OWNED = "owned"
    const val NONE = "none"
    const val UNKNOWN = "unknown"

    /** How long a first connection to Play may take before the calls waiting for it are answered. */
    const val CONNECT_TIMEOUT_MS = 15_000L

    /**
     * buy() when Play's code is not OK. "unavailable": Play or the product cannot be reached now and trying
     * later can work. "error": everything else, and any code Play adds later.
     */
    fun failure(code: Int): String = when (code) {
      PlayCode.USER_CANCELED -> CANCELED
      PlayCode.SERVICE_DISCONNECTED,
      PlayCode.SERVICE_UNAVAILABLE,
      PlayCode.SERVICE_TIMEOUT,
      PlayCode.BILLING_UNAVAILABLE,
      PlayCode.NETWORK_ERROR,
      PlayCode.ITEM_UNAVAILABLE,
      PlayCode.FEATURE_NOT_SUPPORTED,
      -> UNAVAILABLE
      else -> ERROR
    }
  }
}
