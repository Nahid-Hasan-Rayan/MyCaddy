// NHR - Nahid Hasan Rayan
// Session.kt: one listening session: opens the microphone, feeds the engine, and tells what it hears until it is stopped
package my.nhr.ears

import android.content.Context
import com.k2fsa.sherpa.onnx.OnlineStream
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.log10
import kotlin.math.sqrt

// NHR: what a session is for: a talk (every word is written down), waiting for the name, or listening for "stop" while the caddy speaks
const val TALK = "talk"
const val WAIT = "wait"
const val GUARD = "guard"
// NHR: one short recording of the golfer saying the name, for teaching
const val TEACH = "teach"

// NHR: how sure it must be. While the caddy itself speaks, a voice that is not louder than the caddy's must be clearer
private const val SURE = 0.42f
private const val CLEAR = 0.65f
private const val HALF = 0.5f
private const val MORE = 0.08f
// NHR: how much it must be like the golfer's own way of saying the name, once that was taught
private const val MINE = 0.5f
// NHR: a word nearly heard is usually said again; the second time, a few seconds later, less is asked
private const val NEARLY = 0.15f
private const val AGAIN = 0.24f
// NHR: with the caddy taken out of the sound, and somebody else clearly in it, this much is enough (proposal)
private const val OVER = 0.4f
private const val OWN = 0.7f
// NHR: how much of the sound just before the name was known belongs to the sentence after it
private const val BACK = RATE * 16 / 100
// NHR: after the name, this many blocks without a word mean that only the name was said
private const val ONLY_NAME = 32
// NHR: blocks of sound kept from before a voice was noticed
private const val EARLY = 6

// NHR: session; once ends it after the first sentence, record also keeps that sentence as a sound file for voice ID
class Session(
  private val id: Int,
  private val context: Context,
  private val once: Boolean,
  private val record: Boolean,
  what: String,
  private val tell: (String, Map<String, Any>) -> Unit,
) {
  // NHR: "guard-name" is a guard that does not count the name, because the caddy is saying it
  private val how = what.substringBefore('-')
  private val deaf = what.split('-').drop(1)
  @Volatile private var on = true
  @Volatile private var keep = true
  // NHR: "s45" says that the line being spoken is itself up to 45% like "stop", and "n20" the same for the name; the golfer must be clearer than that
  private val own = floatArrayOf(like('n'), like('s'))
  private fun like(c: Char): Float = (deaf.firstOrNull { it.length > 1 && it[0] == c && it[1].isDigit() }?.drop(1)?.toIntOrNull() ?: -1) / 100f
  // NHR: how sure a word must be while the caddy speaks
  private fun over(word: Int, risen: Boolean, echo: Echo?): Float = if (echo?.found == true) {
    // NHR: a wrong "stop" ends a sentence, but a wrong name makes it stutter for nothing, so the name must be clear
    val plain = minOf(own[word] + MORE, 0.95f)
    if (word == Engine.NAME) (if (echo.stands) maxOf(CLEAR, plain) else 0.92f) else if (echo.stands) maxOf(OVER, own[word] * OWN) else maxOf(CLEAR, plain)
  } else if (own[word] < 0) (if (risen) SURE else CLEAR) else maxOf(if (risen) SURE else HALF, minOf(own[word] + MORE, 0.95f))
  // NHR: just after a restart the name needs to be less clear, so a golfer who was not heard gets through
  private val keen = "keen" in deaf
  val closed: Boolean get() = !worker.isAlive

  private val worker = Thread({ run() }, "nhr-ears")

  private lateinit var words: Wake
  private val nearly = intArrayOf(-999, -999)
  // NHR: the surest moment for each word in this session, for the voice check
  private val best = floatArrayOf(0f, 0f)

  // NHR: whether a word was just said, asking less when it was nearly heard between two thirds of a second and five seconds ago
  private fun said(word: Int, sure: Float, now: Int, golfer: Boolean = false): Boolean {
    val x = words.sure(word)
    if (x > best[word]) {
      best[word] = x
      if (x > 0.05f) say("best", if (word == Engine.NAME) "name" else "stop", x.toDouble())
    }
    val ago = now - nearly[word]
    // NHR: a golfer who has taught the caddy this voice needs to be less like everybody else
    if (x > (if (how != GUARD && ago in 8..62) AGAIN else sure) || golfer && word == Engine.NAME && words.mine() > MINE) {
      nearly[word] = -999
      return true
    }
    if (x > NEARLY && ago > 62) nearly[word] = now
    return false
  }

  fun start() = worker.start()

  // NHR: returns at once; the thread lets go of the microphone itself within a tenth of a second. keep: another session may follow at once
  fun stop(keep: Boolean = true) {
    this.keep = keep
    on = false
  }

  // NHR: waits for the microphone to be free again before the next session opens it
  fun waitClosed(ms: Long) = worker.join(ms)

  private fun say(kind: String, text: String = "", level: Double = 0.0) {
    if (on || kind == "ended") tell("ear", mapOf("id" to id, "kind" to kind, "text" to text, "level" to level))
  }

  // NHR: waits for a voice, keeps it until it has been quiet for a moment, and hands it over as a sound file
  private fun lesson(mic: Mic.Tap) {
    val level = Level()
    val kept = ArrayList<ShortArray>()
    var blocks = 0
    var open = false
    while (on && blocks < 100) {
      val block = mic.next(120) ?: continue
      if (!open) say("open")
      open = true
      level.even(block, block.size)
      kept.add(block)
      if (!level.speaking && kept.size > EARLY + 3) kept.removeAt(0)
      if (blocks++ % 2 == 0) say("level", level = loudness(block))
      if (level.finished() || kept.size > 45) break
    }
    if (on && level.speaking) say("audio", save(kept))
  }

  // NHR: about 0 in a quiet room and 7 for a voice close by, the scale the rest of the app uses
  private fun loudness(x: ShortArray): Double {
    var sum = 0.0
    for (v in x) sum += (v / 32768.0) * (v / 32768.0)
    return (20 * log10(sqrt(sum / x.size) + 1e-6) + 60) / 5
  }

  private fun run() {
    var tap: Mic.Tap? = null
    var stream: OnlineStream? = null
    // NHR: after the name two streams write the same sentence: one starts at the name, the other never stopped, so a word said right after the name is in one of them
    var whole: OnlineStream? = null
    var why = ""
    try {
      if (how == TEACH) return lesson(Mic.claim(false).also { tap = it })
      val engine = Engine.get(context)
      val ears = Engine.words(context).also { words = it }
      if (!on) return
      // NHR: the caddy is taken out by the app itself, in the usual microphone; only a changed speaking speed needs the phone's microphone for calls
      val mic = Mic.claim("call" in deaf, how == GUARD).also { tap = it }
      var told = false
      val kept = ArrayList<ShortArray>()
      val back = ShortArray(BACK)
      var last = ""
      var blocks = 0
      var since = -1
      // NHR: blocks a sentence that is not over has been waited for
      var held = 0
      var flushed = false
      val level = Level()
      // NHR: before the name is known by its sound, the words are written down too: the name, "stop" and "pause" can also be read from them
      stream = engine.createStream()
      var aside = how != TALK
      val early = ArrayDeque<FloatArray>()
      while (on) {
        // NHR: a microphone that gives nothing is mended by Mic itself; the session only waits
        val raw = mic.next(120) ?: continue
        // NHR: while the caddy speaks, its own voice is taken out before anything else listens
        val echo = if (how == GUARD) Playing.now else null
        val block = echo?.clean(raw) ?: raw
        val n = block.size
        if (!told) {
          told = true
          say("open")
        }
        // NHR: in a quiet room the rest of the app is told less often, so the phone can sleep between two beats
        if (blocks++ % (if (how != GUARD && !once && level.calm) 8 else 2) == 0) say("level", level = loudness(block))
        if (n < back.size) back.copyInto(back, 0, n, back.size)
        block.copyInto(back, maxOf(0, back.size - n), maxOf(0, n - back.size), n)

        val even = level.even(block, n)
        var called = false
        if (ears.hear(block, n)) {
          val over = how == GUARD && aside
          if (over && "stop" !in deaf && said(Engine.STOP, over(Engine.STOP, level.risen, echo), blocks)) {
            ears.forget()
            // NHR: how sure it was goes along, so the app can hold the sentence first when it was not quite sure
            say("stop", level = ears.lastSure.toDouble())
            continue
          }
          called = !(over && "name" in deaf) && said(Engine.NAME, if (over) over(Engine.NAME, level.risen, echo) else if (keen) AGAIN else SURE, blocks, !over)
        }
        if (called) {
          // NHR: the sentence starts after the name, so the name itself is never written down as some other word
          ears.forget()
          say("name", level = ears.lastSure.toDouble())
          whole?.release()
          whole = null
          // NHR: while the caddy speaks, what came before the name is the caddy's own voice, so that stream is thrown away
          if (how == GUARD) stream?.release() else whole = stream
          stream = engine.createStream()
          aside = false
          last = ""
          kept.clear()
          if (record) kept.add(back.copyOf())
          since = 0
          level.again()
          stream.acceptWaveform(level.even(back, back.size), RATE)
          level.again()
          while (early.isNotEmpty()) whole?.acceptWaveform(early.removeFirst(), RATE)
          whole?.acceptWaveform(even, RATE)
        } else if (aside && how == WAIT && !level.near) {
          // NHR: nobody is speaking: nothing is written down, which saves the battery; the last half second is kept, for the start of a word
          early.addLast(even)
          if (early.size > EARLY) early.removeFirst()
          if (last.isEmpty()) continue
        } else {
          if (record && !aside && kept.size < 250) kept.add(block.copyOf(n))
          while (early.isNotEmpty()) stream?.acceptWaveform(early.removeFirst(), RATE)
          stream?.acceptWaveform(even, RATE)
          whole?.acceptWaveform(even, RATE)
        }
        val s = stream ?: continue
        // NHR: the engine holds its last words back until more sound comes; quiet is handed to it at once, so the answer comes sooner
        val quiet = level.finished()
        if (level.sounds) flushed = false
        if (quiet && !flushed) {
          flushed = true
          s.acceptWaveform(FloatArray(RATE * 3 / 2), RATE)
          whole?.acceptWaveform(FloatArray(RATE * 3 / 2), RATE)
        }
        while (on && engine.isReady(s)) engine.decode(s)
        whole?.let { w -> while (on && engine.isReady(w)) engine.decode(w) }
        val text = engine.getResult(s).text.trim()
        val some = text.any { it.isLetterOrDigit() }
        val ends = quiet || engine.isEndpoint(s)
        // NHR: "my score for this hole", and then the golfer counts: a longer pause is allowed before the sentence is taken as it is
        if (held > 0 && text != last) held = 0
        // NHR: once the next word is being said the wait goes on until it is written down; a noise cannot hold it longer than the limit
        val more = ends && !aside && some && held < THINKING * 4 && goingOn(text)
        if (more) held += if (level.sounds) 1 else 4 else held = 0
        if (quiet && !more) level.again()
        if (ends && !more && (some || since < 0)) {
          engine.reset(s)
          last = ""
          if (aside) {
            if (some) say("asideEnd", text)
          } else if (some) {
            since = -1
            if (record) say("audio", save(kept))
            kept.clear()
            whole?.let { w ->
              say("also", engine.getResult(w).text.trim())
              w.release()
            }
            whole = null
            say("final", text)
            if (once || how != TALK) break
          }
        } else if (text != last) {
          last = text
          if (some) say(if (aside) "aside" else "partial", text)
        }
        // NHR: only the name was said; the caddy answers "Yes?"
        if (since >= 0 && !some && !level.speaking && ++since > (if (how == GUARD) ONLY_NAME / 2 else ONLY_NAME)) {
          since = -1
          whole?.let { w -> say("also", engine.getResult(w).text.trim()) }
          say("alone")
          if (how != TALK) break
        }
        // NHR: a single request that never comes ends by itself
        if (once && how == TALK && blocks > 100 && last.isEmpty() && since < 0 && !level.speaking) {
          why = "no-speech"
          break
        }
      }
    } catch (e: Throwable) {
      why = "engine"
      Engine.hurt = true
    } finally {
      tap?.let { Mic.leave(it, keep) }
      stream?.release()
      whole?.release()
      say("ended", why)
    }
  }

  // NHR: a plain sound file in the app's own cache; the app deletes it as soon as the voice was compared
  private fun save(kept: List<ShortArray>): String {
    val size = kept.sumOf { it.size } * 2
    val b = ByteBuffer.allocate(44 + size).order(ByteOrder.LITTLE_ENDIAN)
    b.put("RIFF".toByteArray()).putInt(36 + size).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(1)
    b.putInt(RATE).putInt(RATE * 2).putShort(2).putShort(16).put("data".toByteArray()).putInt(size)
    for (k in kept) for (s in k) b.putShort(s)
    val f = File(context.cacheDir, "ear-$id.wav")
    RandomAccessFile(f, "rw").use {
      it.setLength(0)
      it.write(b.array())
    }
    return "file://${f.absolutePath}"
  }
}
