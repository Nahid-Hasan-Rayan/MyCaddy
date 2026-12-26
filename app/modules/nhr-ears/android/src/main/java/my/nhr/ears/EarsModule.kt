// NHR - Nahid Hasan Rayan
// EarsModule.kt: the app's side of the ears: get ready, start listening, stop
package my.nhr.ears

import android.content.Context
import android.os.Build
import android.os.PowerManager
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// NHR: ears module; one microphone, so a new session always closes the one before
class EarsModule : Module() {
  @Volatile private var now: Session? = null
  private val sessions = ArrayList<Session>()
  @Volatile private var restartAt = 0L

  // NHR: only sessions from before now can hold the old engine; it is freed when they are all closed, and otherwise left to the system
  private fun reload() {
    try {
      val old = Engine.renew(context)
      val before = synchronized(sessions) { sessions.toList() }
      now?.stop(true)
      before.forEach { it.waitClosed(1500) }
      if (before.all { it.closed }) old?.release()
    } catch (e: Throwable) {
      // NHR: the old engine stays in use
    }
  }

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("NhrEars")
    Events("ear", "sky")

    // NHR: loads the model ahead of the first use, off the main thread; gives the time it took
    AsyncFunction("load") {
      val t = System.currentTimeMillis()
      // NHR: a recording left behind when the app was closed in the middle of it
      context.cacheDir.listFiles { f -> f.name.startsWith("ear-") }?.forEach { it.delete() }
      Engine.get(context)
      Engine.words(context)
      (System.currentTimeMillis() - t).toDouble()
    }

    // NHR: a fresh start: another microphone at once. The engine is loaded again only when it failed, or when a restart a moment ago did not help, and meanwhile the old one goes on.
    // NHR: it never waits for the phone's sound system. The answer is "sound", "silent" or "taken"
    AsyncFunction("restart") { full: Boolean, promise: Promise ->
      Thread({
        val t = System.currentTimeMillis()
        val twice = t - restartAt < 60_000
        restartAt = t
        now?.stop(true)
        now = null
        Mic.again()
        // NHR: with nobody listening a short look is taken, to tell the golfer the truth about the microphone
        val look = Mic.claim(false)
        while (System.currentTimeMillis() - t < 2500 && Mic.soundAt < t) Thread.sleep(50)
        val how = if (Mic.soundAt >= t) "sound" else if (Mic.taken) "taken" else "silent"
        Mic.leave(look, true)
        promise.resolve(how)
        if (Engine.hurt || twice || full) reload()
      }, "nhr-restart").start()
    }

    Function("isReady") { Engine.isReady }

    Function("start") { id: Int, once: Boolean, record: Boolean, how: String ->
      val before = now
      before?.stop()
      before?.waitClosed(200)
      synchronized(sessions) {
        sessions.removeAll { it.closed }
        now = Session(id, context, once, record, how) { name, body -> sendEvent(name, body) }.also {
          it.start()
          sessions.add(it)
        }
      }
    }

    Function("stop") {
      now?.stop()
      now = null
    }

    // NHR: listen for thunder and sirens too, whenever the microphone is open
    Function("sky") { on: Boolean ->
      if (on) Sky.open(context) { kind, sure -> sendEvent("sky", mapOf("kind" to kind, "sure" to sure.toDouble())) } else Sky.close()
    }

    Function("mic") { Mic.about() }

    // NHR: the file the caddy speaks from, or nothing when it is silent or on hold
    Function("playing") { file: String -> if (file.isEmpty()) Playing.stop() else Playing.start(file) }

    // NHR: how warm the phone itself says it is: 0 is cool, 2 and more means that apps should do less; -1 when it cannot say
    Function("warmth") {
      if (Build.VERSION.SDK_INT < 29) -1 else (context.getSystemService(Context.POWER_SERVICE) as? PowerManager)?.currentThermalStatus ?: -1
    }

    // NHR: a warm phone looks for thunder less often
    Function("ease") { on: Boolean -> Sky.easy = on }

    // NHR: learns the golfer's own way of saying the name from a few recordings; gives how sure it now is of each, or an empty list when they do not fit together
    AsyncFunction("teach") { files: List<String> -> Mine.learn(context, files) }
    Function("taught") { Mine.exists(context) }
    Function("unteach") { Mine.forget(context) }

    // NHR: the app is leaving the screen: the microphone closes at once
    OnActivityEntersBackground {
      now?.stop(false)
      Mic.drop()
    }

    OnDestroy {
      now?.stop(false)
      now = null
      Playing.stop()
      Sky.close()
      Mic.drop()
    }
  }
}
