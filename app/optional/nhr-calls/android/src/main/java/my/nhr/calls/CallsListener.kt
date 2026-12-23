// NHR - Nahid Hasan Rayan
// CallsListener.kt: during a round, notes that a call or a message arrived; it never reads what a message says
package my.nhr.calls

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

// NHR: calls listener
class CallsListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    val s = sbn ?: return
    val now = System.currentTimeMillis()
    if (s.packageName == packageName || !Box.isOn(this, now)) return
    val n = s.notification ?: return
    val kind = kindOf(n) ?: return
    // NHR: only the title is read, which holds the name of the person or the group
    val who = n.extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.take(80) ?: ""
    Box.put(Arrival("$kind|${s.key}|${s.postTime / 60000}", kind, who, appName(s.packageName), s.postTime))
  }

  // NHR: a ringing call, a missed call or a message; music, news, games and everything else is left alone
  private fun kindOf(n: Notification): String? {
    if (n.flags and Notification.FLAG_GROUP_SUMMARY != 0) return null
    return when (n.category) {
      "missed_call" -> "missed"
      Notification.CATEGORY_CALL -> {
        // NHR: 1 is a call coming in; 2 and 3 are calls the golfer already answered or made
        val type = n.extras?.getInt("android.callType", 0) ?: 0
        if (type == 1 || (type == 0 && n.fullScreenIntent != null)) "call" else null
      }
      Notification.CATEGORY_MESSAGE -> "message"
      else -> null
    }
  }

  private fun appName(pkg: String): String = try {
    packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString().take(40)
  } catch (e: Exception) {
    ""
  }
}
