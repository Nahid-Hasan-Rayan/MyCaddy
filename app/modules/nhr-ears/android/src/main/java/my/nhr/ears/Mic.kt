// NHR - Nahid Hasan Rayan
// Mic.kt: one microphone that stays open for as long as somebody listens, on a thread of its own; it mends itself when the phone gives nothing or only silence
package my.nhr.ears

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.audiofx.AcousticEchoCanceler
import android.os.Build
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

const val BLOCK = RATE * 8 / 100
// NHR: how long the microphone waits for the next listener (proposal), and how much of what was said meanwhile it keeps for it, in blocks of 80 ms
private const val HOLD_MS = 1200L
private const val HELD = 12
// NHR: nothing at all for this long, or perfect silence for this many blocks, means the microphone is dead (proposals)
private const val STUCK_MS = 900L
private const val ZEROS = 15

// NHR: mic; listeners come and go, and never wait for the phone's sound system
object Mic {
  // NHR: one listener's share of the sound
  class Tap(val call: Boolean, val over: Boolean = false) {
    internal val blocks = LinkedBlockingQueue<ShortArray>()
    // NHR: the next 80 ms, or null when none came in time
    fun next(ms: Long): ShortArray? = blocks.poll(ms, TimeUnit.MILLISECONDS)
  }

  private var tap: Tap? = null
  private val held = ArrayDeque<ShortArray>()
  private var pump: Pump? = null
  private var way = 0
  private var guard: Thread? = null
  private var freeAt = 0L
  private var after = false
  private var mended = 0
  // NHR: changing to the source for calls and back did not work on this phone, so one source is used for everything
  private var spoilt = 0
  private val steady: Boolean get() = spoilt >= 2

  // NHR: open means the phone said yes; sound means that something other than perfect silence came in; taken means another app has it
  @Volatile var open = false
    private set
  @Volatile var soundAt = 0L
    private set
  val taken: Boolean get() = pump?.silenced == true

  // NHR: start to listen; what was said since the last listener left comes first
  @Synchronized
  fun claim(call: Boolean, over: Boolean = false): Tap {
    val t = Tap(call, over)
    val p = pump
    if (p != null && p.call != (call && !steady)) {
      held.clear()
      renew()
    }
    if (after) held.clear()
    after = false
    t.blocks.addAll(held)
    held.clear()
    tap = t
    if (pump == null) renew()
    watch()
    return t
  }

  // NHR: a listener is done; keep says that another may follow and wants to know what was said in between
  @Synchronized
  fun leave(t: Tap, keep: Boolean) {
    if (tap !== t) return
    tap = null
    held.clear()
    if (keep && !t.call && !t.over) while (t.blocks.isNotEmpty()) t.blocks.poll()?.let { hold(it) }
    freeAt = System.currentTimeMillis() + if (keep) HOLD_MS else 0
    if (!keep) return shut()
    // NHR: the caddy has just stopped talking: the usual microphone opens now, so it is ready when the golfer answers; the last of the caddy's voice is not kept
    if (pump?.call == true) {
      renew()
      after = true
    } else if (t.over) after = true
  }

  // NHR: closes at once when nobody listens
  @Synchronized
  fun drop() {
    tap = null
    shut()
  }

  // NHR: another microphone now, whatever the old one is doing
  @Synchronized
  fun again() {
    mended++
    if (pump != null || tap != null) renew()
  }

  // NHR: for the voice check
  @Synchronized
  fun about(): String = "source ${pump?.source ?: "-"}, open $open, mended $mended, one source $steady, taken $taken, last sound ${if (soundAt == 0L) "never" else "${(System.currentTimeMillis() - soundAt) / 1000} s ago"}"

  private fun hold(x: ShortArray) {
    held.addLast(x)
    if (held.size > HELD) held.removeFirst()
  }

  private fun shut() {
    held.clear()
    pump?.on = false
    pump = null
    open = false
  }

  private fun renew() {
    pump?.on = false
    open = false
    pump = Pump(tap?.call == true && !steady, way, pump).also { it.start() }
  }

  // NHR: sound from a pump that was replaced meanwhile is thrown away
  @Synchronized
  private fun took(p: Pump, x: ShortArray) {
    if (p !== pump) return
    open = true
    val t = tap
    // NHR: thunder and sirens are listened for in the same sound, except while the caddy itself speaks
    if (t?.over == true || t?.call == true || p.call) Sky.clear() else Sky.hear(x)
    if (t == null) return hold(x)
    if (t.blocks.size > 60) t.blocks.poll()
    t.blocks.add(x)
  }

  // NHR: one look every 300 ms; nothing here waits for the phone
  private fun watch() {
    if (guard?.isAlive == true) return
    guard = Thread({
      while (look()) Thread.sleep(300)
    }, "nhr-mic-watch").also { it.isDaemon = true; it.start() }
  }

  @Synchronized
  private fun look(): Boolean {
    val now = System.currentTimeMillis()
    if (tap == null && now > freeAt) {
      shut()
      guard = null
      return false
    }
    val p = pump ?: return true
    val dead = now - p.aliveAt > (if (p.opened) STUCK_MS else 3 * STUCK_MS)
    // NHR: when another app has the microphone the phone gives it back by itself, so it is only left open
    val mute = p.zeros >= ZEROS && !p.silenced
    if (!dead && !mute && !p.failed) return true
    // NHR: the first repair is quick; when several in a row did not help, they come further apart
    if (now - p.bornAt < minOf(8000L, 600L shl minOf(4, p.tries))) return true
    if (p.call) spoilt++
    // NHR: each source gets its turn
    else if (!p.good) way++
    mended++
    renew()
    return true
  }

  // NHR: the only thread that touches the phone's microphone; if the phone never answers, the thread is left behind and a new one takes over
  private class Pump(val call: Boolean, private val way: Int, private val before: Pump?) : Thread("nhr-mic") {
    @Volatile var on = true
    @Volatile var opened = false
    @Volatile var failed = false
    @Volatile var silenced = false
    @Volatile var zeros = 0
    @Volatile var good = false
    @Volatile var source = "none"
    val bornAt = System.currentTimeMillis()
    @Volatile var aliveAt = bornAt
    val tries: Int = if (before == null || before.good) 0 else before.tries + 1
    private var last: Pump? = before

    init { isDaemon = true }

    override fun run() {
      // NHR: the old microphone gets a moment to close, because some phones give silence to the second of two
      last?.join(500)
      last = null
      aliveAt = System.currentTimeMillis()
      if (!on) return
      var mic: AudioRecord? = null
      var quiet: AcousticEchoCanceler? = null
      try {
        mic = fresh()
        if (mic == null) {
          failed = true
          return
        }
        if (call && AcousticEchoCanceler.isAvailable()) quiet = AcousticEchoCanceler.create(mic.audioSessionId)?.also { it.enabled = true }
        opened = true
        var n = 0
        while (on) {
          val block = ShortArray(BLOCK)
          val got = mic.read(block, 0, BLOCK)
          if (got < 0) {
            failed = true
            return
          }
          aliveAt = System.currentTimeMillis()
          if (got == 0) continue
          var any = false
          for (i in 0 until got) if (block[i] != 0.toShort()) { any = true; break }
          if (any) {
            zeros = 0
            good = true
            soundAt = aliveAt
          } else zeros++
          if (n++ % 6 == 0) silenced = Build.VERSION.SDK_INT >= 29 && mic.activeRecordingConfiguration?.isClientSilenced == true
          if (on) took(this, if (got == BLOCK) block else block.copyOf(got))
        }
      } catch (e: Exception) {
        failed = true
      } finally {
        try { quiet?.release() } catch (e: Exception) { }
        try { mic?.stop() } catch (e: Exception) { }
        try { mic?.release() } catch (e: Exception) { }
      }
    }

    @SuppressLint("MissingPermission")
    private fun fresh(): AudioRecord? {
      val least = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
      // NHR: the source made for speech first, then the plain microphone, because some phones offer only one of them
      // NHR: while the caddy speaks, the source meant for calls comes first, because it takes the phone's own voice out
      val usual = listOf(MediaRecorder.AudioSource.VOICE_RECOGNITION to "speech", MediaRecorder.AudioSource.MIC to "plain")
      val order = (if (call) listOf(MediaRecorder.AudioSource.VOICE_COMMUNICATION to "calls") else emptyList()) + if (way % 2 == 1) usual.asReversed() else usual
      for ((id, name) in order) {
        try {
          // NHR: room for two seconds of sound
          val r = AudioRecord(id, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(least, RATE * 4))
          if (r.state == AudioRecord.STATE_INITIALIZED) {
            r.startRecording()
            if (r.recordingState == AudioRecord.RECORDSTATE_RECORDING) {
              source = name
              return r
            }
          }
          r.release()
        } catch (e: Exception) {
          // NHR: the next source gets its turn
        }
      }
      return null
    }
  }
}
