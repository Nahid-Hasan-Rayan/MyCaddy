// NHR - Nahid Hasan Rayan
// Echo.kt: takes the caddy's own voice out of the microphone while it speaks, because the app knows exactly which sound it is playing
package my.nhr.ears

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

// NHR: a fast Fourier transform of a fixed size, worked out in place
class Fourier(val n: Int) {
  private val cosines = FloatArray(n / 2) { cos(2 * PI * it / n).toFloat() }
  private val sines = FloatArray(n / 2) { sin(2 * PI * it / n).toFloat() }

  // NHR: forward, or back again with the size taken out
  fun run(re: FloatArray, im: FloatArray, back: Boolean = false) {
    var j = 0
    for (i in 1 until n) {
      var bit = n shr 1
      while (j and bit != 0) {
        j = j xor bit
        bit = bit shr 1
      }
      j = j xor bit
      if (i < j) {
        val a = re[i]; re[i] = re[j]; re[j] = a
        val b = im[i]; im[i] = im[j]; im[j] = b
      }
    }
    val sign = if (back) 1f else -1f
    var size = 2
    while (size <= n) {
      val half = size / 2
      val step = n / size
      var at = 0
      while (at < n) {
        var k = 0
        for (i in at until at + half) {
          val c = cosines[k]
          val s = sign * sines[k]
          val r = re[i + half] * c - im[i + half] * s
          val m = re[i + half] * s + im[i + half] * c
          re[i + half] = re[i] - r
          im[i + half] = im[i] - m
          re[i] += r
          im[i] += m
          k += step
        }
        at += size
      }
      size *= 2
    }
    if (back) for (i in 0 until n) {
      re[i] /= n
      im[i] /= n
    }
  }
}

// NHR: sizes in samples: how much is compared to find the place, the frame, and what is new in it (proposals)
private const val LOOK = 16384
private const val FRAME = 4096
private const val FRESH = 640
private const val TAPS = FRAME - FRESH
private const val AHEAD = 480
// NHR: how far the best place must stand out from the rest
private const val CLEAR_PEAK = 11f
private const val TRIES = 24

// NHR: how the caddy's voice travels from the loudspeaker to the microphone; kept between sentences, so the next one starts well
class Path {
  internal val re = FloatArray(FRAME)
  internal val im = FloatArray(FRAME)
  internal var known = false
}

// NHR: what the loudspeaker adds of its own cannot be learned by the filter; it is turned down wherever the caddy is as loud as it usually leaves behind
private class Rest {
  private val n = 2048
  private val fft = Fourier(n)
  private val window = FloatArray(2 * FRESH) { sin(PI * (it + 0.5) / (2 * FRESH)).toFloat() }
  private val lastE = FloatArray(FRESH)
  private val lastY = FloatArray(FRESH)
  private val tail = FloatArray(FRESH)
  private val loudE = FloatArray(n / 2 + 1)
  private val loudY = FloatArray(n / 2 + 1)
  private val leak = FloatArray(n / 2 + 1) { 0.3f }

  // NHR: e is what is left, y is what was taken out; gives back what is left with the rest of the caddy turned down, 40 ms later
  fun run(e: FloatArray, y: FloatArray): FloatArray {
    val eRe = FloatArray(n)
    val eIm = FloatArray(n)
    val yRe = FloatArray(n)
    val yIm = FloatArray(n)
    for (i in 0 until FRESH) {
      eRe[i] = lastE[i] * window[i]
      eRe[i + FRESH] = e[i] * window[i + FRESH]
      yRe[i] = lastY[i] * window[i]
      yRe[i + FRESH] = y[i] * window[i + FRESH]
    }
    e.copyInto(lastE)
    y.copyInto(lastY)
    fft.run(eRe, eIm)
    fft.run(yRe, yIm)
    for (i in 0..n / 2) {
      loudE[i] = loudE[i] * 0.6f + (eRe[i] * eRe[i] + eIm[i] * eIm[i]) * 0.4f
      loudY[i] = loudY[i] * 0.6f + (yRe[i] * yRe[i] + yIm[i] * yIm[i]) * 0.4f
      val now = loudE[i] / (loudY[i] + 1e-7f)
      leak[i] = if (now < leak[i]) leak[i] * 0.8f + now * 0.2f else min(leak[i] * 1.03f + 1e-5f, now)
      val g = max(0.12f, 1 - 2.5f * leak[i] * loudY[i] / (loudE[i] + 1e-9f))
      eRe[i] *= g
      eIm[i] *= g
      if (i in 1 until n / 2) {
        eRe[n - i] *= g
        eIm[n - i] *= g
      }
    }
    fft.run(eRe, eIm, true)
    val out = FloatArray(FRESH) { tail[it] + eRe[it] * window[it] }
    for (i in 0 until FRESH) tail[i] = eRe[i + FRESH] * window[i + FRESH]
    return out
  }
}

// NHR: echo; sound is what is being played, 16000 times a second. When it cannot find that sound in the microphone, it changes nothing
class Echo(private val sound: FloatArray, private val path: Path) {
  private val fft = Fourier(FRAME)
  private val all: Fourier
  private val soundRe: FloatArray
  private val soundIm: FloatArray
  private val mic = FloatArray(LOOK)
  private var got = 0
  private var sinceLook = 0
  private var tries = 0
  // NHR: the place in the sound that belongs to the first sample of the microphone, or null when it is not known
  private var place: Int? = null
  private val unsure = FloatArray(FRAME) { if (path.known) 0.05f else 1f }
  private val rest = FloatArray(FRAME)
  private val turnDown = Rest()
  private var taken = FloatArray(FRESH)
  private var before = 0f
  private var after = 0f

  init {
    var n = LOOK
    while (n < sound.size + LOOK) n *= 2
    all = Fourier(n)
    soundRe = sound.copyOf(n)
    soundIm = FloatArray(n)
    all.run(soundRe, soundIm)
  }

  // NHR: how many decibels quieter the caddy's voice has become, for the voice check and the tests
  val gone: Float get() = if (after <= 0f || before <= 0f) 0f else 10 * kotlin.math.log10(before / after)
  val found: Boolean get() = place != null
  private var left = 0f
  private var own = 0f
  private val ratios = FloatArray(45)
  private var seen = 0

  // NHR: something is in the microphone that is not the caddy: clearly more is left over than a moment ago (proposal: 7 dB)
  var stands = false
    private set

  // NHR: one block in, the same block out, with the caddy taken out of it when that helps
  fun clean(x: ShortArray): ShortArray {
    val y = FloatArray(x.size) { x[it] / 32768f }
    val n = min(LOOK, x.size)
    mic.copyInto(mic, 0, n, LOOK)
    y.copyInto(mic, LOOK - n, x.size - n, x.size)
    got += x.size
    sinceLook += x.size
    if (place == null && got >= LOOK / 2 && sinceLook >= 3 * BLOCK && tries < TRIES) {
      sinceLook = 0
      tries++
      place = search()
    }
    val at = place ?: return x
    val out = ShortArray(x.size)
    var from = 0
    left = 0f
    own = 0f
    while (from + FRESH <= x.size) {
      val e = step(y, from, got - x.size + from + at)
      var a = 0f
      var b = 0f
      for (i in 0 until FRESH) {
        a += y[from + i] * y[from + i]
        b += e[i] * e[i]
      }
      left += b / x.size
      before = before * 0.95f + a * 0.05f
      after = after * 0.95f + b * 0.05f
      // NHR: a result louder than the microphone is no help, so that piece stays as it was
      val worse = b > a * 1.2f
      val z = turnDown.run(if (worse) y.copyOfRange(from, from + FRESH) else e, taken)
      for (i in 0 until FRESH) out[from + i] = (z[i] * 32767).coerceIn(-32767f, 32767f).toInt().toShort()
      from += FRESH
    }
    for (i in from until x.size) out[i] = x[i]
    judge()
    // NHR: the sentence was held for a moment, or the place was wrong: look for it again
    if (sinceLook > RATE && before > 0.0001f && after > before * 0.8f) {
      place = null
      sinceLook = 0
      tries = max(0, tries - 3)
    }
    return out
  }

  // NHR: what is left over against what the caddy should have been, compared with the seconds before
  private fun judge() {
    ratios[seen++ % ratios.size] = 10 * kotlin.math.log10((left + 1e-9f) / (own + 1e-7f))
    val n = min(seen, ratios.size)
    if (n < 15) return
    val then = FloatArray(n - 8) { ratios[(seen - n + it) % ratios.size] }.also { it.sort() }[(n - 8) / 2]
    stands = (0..8).any { b -> (0..2).sumOf { ratios[(seen - 1 - b - it) % ratios.size].toDouble() } / 3 > then + 7 }
  }

  // NHR: slides the last second of the microphone along the whole sound; every pitch counts alike, so the room matters less
  private fun search(): Int? {
    var loud = 0f
    for (v in mic) loud += v * v
    if (loud / LOOK < 1e-7f) return null
    val re = mic.copyOf(all.n)
    val im = FloatArray(all.n)
    all.run(re, im)
    for (i in 0 until all.n) {
      val r = re[i] * soundRe[i] + im[i] * soundIm[i]
      val m = im[i] * soundRe[i] - re[i] * soundIm[i]
      val size = (r * r + m * m).toDouble().pow(0.4).toFloat() + 1e-9f
      re[i] = r / size
      im[i] = m / size
    }
    all.run(re, im, true)
    var best = 0
    var sum = 0.0
    for (i in 0 until all.n) {
      sum += re[i].toDouble() * re[i]
      if (abs(re[i]) > abs(re[best])) best = i
    }
    if (abs(re[best]) / sqrt(sum / all.n) < CLEAR_PEAK) return null
    // NHR: sound[k] was heard at mic[k + shift]; the microphone's first sample ever lies got - LOOK before this second
    val shift = if (best > all.n / 2) best - all.n else best
    return -shift - (got - LOOK)
  }

  // NHR: one step of a filter that learns how the voice travels, quickly at first and carefully while the golfer talks over it
  private fun step(y: FloatArray, from: Int, at: Int): FloatArray {
    val re = FloatArray(FRAME)
    val im = FloatArray(FRAME)
    val first = at + AHEAD - TAPS
    for (i in 0 until FRAME) {
      val k = first + i
      if (k >= 0 && k < sound.size) re[i] = sound[k]
    }
    fft.run(re, im)
    val sumRe = FloatArray(FRAME)
    val sumIm = FloatArray(FRAME)
    for (i in 0 until FRAME) {
      sumRe[i] = re[i] * path.re[i] - im[i] * path.im[i]
      sumIm[i] = re[i] * path.im[i] + im[i] * path.re[i]
    }
    fft.run(sumRe, sumIm, true)
    taken = sumRe.copyOfRange(TAPS, FRAME)
    val e = FloatArray(FRESH) { y[from + it] - sumRe[TAPS + it] }
    for (i in TAPS until FRAME) own += sumRe[i] * sumRe[i] / BLOCK
    val eRe = FloatArray(FRAME)
    val eIm = FloatArray(FRAME)
    e.copyInto(eRe, TAPS)
    fft.run(eRe, eIm)
    val share = FRESH.toFloat() / FRAME
    for (i in 0 until FRAME) {
      rest[i] = rest[i] * 0.7f + (eRe[i] * eRe[i] + eIm[i] * eIm[i]) * 0.3f
      val power = re[i] * re[i] + im[i] * im[i]
      val trust = unsure[i] / (power * unsure[i] * share + rest[i] + 1e-6f)
      val kRe = trust * re[i]
      val kIm = -trust * im[i]
      sumRe[i] = kRe * eRe[i] - kIm * eIm[i]
      sumIm[i] = kRe * eIm[i] + kIm * eRe[i]
      unsure[i] *= 1 - (share * trust * power).coerceIn(0f, 1f)
    }
    fft.run(sumRe, sumIm, true)
    for (i in 0 until FRAME) {
      if (i >= TAPS) sumRe[i] = 0f
      sumIm[i] = 0f
    }
    fft.run(sumRe, sumIm)
    for (i in 0 until FRAME) {
      path.re[i] += sumRe[i]
      path.im[i] += sumIm[i]
      unsure[i] = unsure[i] + 0.002f * (path.re[i] * path.re[i] + path.im[i] * path.im[i]) + 1e-7f
    }
    path.known = true
    return e
  }
}
