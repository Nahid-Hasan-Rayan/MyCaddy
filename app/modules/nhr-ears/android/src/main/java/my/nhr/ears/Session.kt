// NHR - Nahid Hasan Rayan
// Session.kt: one listening session: opens the microphone, feeds the engine, and tells what it hears until it is stopped
package my.nhr.ears

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.audiofx.AcousticEchoCanceler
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

// NHR: how sure it must be. While the caddy itself speaks, a voice that is not louder than the caddy's must be clearer
private const val SURE = 0.42f
private const val CLEAR = 0.65f
// NHR: a word nearly heard is usually said again; the second time, a few seconds later, less is asked
private const val NEARLY = 0.15f
private const val AGAIN = 0.24f
// NHR: how much of the sound just before the name was known belongs to the sentence after it
private const val BACK = RATE * 16 / 100
// NHR: after the name, this many blocks without a word mean that only the name was said
private const val ONLY_NAME = 32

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
  // NHR: just after a restart the name needs to be less clear, so a golfer who was not heard gets through
  private val keen = "keen" in deaf
  // NHR: nothing but perfect silence came from the microphone, which no real place gives
  @Volatile private var sound = false
  @Volatile private var taken = 0
  val closed: Boolean get() = !worker.isAlive
  val silent: Boolean get() = !sound && taken > 60

  companion object {
    // NHR: the plain microphone first, on a phone whose speech source stays silent
    @Volatile var plain = false
  }
  private val worker = Thread({ run() }, "nhr-ears")

  private lateinit var words: Wake
  private val nearly = intArrayOf(-999, -999)

  // NHR: whether a word was just said, asking less when it was nearly heard between two thirds of a second and five seconds ago
  private fun said(word: Int, sure: Float, now: Int): Boolean {
    val x = words.sure(word)
    val ago = now - nearly[word]
    if (x > (if (how != GUARD && ago in 8..62) AGAIN else sure)) {
      nearly[word] = -999
      return true
    }
    if (x > NEARLY && ago > 62) nearly[word] = now
    return false
  }

  fun start() = worker.start()

  // NHR: returns at once; the thread closes the microphone itself within a tenth of a second
  fun stop() {
    on = false
  }

  // NHR: waits for the microphone to be free again before the next session opens it
  fun waitClosed(ms: Long) = worker.join(ms)

  private fun say(kind: String, text: String = "", level: Double = 0.0) {
    if (on || kind == "ended") tell("ear", mapOf("id" to id, "kind" to kind, "text" to text, "level" to level))
  }

  @SuppressLint("MissingPermission")
  private fun open(): AudioRecord? {
    val least = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
    // NHR: the source made for speech first, then the plain microphone, because some phones offer only one of them
    // NHR: while the caddy speaks, the source meant for calls comes first, because it takes the phone's own voice out
    val call = if (how == GUARD) intArrayOf(MediaRecorder.AudioSource.VOICE_COMMUNICATION) else intArrayOf()
    val usual = intArrayOf(MediaRecorder.AudioSource.VOICE_RECOGNITION, MediaRecorder.AudioSource.MIC)
    for (source in call + if (plain) usual.reversedArray() else usual) {
      try {
        val r = AudioRecord(source, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(least, RATE * 2))
        if (r.state == AudioRecord.STATE_INITIALIZED) {
          r.startRecording()
          if (r.recordingState == AudioRecord.RECORDSTATE_RECORDING) return r
        }
        r.release()
      } catch (e: Exception) {
        // NHR: the next source gets its turn
      }
    }
    return null
  }

  private fun run() {
    var mic: AudioRecord? = null
    var quiet: AcousticEchoCanceler? = null
    var stream: OnlineStream? = null
    var why = ""
    try {
      val engine = Engine.get(context)
      val ears = Engine.words(context).also { words = it }
      if (!on) return
      mic = open()
      if (mic == null) {
        why = "audio-capture"
        return
      }
      if (how == GUARD && AcousticEchoCanceler.isAvailable()) {
        quiet = AcousticEchoCanceler.create(mic.audioSessionId)
        quiet?.enabled = true
      }
      say("open")
      val block = ShortArray(RATE * 8 / 100)
      val kept = ArrayList<ShortArray>()
      val back = ShortArray(BACK)
      var last = ""
      var blocks = 0
      var since = -1
      val level = Level()
      if (how == TALK) stream = engine.createStream()
      while (on) {
        val n = mic.read(block, 0, block.size)
        if (n < 0) {
          why = "audio-capture"
          break
        }
        if (n == 0) continue
        var sum = 0.0
        for (i in 0 until n) sum += (block[i] / 32768.0) * (block[i] / 32768.0)
        taken++
        if (sum > 1e-9 * n) sound = true
        // NHR: about 0 in a quiet room and 7 for a voice close by, the scale the rest of the app uses
        if (blocks++ % 2 == 0) say("level", level = (20 * log10(sqrt(sum / n) + 1e-6) + 60) / 5)
        if (n < back.size) back.copyInto(back, 0, n, back.size)
        block.copyInto(back, maxOf(0, back.size - n), maxOf(0, n - back.size), n)

        val even = level.even(block, n)
        var called = false
        if (ears.hear(block, n)) {
          val over = how == GUARD && stream == null
          if (over && "stop" !in deaf && said(Engine.STOP, if (level.risen) SURE else CLEAR, blocks)) {
            ears.forget()
            say("stop")
            continue
          }
          called = !(over && "name" in deaf) && said(Engine.NAME, if (over && !level.risen) CLEAR else if (keen && !over) AGAIN else SURE, blocks)
        }
        if (called) {
          // NHR: the sentence starts after the name, so the name itself is never written down as some other word
          ears.forget()
          say("name", level = ears.lastSure.toDouble())
          stream?.release()
          stream = engine.createStream()
          last = ""
          kept.clear()
          if (record) kept.add(back.copyOf())
          since = 0
          level.again()
          stream.acceptWaveform(level.even(back, back.size), RATE)
          level.again()
        } else if (stream != null) {
          if (record && kept.size < 250) kept.add(block.copyOf(n))
          stream.acceptWaveform(even, RATE)
        }
        val s = stream ?: continue
        // NHR: the engine holds its last words back until more sound comes; quiet is handed to it at once, so the answer comes sooner
        val finished = level.finished()
        if (finished) {
          s.acceptWaveform(FloatArray(RATE * 3 / 2), RATE)
          level.again()
        }
        while (on && engine.isReady(s)) engine.decode(s)
        val text = engine.getResult(s).text.trim()
        val some = text.any { it.isLetterOrDigit() }
        if ((finished || engine.isEndpoint(s)) && (some || since < 0)) {
          engine.reset(s)
          last = ""
          if (some) {
            since = -1
            if (record) say("audio", save(kept))
            kept.clear()
            say("final", text)
            if (once || how != TALK) break
          }
        } else if (text != last) {
          last = text
          if (some) say("partial", text)
        }
        // NHR: only the name was said; the caddy answers "Yes?"
        if (since >= 0 && !some && !level.speaking && ++since > ONLY_NAME) {
          since = -1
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
    } finally {
      try { quiet?.release() } catch (e: Exception) { }
      try { mic?.stop() } catch (e: Exception) { }
      mic?.release()
      stream?.release()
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
