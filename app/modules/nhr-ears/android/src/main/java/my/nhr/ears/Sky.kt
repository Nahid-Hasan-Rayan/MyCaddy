// NHR - Nahid Hasan Rayan
// Sky.kt: listens for thunder and sirens in the sound the microphone already gives; nothing is kept and nothing leaves the phone
package my.nhr.ears

import android.content.Context
import com.k2fsa.sherpa.onnx.AudioTagging
import com.k2fsa.sherpa.onnx.AudioTaggingConfig
import com.k2fsa.sherpa.onnx.AudioTaggingModelConfig
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

// NHR: five seconds are looked at, every two and a half seconds, in blocks of 80 ms
private const val SKY_WINDOW = RATE * 5
private const val SKY_EVERY = 31
// NHR: in steady quiet only every fourth look is taken, which saves the battery (proposal)
private const val SKY_REST = 4
// NHR: this many times louder than the background is a reason to look (proposal)
private const val SKY_STIR = 1.5f
// NHR: below this the app is not told at all; the app itself decides what is sure enough
private const val SKY_LEAST = 0.15f
private val THUNDER = setOf("Thunder", "Thunderstorm")
private val SIREN = setOf("Siren", "Civil defense siren", "Air horn, truck horn", "Foghorn")

// NHR: sky; fed by the microphone's own thread, works on a slow thread of its own
object Sky {
  private val ring = ShortArray(SKY_WINDOW)
  private var at = 0
  private var filled = 0
  private var blocks = 0
  private var floor = 0.01f
  private var stirred = false
  private var skipped = 0
  @Volatile private var tell: ((String, Float) -> Unit)? = null
  @Volatile private var model: AudioTagging? = null
  private val busy = AtomicBoolean(false)
  private val worker = Executors.newSingleThreadExecutor { r -> Thread(r, "nhr-sky").also { it.isDaemon = true; it.priority = Thread.MIN_PRIORITY } }

  // NHR: starts listening; the model is read on the slow thread, and a phone that cannot read it just does without
  fun open(context: Context, tell: (String, Float) -> Unit) {
    clear()
    this.tell = tell
    worker.execute {
      try {
        if (this.tell != null && model == null) model = load(context.applicationContext)
      } catch (e: Throwable) {
        this.tell = null
      }
    }
  }

  // NHR: stops at once and gives the memory back
  fun close() {
    tell = null
    clear()
    worker.execute {
      if (tell != null) return@execute
      model?.release()
      model = null
    }
  }

  // NHR: a warm phone takes only every third look
  @Volatile var easy = false

  val on: Boolean get() = tell != null && model != null

  // NHR: while the caddy speaks its own voice is in the sound, so what was collected is thrown away
  @Synchronized
  fun clear() {
    at = 0
    filled = 0
    blocks = 0
    stirred = false
  }

  @Synchronized
  fun hear(x: ShortArray) {
    if (!on) return
    var sum = 0f
    for (v in x) {
      ring[at] = v
      at = (at + 1) % SKY_WINDOW
      sum += (v / 32768f) * (v / 32768f)
    }
    filled = min(SKY_WINDOW, filled + x.size)
    val loud = sqrt(sum / max(1, x.size))
    if (loud > floor * SKY_STIR) stirred = true
    floor = if (loud < floor) floor * 0.7f + loud * 0.3f else min(floor * 1.005f + 1e-6f, loud)
    if (++blocks % SKY_EVERY != 0 || filled < SKY_WINDOW) return
    if ((!stirred || easy) && ++skipped % (if (stirred) SKY_REST - 1 else SKY_REST) != 0) return
    stirred = false
    if (!busy.compareAndSet(false, true)) return
    val from = at
    val copy = FloatArray(SKY_WINDOW) { ring[(from + it) % SKY_WINDOW] / 32768f }
    worker.execute {
      try {
        look(copy)
      } catch (e: Throwable) {
        tell = null
      } finally {
        busy.set(false)
      }
    }
  }

  private fun look(x: FloatArray) {
    val m = model ?: return
    val (thunder, siren) = judge(m, x)
    val f = tell ?: return
    if (thunder >= SKY_LEAST && thunder >= siren) f("thunder", thunder) else if (siren >= SKY_LEAST) f("siren", siren)
  }

  // NHR: how much five seconds of sound are like thunder, and like a siren; a far sound is first made as loud as a near one
  fun judge(m: AudioTagging, x: FloatArray): Pair<Float, Float> {
    var peak = 1e-4f
    for (v in x) peak = max(peak, abs(v))
    val gain = min(30f, 0.5f / peak)
    val s = m.createStream()
    try {
      s.acceptWaveform(FloatArray(x.size) { x[it] * gain }, RATE)
      var thunder = 0f
      var siren = 0f
      for (e in m.compute(s, 12)) {
        if (e.name in THUNDER) thunder = max(thunder, e.prob)
        if (e.name in SIREN) siren = max(siren, e.prob)
      }
      return thunder to siren
    } finally {
      s.release()
    }
  }

  fun load(context: Context) = AudioTagging(
    context.assets,
    AudioTaggingConfig(AudioTaggingModelConfig(ced = "sky/model.onnx", numThreads = 1), "sky/labels.csv", 12),
  )
}
