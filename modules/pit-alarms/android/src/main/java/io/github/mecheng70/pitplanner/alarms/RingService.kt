package io.github.mecheng70.pitplanner.alarms

import android.app.Notification
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import java.lang.ref.WeakReference

/**
 * A foreground service that runs only while a step rings (T-105, the Bee Timer pattern). It plays the tone
 * and the buzz (AlarmSound) because OxygenOS cut the channel's to one buzz, and holds the step's alert as its
 * foreground notification.
 *
 * - Type `systemExempted`: allowed for apps holding USE_EXACT_ALARM. `shortService` was weighed and not used
 *   (T-105). Started from the receivers' onReceive, inside the alarm's few-second allowance to start one.
 * - It rings for RING_MS (1 minute, Jason 2026-11-21), then goes quiet and leaves the alert in the shade with
 *   Done and +15 min. The 10-minute repeats are alarms of their own; each one rings again.
 * - It stops sooner on Done or +15 min on the alert, Done in the app (acknowledge), the alert swiped away,
 *   and the end of the cook (cancelAll).
 * - A second step ringing while one rings: one tone for both, the newest alert in front, the minute restarts.
 *
 * The receivers and the module reach the running service directly (same process) on the main thread.
 */
class RingService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var sound: AlarmSound

    /** The alerts ringing, oldest first: alarm id to its notification. */
    private val ringing = LinkedHashMap<String, Notification>()
    private var front: String? = null
    private val cap = Runnable { quiet() }

    override fun onCreate() {
        super.onCreate()
        sound = AlarmSound(this)
        instance = WeakReference(this)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_RING) {
            val id = intent.getStringExtra(EXTRA_ID) ?: ""
            val n = IntentCompat.getParcelableExtra(intent, EXTRA_NOTIFICATION, Notification::class.java) ?: fallback()
            ring(id, n, intent.getLongExtra(EXTRA_AT, 0L))
        } else if (ringing.isEmpty()) {
            shutDown(removeAlert = true)
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(cap)
        sound.stop()
        if (instance?.get() === this) instance = null
        super.onDestroy()
    }

    /** The alarm ids ringing now, oldest first (tests, debug). */
    fun ringingIds(): List<String> = ringing.keys.toList()

    private fun ring(id: String, n: Notification, at: Long) {
        // The receiver posted this alert already; this copy must not alert a second time.
        n.flags = n.flags or Notification.FLAG_ONLY_ALERT_ONCE
        ringing.remove(id)
        ringing[id] = n
        if (!toFront(id)) {
            shutDown(removeAlert = false)
            return
        }
        val tone = sound.start()
        RingLog.tone(this, id, at, tone)
        handler.removeCallbacks(cap)
        handler.postDelayed(cap, RING_MS)
    }

    /** Make this alert the foreground one and keep the others posted. False when Android refused the service. */
    private fun toFront(id: String): Boolean {
        val n = ringing[id] ?: return false
        try {
            ServiceCompat.startForeground(this, Notifications.idOf(id), n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED)
        } catch (t: Throwable) {
            // The alert is posted anyway; it just does not ring. The ring log keeps tone "none".
            Log.w(TAG, "ring service refused", t)
            return false
        }
        front = id
        // Android takes down the previous foreground alert when the id changes; put the others back.
        for ((other, on) in ringing) if (other != id) post(other, on)
        return true
    }

    /** Stop ringing this alert and take it away. The others keep ringing. */
    private fun stopRing(id: String) {
        if (ringing.remove(id) == null) return
        if (ringing.isEmpty()) {
            shutDown(removeAlert = true)
        } else if (front == id && !toFront(ringing.keys.last())) {
            shutDown(removeAlert = false)
        }
        runCatching { NotificationManagerCompat.from(this).cancel(Notifications.idOf(id)) }
    }

    private fun stopAllRings() {
        for (id in ringing.keys.toList()) runCatching { NotificationManagerCompat.from(this).cancel(Notifications.idOf(id)) }
        shutDown(removeAlert = true)
    }

    /** The minute is up: quiet, the alerts stay in the shade with Done and +15 min. */
    private fun quiet() {
        Log.i(TAG, "ring cap reached for ${ringing.keys.size} alert(s)")
        shutDown(removeAlert = false)
    }

    private fun shutDown(removeAlert: Boolean) {
        handler.removeCallbacks(cap)
        if (::sound.isInitialized) sound.stop()
        // Detached, the front alert stays in the shade; the others were posted on their own and stay too.
        ServiceCompat.stopForeground(this, if (removeAlert) ServiceCompat.STOP_FOREGROUND_REMOVE else ServiceCompat.STOP_FOREGROUND_DETACH)
        ringing.clear()
        front = null
        stopSelf()
    }

    private fun post(id: String, n: Notification) {
        runCatching { NotificationManagerCompat.from(this).notify(Notifications.idOf(id), n) }
    }

    /** Only when the start intent lost its alert: startForeground still needs one. */
    private fun fallback(): Notification = NotificationCompat.Builder(this, Notifications.CHANNEL)
        .setSmallIcon(R.drawable.ic_stat_pit)
        .setContentTitle("Cook step")
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .build()

    companion object {
        private const val TAG = "PitAlarms"
        const val RING_MS = 60_000L
        const val ACTION_RING = "io.github.mecheng70.pitplanner.RING"
        const val EXTRA_ID = "alarmId"
        const val EXTRA_NOTIFICATION = "notification"
        const val EXTRA_AT = "ringAt"

        @Volatile
        private var instance: WeakReference<RingService>? = null

        /**
         * Ring this alert (already posted by the caller). Call from the receiver's onReceive: the alarm allows a
         * foreground service start for a few seconds only. `at` is the ring's time in the ring log.
         */
        fun ring(ctx: Context, alarmId: String, alert: Notification, at: Long) {
            val i = Intent(ctx, RingService::class.java).setAction(ACTION_RING)
                .putExtra(EXTRA_ID, alarmId).putExtra(EXTRA_NOTIFICATION, alert).putExtra(EXTRA_AT, at)
            runCatching { ContextCompat.startForegroundService(ctx, i) }.onFailure { Log.w(TAG, "ring service did not start", it) }
        }

        /** Done, +15 min, swiped, or Done in the app: stop ringing this alert. Nothing happens when it is not ringing. */
        fun stop(alarmId: String) = onMain { instance?.get()?.stopRing(alarmId) }

        /** End of the cook: stop every ring. */
        fun stopAll() = onMain { instance?.get()?.stopAllRings() }

        private fun onMain(block: () -> Unit) {
            if (Looper.myLooper() == Looper.getMainLooper()) block() else Handler(Looper.getMainLooper()).post(block)
        }
    }
}
