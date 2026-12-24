// NHR - Nahid Hasan Rayan
// Mic.kt: opens the microphone, and keeps it open for a moment between two sessions so that nothing said in between is lost
package my.nhr.ears

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

// NHR: how long an open microphone waits for the next session (proposal); it holds more than this much sound by itself
private const val HOLD_MS = 900L

// NHR: mic; one microphone at most is kept waiting
object Mic {
  // NHR: the plain microphone first, on a phone whose speech source stays silent
  @Volatile var plain = false
  private var kept: AudioRecord? = null
  private var turn = 0
  private val clock = Executors.newSingleThreadScheduledExecutor { r -> Thread(r, "nhr-mic").also { it.isDaemon = true } }

  // NHR: for a talk or the name, the microphone that is still open is used again, with the sound it holds
  fun open(whileSpeaking: Boolean): AudioRecord? {
    val before = synchronized(this) { kept.also { kept = null } }
    if (before != null) {
      if (!whileSpeaking && before.recordingState == AudioRecord.RECORDSTATE_RECORDING) return before
      close(before)
    }
    return fresh(whileSpeaking)
  }

  // NHR: a session is over: its microphone waits a moment for the next one, then closes
  fun leave(mic: AudioRecord, keep: Boolean) {
    if (!keep) return close(mic)
    synchronized(this) {
      kept?.let { close(it) }
      kept = mic
      val mine = ++turn
      clock.schedule({
        synchronized(this) { if (mine == turn) kept.also { kept = null } else null }?.let { close(it) }
      }, HOLD_MS, TimeUnit.MILLISECONDS)
    }
  }

  // NHR: closes a waiting microphone at once
  fun drop() {
    synchronized(this) { kept.also { kept = null } }?.let { close(it) }
  }

  private fun close(mic: AudioRecord) {
    try { mic.stop() } catch (e: Exception) { }
    mic.release()
  }

  @SuppressLint("MissingPermission")
  private fun fresh(whileSpeaking: Boolean): AudioRecord? {
    val least = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
    // NHR: the source made for speech first, then the plain microphone, because some phones offer only one of them
    // NHR: while the caddy speaks, the source meant for calls comes first, because it takes the phone's own voice out
    val call = if (whileSpeaking) intArrayOf(MediaRecorder.AudioSource.VOICE_COMMUNICATION) else intArrayOf()
    val usual = intArrayOf(MediaRecorder.AudioSource.VOICE_RECOGNITION, MediaRecorder.AudioSource.MIC)
    for (source in call + if (plain) usual.reversedArray() else usual) {
      try {
        // NHR: room for two seconds of sound
        val r = AudioRecord(source, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(least, RATE * 4))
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
}
