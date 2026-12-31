// NHR - Nahid Hasan Rayan
// RemindModule.kt: hands the list of reminders to the phone's own alarm clock, so they come on time with the app closed
package my.nhr.remind

import android.app.NotificationManager
import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// NHR: remind module
class RemindModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("NhrRemind")

    // NHR: exactly these are to come; the ones set before and not named here are taken away
    Function("sync") { ids: List<String>, times: List<Double>, titles: List<String>, texts: List<String> ->
      val list = ids.indices.map { Due(ids[it], times[it].toLong(), titles[it], texts[it]) }
      Alarms.sync(context, list)
    }

    Function("allowed") {
      (context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager)?.areNotificationsEnabled() ?: false
    }
  }
}
