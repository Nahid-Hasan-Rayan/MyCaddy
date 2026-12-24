// NHR - Nahid Hasan Rayan
// EarsModule.kt: the app's side of the ears: get ready, start listening, stop
package my.nhr.ears

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// NHR: ears module; one microphone, so a new session always closes the one before
class EarsModule : Module() {
  @Volatile private var now: Session? = null
  @Volatile private var latest: Session? = null
  private val sessions = ArrayList<Session>()
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("NhrEars")
    Events("ear")

    // NHR: loads the model ahead of the first use, off the main thread; gives the time it took
    AsyncFunction("load") {
      val t = System.currentTimeMillis()
      Engine.get(context)
      Engine.words(context)
      (System.currentTimeMillis() - t).toDouble()
    }

    // NHR: a fresh start: the microphone is let go, the engine is loaded again, and a microphone source that gave only silence is changed for the other
    AsyncFunction("restart") {
      val before = latest
      now?.stop(false)
      Mic.drop()
      now = null
      // NHR: only sessions from before now can hold the old engine; it is freed when they are all closed, and otherwise left to the system
      val (old, open) = synchronized(sessions) { Engine.renew() to sessions.toList() }
      open.forEach { it.waitClosed(1500) }
      if (open.all { it.closed }) old?.release()
      if (before?.silent == true) Mic.plain = !Mic.plain
      System.gc()
      val t = System.currentTimeMillis()
      Engine.get(context)
      Engine.words(context)
      (System.currentTimeMillis() - t).toDouble()
    }

    Function("isReady") { Engine.isReady }

    Function("start") { id: Int, once: Boolean, record: Boolean, how: String ->
      val before = now
      before?.stop()
      before?.waitClosed(400)
      synchronized(sessions) {
        sessions.removeAll { it.closed }
        now = Session(id, context, once, record, how) { name, body -> sendEvent(name, body) }.also {
          it.start()
          sessions.add(it)
          latest = it
        }
      }
    }

    Function("stop") {
      now?.stop()
      now = null
    }

    // NHR: the app is leaving the screen: the microphone closes at once
    OnActivityEntersBackground {
      now?.stop(false)
      Mic.drop()
    }

    OnDestroy {
      now?.stop(false)
      now = null
      Mic.drop()
    }
  }
}
