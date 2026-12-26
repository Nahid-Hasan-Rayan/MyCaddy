// NHR - Nahid Hasan Rayan
// Playing.kt: reads the sound file the caddy is speaking from, so its voice can be taken out of the microphone
package my.nhr.ears

import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.min
import kotlin.math.sin

// NHR: playing; what is being spoken now. A file that cannot be read only means that nothing is taken out
object Playing {
  @Volatile private var turn = 0
  @Volatile private var echo: Echo? = null
  @Volatile private var path = Path()
  private val worker = Executors.newSingleThreadExecutor { r -> Thread(r, "nhr-playing").also { it.isDaemon = true } }

  // NHR: true from the moment a sentence starts, also while its file is still being read
  @Volatile var on = false
    private set

  // NHR: the canceller for the sentence being spoken, or null when it is not ready
  val now: Echo? get() = if (on) echo else null

  fun start(file: String) {
    val mine = ++turn
    echo = null
    on = true
    worker.execute {
      if (mine != turn) return@execute
      try {
        val made = Echo(read(file.removePrefix("file://")), path)
        if (mine == turn) echo = made
      } catch (e: Throwable) {
        if (mine == turn) on = false
      }
    }
  }

  // NHR: the caddy is silent or on hold
  fun stop() {
    turn++
    on = false
    echo = null
  }

  // NHR: another loudspeaker, for example earbuds: the way to the microphone is learned again
  fun fresh() {
    path = Path()
  }

  // NHR: the whole file as sound, 16000 times a second
  private fun read(file: String): FloatArray {
    val from = MediaExtractor()
    var codec: MediaCodec? = null
    try {
      from.setDataSource(file)
      val format = from.getTrackFormat(0)
      from.selectTrack(0)
      codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME) ?: "audio/mp4a-latm")
      codec.configure(format, null, null, 0)
      codec.start()
      val out = ByteArrayOutputStream()
      val info = MediaCodec.BufferInfo()
      var rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
      var channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
      var fed = false
      var idle = 0
      while (idle < 200) {
        if (!fed) {
          val i = codec.dequeueInputBuffer(5000)
          if (i >= 0) {
            val size = codec.getInputBuffer(i)?.let { from.readSampleData(it, 0) } ?: -1
            fed = size < 0
            codec.queueInputBuffer(i, 0, if (fed) 0 else size, if (fed) 0L else from.sampleTime, if (fed) MediaCodec.BUFFER_FLAG_END_OF_STREAM else 0)
            if (!fed) from.advance()
          }
        }
        val o = codec.dequeueOutputBuffer(info, 5000)
        if (o >= 0) {
          idle = 0
          codec.getOutputBuffer(o)?.let { b ->
            val x = ByteArray(info.size)
            b.position(info.offset)
            b.get(x)
            out.write(x)
          }
          codec.releaseOutputBuffer(o, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
        } else {
          idle++
          if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
            rate = codec.outputFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE)
            channels = codec.outputFormat.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
          }
        }
      }
      val all = ByteBuffer.wrap(out.toByteArray()).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
      return slower(FloatArray(all.remaining() / channels) { all.get(it * channels) / 32768f }, rate)
    } finally {
      try { codec?.release() } catch (e: Exception) { }
      from.release()
    }
  }

  // NHR: from the file's rate to the microphone's, without the high notes folding back into the low ones
  fun slower(x: FloatArray, rate: Int): FloatArray {
    if (rate == RATE) return x
    val by = rate.toDouble() / RATE
    val cut = min(1.0, 1 / by) * 0.95
    val reach = 12
    return FloatArray((x.size / by).toInt()) { i ->
      val at = i * by
      val mid = floor(at).toInt()
      var sum = 0.0
      for (k in mid - reach + 1..mid + reach) {
        if (k < 0 || k >= x.size) continue
        val d = at - k
        val s = if (d == 0.0) cut else sin(PI * cut * d) / (PI * d)
        sum += x[k] * s * (0.5 + 0.5 * cos(PI * d / reach))
      }
      sum.toFloat()
    }
  }
}
