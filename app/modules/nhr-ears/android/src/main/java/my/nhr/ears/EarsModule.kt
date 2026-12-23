// NHR - Nahid Hasan Rayan
// EarsModule.kt: the app's side of the ears: get ready, start listening, stop
package my.nhr.ears

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// NHR: ears module; one microphone, so a new session always closes the one before
class EarsModule : Module() {
  private var now: Session? = null
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("NhrEars")
    Events("ear")

    // NHR: loads the model ahead of the first use, off the main thread; gives the time it took
    AsyncFunction("load") {
      val t = System.currentTimeMillis()
      Engine.get(context)
      (System.currentTimeMillis() - t).toDouble()
    }

    Function("isReady") { Engine.isReady }

    Function("start") { id: Int, once: Boolean, record: Boolean ->
      val before = now
      before?.stop()
      before?.waitClosed(400)
      now = Session(id, context, once, record) { name, body -> sendEvent(name, body) }.also { it.start() }
    }

    Function("stop") {
      now?.stop()
      now = null
    }

    OnDestroy {
      now?.stop()
      now = null
    }
  }
}
