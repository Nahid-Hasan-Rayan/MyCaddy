// NHR - Nahid Hasan Rayan
// Wake.kt: knows the caddy's name and the word "stop" by their sound, without writing anything down
package my.nhr.ears

import java.io.DataInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.sin

// NHR: numbers per moment of sound, one moment every 80 ms, and how many moments a word is judged on
const val SIZE = 96
const val SPAN = 16
private const val BANDS = 32
private const val FFT = 512
private const val HOP = 160
private const val WINDOW = 400

// NHR: below this it is not the name for anybody, so the golfer's own way is not asked about
const val HALFWAY = 0.05f

// NHR: the weights, read once from the app's own files
class WakeModel(input: InputStream) {
  class Layer(val pool: Boolean, val time: Int, val freq: Int, val from: Int, val to: Int, val w: FloatArray, val b: FloatArray)
  class Word(val name: String, val mean: FloatArray, val scale: FloatArray, val hidden: Int, val a: FloatArray, val ab: FloatArray, val m: FloatArray, val mb: FloatArray, val o: FloatArray, val ob: FloatArray)

  private val d = DataInputStream(input.buffered())
  private fun int() = Integer.reverseBytes(d.readInt())
  private fun floats(n: Int): FloatArray {
    val raw = ByteArray(n * 4)
    d.readFully(raw)
    return FloatArray(n).also { ByteBuffer.wrap(raw).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer().get(it) }
  }

  @Volatile internal var quiet: Quiet? = null
  // NHR: what was learned from the golfer's own voice, if anything was
  @Volatile var mine: Mine? = null
  val bank: FloatArray
  val layers: List<Layer>
  val words: List<Word>

  init {
    d.use {
      require(int() == 0x5243484E) { "not a wake file" }
      bank = floats((FFT / 2 + 1) * BANDS)
      layers = List(int()) {
        if (int() == 1) Layer(true, int(), 2, 0, 0, FloatArray(0), FloatArray(0))
        else {
          val t = int(); val f = int(); val from = int(); val to = int()
          Layer(false, t, f, from, to, floats(t * f * from * to), floats(to))
        }
      }
      words = List(int()) {
        val name = ByteArray(int()).also { d.readFully(it) }.toString(Charsets.US_ASCII)
        val h = int()
        Word(name, floats(SIZE), floats(SIZE), h, floats(SPAN * SIZE * h), floats(h), floats(h * h), floats(h), floats(h), floats(1))
      }
    }
  }
}

// NHR: everything the ears remember after a while of silence
class Quiet(val steps: List<Pair<Int, List<FloatArray>>>, val moments: List<FloatArray>, val seen: Int, val sound: FloatArray, val filled: Int)

// NHR: out[at + j] += x * w[from + j]; written this way round so the phone can do several at once
private fun addTimes(out: FloatArray, at: Int, w: FloatArray, from: Int, n: Int, x: Float) {
  for (j in 0 until n) out[at + j] += x * w[from + j]
}

// NHR: blocks of quiet before the network rests, and blocks of sound kept meanwhile (proposals)
private const val REST_AFTER = 25
private const val KEPT = 6

// NHR: listens to one stream of sound; each step works only on what is new, so it costs little battery
class Wake(private val model: WakeModel) {
  // NHR: one step of the network, keeping the few moments it still needs
  private inner class Step(val l: WakeModel.Layer, val bands: Int, val channels: Int, val last: Boolean, val next: ((FloatArray) -> Unit)) {
    val past = Array(if (l.pool) l.time else l.time) { FloatArray(bands * channels) }
    var held = 0
    val out = FloatArray(if (l.pool) bands / 2 * channels else bands * l.to)

    fun push(x: FloatArray) {
      if (held == past.size) {
        // NHR: the oldest moment makes room; only references move
        val first = past[0]
        for (i in 1 until past.size) past[i - 1] = past[i]
        past[past.size - 1] = first
        held--
      }
      x.copyInto(past[held++])
      if (held < past.size) return
      if (l.pool) {
        for (f in 0 until bands / 2) for (c in 0 until channels) {
          var m = -Float.MAX_VALUE
          for (p in past) m = max(m, max(p[2 * f * channels + c], p[(2 * f + 1) * channels + c]))
          out[f * channels + c] = m
        }
        held = 0
      } else {
        val side = l.freq / 2
        for (f in 0 until bands) {
          l.b.copyInto(out, f * l.to)
          for (t in 0 until l.time) for (k in 0 until l.freq) {
            val g = f + k - side
            if (g < 0 || g >= bands) continue
            val w = (t * l.freq + k) * l.from * l.to
            for (c in 0 until l.from) addTimes(out, f * l.to, l.w, w + c * l.to, l.to, past[t][g * l.from + c])
          }
        }
        if (!last) for (i in out.indices) {
          val v = out[i]
          out[i] = if (v >= 0) v else max(0.2f * v, -0.4f)
        }
      }
      next(out)
    }
  }

  private val first: Step
  private val steps = ArrayList<Step>()
  private val moments = Array(SPAN) { FloatArray(SIZE) }
  private var seen = 0
  private val score = FloatArray(model.words.size)
  private val before = FloatArray(model.words.size)
  private var fresh = false
  private var rest = 0
  private val hann = FloatArray(WINDOW) { (0.5 - 0.5 * cos(2 * PI * it / WINDOW)).toFloat() }
  private val re = FloatArray(FFT)
  private val im = FloatArray(FFT)
  private val turnRe = FloatArray(FFT / 2) { cos(2 * PI * it / FFT).toFloat() }
  private val turnIm = FloatArray(FFT / 2) { (-sin(2 * PI * it / FFT)).toFloat() }
  private val sound = FloatArray(FFT)
  private var filled = 0
  private val mel = FloatArray(BANDS)
  // NHR: how much it was like the golfer's own way of saying the name, now and a moment ago
  private var own = 0f
  private var ownBefore = 0f
  // NHR: the numbers in the middle of the network at this moment; teaching works on them
  val inner = FloatArray(model.words[0].hidden)

  init {
    var next: (FloatArray) -> Unit = { x -> moment(x) }
    val shapes = ArrayList<Pair<Int, Int>>()
    var bands = BANDS
    var channels = 1
    for (l in model.layers) {
      shapes.add(bands to channels)
      if (l.pool) bands /= 2 else channels = l.to
    }
    var step: Step? = null
    for (i in model.layers.indices.reversed()) {
      val s = Step(model.layers[i], shapes[i].first, shapes[i].second, i == model.layers.size - 1, next)
      steps.add(s)
      next = s::push
      step = s
    }
    first = step!!
    warm()
  }

  // NHR: starts as if it had been quiet for a while, so a word can be known from the first second; worked out once
  private fun warm() {
    val q = model.quiet
    if (q == null) {
      hear(ShortArray(RATE * 5 / 2), RATE * 5 / 2)
      model.quiet = Quiet(steps.map { s -> s.held to s.past.map { it.copyOf() } }, moments.map { it.copyOf() }, seen, sound.copyOf(), filled)
      return
    }
    steps.forEachIndexed { i, s ->
      s.held = q.steps[i].first
      q.steps[i].second.forEachIndexed { k, x -> x.copyInto(s.past[k]) }
    }
    q.moments.forEachIndexed { i, x -> x.copyInto(moments[i]) }
    seen = q.seen
    q.sound.copyInto(sound)
    filled = q.filled
  }

  private fun moment(x: FloatArray) {
    x.copyInto(moments[seen++ % SPAN])
    fresh = true
    if (rest > 0) rest--
    if (seen < SPAN || rest > 0) return
    model.words.forEachIndexed { i, w ->
      before[i] = score[i]
      score[i] = judge(w)
    }
    ownBefore = own
    own = model.mine?.let { if (score[0] > HALFWAY) it.like(inner) else 0f } ?: 0f
  }

  // NHR: two moments in a row must agree here too
  fun mine(): Float = minOf(own, ownBefore)

  private fun judge(w: WakeModel.Word): Float {
    val h = w.ab.copyOf()
    for (t in 0 until SPAN) {
      val m = moments[(seen + t) % SPAN]
      for (c in 0 until SIZE) addTimes(h, 0, w.a, (t * SIZE + c) * w.hidden, w.hidden, (m[c] - w.mean[c]) / w.scale[c])
    }
    for (c in h.indices) if (h[c] < 0) h[c] = 0f
    if (w === model.words[0]) h.copyInto(inner)
    val g = w.mb.copyOf()
    for (c in h.indices) if (h[c] > 0) addTimes(g, 0, w.m, c * w.hidden, w.hidden, h[c])
    var y = w.ob[0]
    for (c in g.indices) if (g[c] > 0) y += g[c] * w.o[c]
    return 1 / (1 + exp(-y))
  }

  // NHR: how much of each pitch is in the last 25 ms
  private fun frame() {
    java.util.Arrays.fill(im, 0f)
    java.util.Arrays.fill(re, 0f)
    val pad = (FFT - WINDOW) / 2
    for (i in 0 until WINDOW) re[pad + i] = sound[pad + i] * hann[i]
    var j = 0
    for (i in 1 until FFT) {
      var bit = FFT shr 1
      while (j and bit != 0) {
        j = j xor bit
        bit = bit shr 1
      }
      j = j xor bit
      if (i < j) {
        val r = re[i]
        re[i] = re[j]
        re[j] = r
      }
    }
    var n = 2
    while (n <= FFT) {
      val half = n / 2
      val skip = FFT / n
      var i = 0
      while (i < FFT) {
        for (k in 0 until half) {
          val a = i + k
          val b = a + half
          val c = turnRe[k * skip]
          val s = turnIm[k * skip]
          val x = re[b] * c - im[b] * s
          val y = re[b] * s + im[b] * c
          re[b] = re[a] - x
          im[b] = im[a] - y
          re[a] += x
          im[a] += y
        }
        i += n
      }
      n *= 2
    }
    java.util.Arrays.fill(mel, 0f)
    for (f in 2..121) addTimes(mel, 0, model.bank, f * BANDS, BANDS, re[f] * re[f] + im[f] * im[f])
    for (b in 0 until BANDS) mel[b] = log10(max(mel[b], 10f)) + 2
    first.push(mel)
  }

  // NHR: takes sound as the microphone gives it; true when there are new scores
  fun hear(x: ShortArray, n: Int): Boolean {
    fresh = false
    for (i in 0 until n) {
      sound[filled++] = x[i].toFloat()
      if (filled == FFT) {
        frame()
        sound.copyInto(sound, 0, HOP, FFT)
        filled = FFT - HOP
      }
    }
    return fresh
  }

  // NHR: sound put aside while nobody speaks, for the start of the first word
  private val aside = ArrayDeque<ShortArray>()
  private var asleep = false
  private var still = 0

  // NHR: the same, but the network rests while the room is quiet, which is most of a round. sound says whether anything stands out from the quiet.
  // NHR: on waking it starts as after a silence and hears the last moments again, so the beginning of the name is not lost
  fun hearOrRest(x: ShortArray, n: Int, sound: Boolean): Boolean {
    still = if (sound) 0 else still + 1
    if (still > REST_AFTER) {
      if (!asleep) forget()
      asleep = true
      aside.addLast(x.copyOf(n))
      if (aside.size > KEPT) aside.removeFirst()
      return false
    }
    if (asleep) {
      asleep = false
      rest = 0
      warm()
      while (aside.isNotEmpty()) aside.removeFirst().let { hear(it, it.size) }
    }
    return hear(x, n)
  }

  // NHR: how sure it is that a word was just said, from 0 to 1; a word lasts longer than one moment, so two in a row must agree
  fun sure(word: Int): Float = minOf(before[word], score[word])

  // NHR: how sure it is of the name at this very moment
  fun now(): Float = score[0]

  // NHR: how sure it was when the word was taken, for the voice check
  var lastSure = 0f
    private set

  // NHR: after a word was taken, it must be said again to count again
  fun forget() {
    lastSure = score.indices.maxOf { sure(it) }
    rest = SPAN * 3 / 4
    java.util.Arrays.fill(score, 0f)
    java.util.Arrays.fill(before, 0f)
    own = 0f
    ownBefore = 0f
  }
}
