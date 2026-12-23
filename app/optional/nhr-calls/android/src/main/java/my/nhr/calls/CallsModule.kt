// NHR - Nahid Hasan Rayan
// CallsModule.kt: lets the app see whether access was given, open the phone's own setting for it, and collect what was noted
package my.nhr.calls

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.service.notification.NotificationListenerService
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// NHR: calls module
class CallsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun granted(): Boolean {
    val mine = ComponentName(context, CallsListener::class.java)
    val all = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners") ?: return false
    return all.split(":").any { ComponentName.unflattenFromString(it) == mine }
  }

  override fun definition() = ModuleDefinition {
    Name("NhrCalls")

    Function("granted") { granted() }

    // NHR: only the golfer can give access, on the phone's own screen; the app cannot give it to itself
    Function("openSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("watch") { untilMs: Double ->
      Box.watchUntil(context, untilMs.toLong())
      if (untilMs > 0 && granted()) NotificationListenerService.requestRebind(ComponentName(context, CallsListener::class.java))
    }

    Function("take") {
      Box.take().map { mapOf("id" to it.id, "kind" to it.kind, "who" to it.who, "app" to it.app, "at" to it.at.toDouble()) }
    }
  }
}
