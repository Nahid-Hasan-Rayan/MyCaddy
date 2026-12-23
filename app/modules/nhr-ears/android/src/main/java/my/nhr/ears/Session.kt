// NHR - Nahid Hasan Rayan
// Session.kt: one listening session: opens the microphone, feeds the engine, and tells what it hears until it is stopped
package my.nhr.ears

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import com.k2fsa.sherpa.onnx.OnlineStream
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.log10
import kotlin.math.sqrt

// NHR: session; once ends it after the first sentence, record also keeps that sentence as a sound file for voice ID
class Session(
  private val id: Int,
  private val context: Context,
  private val once: Boolean,
  private val record: Boolean,
  private val tell: (String, Map<String, Any>) -> Unit,
) {
  @Volatile private var on = true
  private val worker = Thread({ run() }, "nhr-ears")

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
    for (source in intArrayOf(MediaRecorder.AudioSource.VOICE_RECOGNITION, MediaRecorder.AudioSource.MIC)) {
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
    var stream: OnlineStream? = null
    var why = ""
    try {
      val engine = Engine.get(context)
      if (!on) return
      mic = open()
      if (mic == null) {
        why = "audio-capture"
        return
      }
      stream = engine.createStream()
      say("open")
      val block = ShortArray(RATE / 10)
      val sound = FloatArray(block.size)
      val kept = ArrayList<ShortArray>()
      var last = ""
      var blocks = 0
      while (on) {
        val n = mic.read(block, 0, block.size)
        if (n < 0) {
          why = "audio-capture"
          break
        }
        if (n == 0) continue
        var sum = 0.0
        for (i in 0 until n) {
          sound[i] = block[i] / 32768f
          sum += sound[i] * sound[i]
        }
        // NHR: about 0 in a quiet room and 7 for a voice close by, the scale the rest of the app uses
        if (blocks++ % 2 == 0) say("level", level = (20 * log10(sqrt(sum / n) + 1e-6) + 60) / 5)
        if (record && kept.size < 200) kept.add(block.copyOf(n))
        stream.acceptWaveform(if (n == sound.size) sound else sound.copyOf(n), RATE)
        while (on && engine.isReady(stream)) engine.decode(stream)
        val text = engine.getResult(stream).text.trim()
        val done = engine.isEndpoint(stream)
        if (done) {
          engine.reset(stream)
          last = ""
          if (text.any { it.isLetterOrDigit() }) {
            if (record) say("audio", save(kept))
            say("final", text)
            if (once) break
          }
        } else if (text != last) {
          last = text
          if (text.any { it.isLetterOrDigit() }) say("partial", text)
        }
        // NHR: a single request that never comes ends by itself
        if (once && blocks > 80 && last.isEmpty()) {
          why = "no-speech"
          break
        }
      }
    } catch (e: Throwable) {
      why = "engine"
    } finally {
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
