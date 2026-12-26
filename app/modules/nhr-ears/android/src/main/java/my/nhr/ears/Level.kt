// NHR - Nahid Hasan Rayan
// Level.kt: evens out near and far voices before they are written down, and knows when somebody has finished speaking
package my.nhr.ears

import kotlin.math.max
import kotlin.math.min

// NHR: a voice this many times louder than usual is another one, closer to the phone (proposal)
private const val RISE = 2.8f
// NHR: and this many times louder than the quiet is worth listening to (proposal)
private const val STIR = 1.3f

// NHR: level; one block of 80 ms at a time
class Level {
  private var loud = 0.01f
  private var gain = 1f
  private var floor = 0.02f
  private var peak = 0f
  private var voiced = 0
  private var still = 0
  private var since = 99
  private var hush = 0
  private val last = FloatArray(8)
  private var usual = 0f
  private var count = 0

  // NHR: a far voice is made as loud as a near one; the change is spread over the block so it does not click
  fun even(x: ShortArray, n: Int): FloatArray {
    var sum = 0f
    for (i in 0 until n) sum += (x[i] / 32768f) * (x[i] / 32768f)
    val now = kotlin.math.sqrt(sum / max(1, n))
    loud = max(max(now, loud * 0.985f), 0.0012f)
    val before = gain
    gain = min(0.09f / loud, 60f)
    val from = min(before, gain * 4)
    hearNow(now)
    return FloatArray(n) { (x[it] / 32768f * (from + (gain - from) * it / n)).coerceIn(-1f, 1f) }
  }

  // NHR: somebody spoke up in the last two thirds of a second, clearly louder than the sound before
  val risen: Boolean get() = last.max() > usual * RISE

  private fun hearNow(now: Float) {
    // NHR: what is usual lags behind, so a new voice stands out from it
    val old = last[count % last.size]
    if (old > 0.3f * usual) usual += (old - usual) * (if (count < 40) 0.15f else 0.04f)
    last[count++ % last.size] = now
    floor = if (now < floor) floor * 0.5f + now * 0.5f else min(floor * 1.01f, now)
    peak = max(peak * 0.99f, now)
    hush = if (now > floor * STIR) 0 else hush + 1
    if (now > max(floor * 2.5f, peak * 0.12f)) {
      voiced++
      still = 0
      since = 0
    } else {
      still++
      since++
    }
  }

  // NHR: a voice is being heard, or was a moment ago
  val speaking: Boolean get() = voiced >= 3

  // NHR: a voice, or another sound that stands out, was there within the last second
  val near: Boolean get() = since < 13

  // NHR: something is a little louder than the quiet; much easier to pass than "speaking", so a far voice is never slept through
  val stirs: Boolean get() = hush == 0

  // NHR: nothing at all has stirred for more than a second
  val calm: Boolean get() = hush > 13

  // NHR: there is a sound right now, or was in the last quarter of a second
  val sounds: Boolean get() = still < 4

  // NHR: a voice was heard and it has been quiet for about two thirds of a second
  fun finished(): Boolean = speaking && still >= 8

  // NHR: a new sentence
  fun again() {
    voiced = 0
    still = 0
  }
}
