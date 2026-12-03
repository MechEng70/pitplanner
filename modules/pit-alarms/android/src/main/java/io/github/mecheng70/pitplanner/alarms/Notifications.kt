package io.github.mecheng70.pitplanner.alarms

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.app.Notification
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import java.util.Calendar

/**
 * Step alerts: Done / +15 min (a tap on the alert opens the app), full-screen at night or for critical steps.
 * The alert makes no sound itself: RingService rings it (T-105).
 */
object Notifications {
    // Channel settings are fixed once created; bump the id to change sound or importance. steps_v1 played
    // the phone's alarm tone and buzzed; on OxygenOS that was no sound and one buzz (T-105). From steps_v2 the
    // channel is silent and RingService plays the tone and the buzz.
    const val CHANNEL = "steps_v2"
    private val OLD_CHANNELS = listOf("steps_v1")
    const val EXTRA_ALARM = "pitAlarmId"
    /**
     * The alert's accent (ARGB) by saved palette and scheme (T-087, alpha.5). Each must equal that set's
     * `accent` in src/theme/palettes.ts (NotificationColorTest reads that file and checks).
     */
    internal val ACCENT_ARGB: Map<String, Map<String, Int>> = mapOf(
        "a" to mapOf(AppScheme.DARK to 0xFFF2B33D.toInt(), AppScheme.LIGHT to 0xFFE9A21B.toInt()),
        "b" to mapOf(AppScheme.DARK to 0xFF45C8F0.toInt(), AppScheme.LIGHT to 0xFF0272B0.toInt()),
        "c" to mapOf(AppScheme.DARK to 0xFF7DDBA3.toInt(), AppScheme.LIGHT to 0xFF1F7A55.toInt()),
    )

    /**
     * The accent of the saved palette in the scheme the app draws now (the saved Mode; System as the phone is
     * set when the alert is posted). An alert already in the shade keeps the color it was posted with.
     */
    private fun accent(ctx: Context): Int =
        ACCENT_ARGB[AlarmStore(ctx).palette]?.get(AppScheme.resolved(ctx)) ?: ACCENT_ARGB.getValue("a").getValue(AppScheme.DARK)

    /** The app's launcher activity. The module cannot name MainActivity: the app is generated around it. */
    fun launchIntent(ctx: Context): Intent =
        ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent(Intent.ACTION_MAIN).setPackage(ctx.packageName)

    fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        // Deleting an old channel also takes down its alerts; it runs once per process start in practice.
        OLD_CHANNELS.forEach { if (nm.getNotificationChannel(it) != null) nm.deleteNotificationChannel(it) }
        if (nm.getNotificationChannel(CHANNEL) != null) return
        val ch = NotificationChannel(CHANNEL, "Cook steps", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Alarms for each cook step: fire, wrap, pull, serve."
            setSound(null, null)
            enableVibration(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            setBypassDnd(true)
        }
        nm.createNotificationChannel(ch)
    }

    /** The notification id of an alarm's alert. */
    fun idOf(alarmId: String): Int = alarmId.hashCode()

    /** Post a step alert. True when the system took it without an error (the ring log keeps this, T-068). */
    fun post(ctx: Context, alarmId: String, alert: Notification): Boolean =
        runCatching { NotificationManagerCompat.from(ctx).notify(idOf(alarmId), alert) }.isSuccess

    /** A step alert, ready to post and to ring (RingService). */
    fun build(ctx: Context, alarmId: String, keys: List<String>, title: String, body: String, critical: Boolean, repeat: Int): Notification {
        ensureChannel(ctx)
        val nagging = repeat in 1..AlarmScheduler.NAG_REPEATS
        val shownTitle = if (nagging) "Still waiting: $title" else title
        // Mockup 14: repeats say how long the step has waited before the step text.
        val shownBody = if (nagging) "${repeat * AlarmScheduler.NAG_EVERY_MS / 60_000} min past the step. $body" else body

        val open = PendingIntent.getActivity(
            ctx, alarmId.hashCode(),
            launchIntent(ctx).putExtra(EXTRA_ALARM, alarmId).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        fun action(act: String) = PendingIntent.getBroadcast(
            ctx, (alarmId + act).hashCode(),
            Intent(ctx, ActionReceiver::class.java).setAction(act)
                .putExtra(ActionReceiver.EXTRA_ID, alarmId)
                .putStringArrayListExtra(ActionReceiver.EXTRA_KEYS, ArrayList(keys))
                .putExtra(ActionReceiver.EXTRA_TITLE, title)
                .putExtra(ActionReceiver.EXTRA_BODY, body),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        // Swiping the alert away stops its ring (T-105); the repeats go on, as before.
        val swiped = PendingIntent.getBroadcast(
            ctx, (alarmId + ActionReceiver.DISMISS).hashCode(),
            Intent(ctx, ActionReceiver::class.java).setAction(ActionReceiver.DISMISS).putExtra(ActionReceiver.EXTRA_ID, alarmId),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val b = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_pit)
            .setColor(accent(ctx))
            .setContentTitle(shownTitle)
            .setContentText(shownBody)
            .setStyle(NotificationCompat.BigTextStyle().bigText(shownBody))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(open)
            .setDeleteIntent(swiped)
            // Opening the app from the alert must not clear it: Done / +15 stay until the step is handled
            // (the app's Done acknowledges and cancels it).
            .setAutoCancel(false)
            .setOnlyAlertOnce(false)
            // Two buttons, the words of mockup 14 (Jason, 2026-11-16): with a third, Open, his phone's lock
            // screen cut them to "Do..." and "+15..." at 115% font. A tap on the alert itself opens the app.
            .addAction(0, "Done", action(ActionReceiver.DONE))
            .addAction(0, "+15 min", action(ActionReceiver.SNOOZE))

        // Overnight steps and critical ones take over the screen. Android 14+ has a switch for it, which
        // Google Play can leave off; without it the alert above still rings, heads-up, on the alarm channel.
        if ((critical || overnight()) && canFullScreen(ctx)) b.setFullScreenIntent(open, true)

        return b.build()
    }

    fun cancel(ctx: Context, alarmId: String) = NotificationManagerCompat.from(ctx).cancel(idOf(alarmId))

    fun canFullScreen(ctx: Context): Boolean =
        Build.VERSION.SDK_INT < 34 || ctx.getSystemService(NotificationManager::class.java).canUseFullScreenIntent()

    private fun overnight(): Boolean {
        val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return h >= 22 || h < 7
    }
}
