// NHR - Nahid Hasan Rayan
// Alarms.kt: sets and takes away the phone's alarms for reminders, and shows one when its moment comes
package my.nhr.remind

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build

private const val CHANNEL = "reminders"
private const val STORE = "nhr-remind"

// NHR: one reminder for the phone
data class Due(val id: String, val at: Long, val title: String, val text: String)

// NHR: alarms; only the ids are kept here, so a reminder that was taken back can be taken away
object Alarms {
  private fun pending(context: Context, id: String, due: Due?): PendingIntent {
    val intent = Intent(context, RemindReceiver::class.java).setData(Uri.fromParts("nhr-remind", id, null))
    if (due != null) intent.putExtra("id", id).putExtra("title", due.title).putExtra("text", due.text)
    return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  // NHR: set what is in the list, and take away the rest, also from the notification shade
  @Synchronized
  fun sync(context: Context, list: List<Due>) {
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val shade = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
    val store = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
    val want = list.map { it.id }.toSet()
    for (id in store.getStringSet("ids", emptySet()).orEmpty()) {
      if (id in want) continue
      alarms.cancel(pending(context, id, null))
      shade?.cancel(id, 1)
    }
    val now = System.currentTimeMillis()
    for (due in list) {
      // NHR: a time that has passed is told by the app itself
      if (due.at <= now) continue
      val send = pending(context, due.id, due)
      val exact = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()
      try {
        if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due.at, send) else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due.at, send)
      } catch (e: SecurityException) {
        // NHR: the right to an exact minute can be taken away; a few minutes late is better than never
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due.at, send)
      }
    }
    store.edit().putStringSet("ids", want).apply()
  }

  // NHR: with sound, on top of whatever is open; the words stay hidden on a locked screen when the phone is set that way
  fun show(context: Context, id: String, title: String, text: String) {
    val shade = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    val channel = NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH)
    channel.enableVibration(true)
    shade.createNotificationChannel(channel)
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val tap = open?.let { PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
    val note = Notification.Builder(context, CHANNEL)
      .setSmallIcon(android.R.drawable.ic_popup_reminder)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(Notification.BigTextStyle().bigText(text))
      .setCategory(Notification.CATEGORY_REMINDER)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setAutoCancel(true)
      .setContentIntent(tap)
      .build()
    try {
      shade.notify(id, 1, note)
    } catch (e: SecurityException) {
      // NHR: notifications were switched off; the app tells it when it is opened again
    }
  }
}

// NHR: called by the phone when the moment comes, also when the app is closed
class RemindReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Alarms.show(context, intent.getStringExtra("id") ?: return, intent.getStringExtra("title") ?: "MyCaddy", intent.getStringExtra("text") ?: "")
  }
}
