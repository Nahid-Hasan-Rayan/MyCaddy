// NHR - Nahid Hasan Rayan
// Mine.kt: learns on the phone how this golfer says the caddy's name, from a few recordings that are deleted straight afterwards
package my.nhr.ears

import android.content.Context
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Random
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.sqrt

private const val FILE = "own-name.bin"
private const val KIND = 0x4E415931
// NHR: each recording is learned four times, with noise this much quieter than the voice, in decibels
private val NOISE = intArrayOf(32, 18, 10, 8)
// NHR: how strongly the examples pull against staying simple; and how many rounds of learning (checked against a reference in tools/wake/own.py)
private const val PULL = 104f
private const val ROUNDS = 400
// NHR: a recording that the others do not explain is left out, and this many must be left (proposals)
private const val FITS = 0.3f
private const val LEAST = 4
private const val HINT = 0.02f

// NHR: one set of weights over the numbers in the middle of the network
class Mine(private val mean: FloatArray, private val scale: FloatArray, private val w: FloatArray, private val b: Float) {
  fun like(x: FloatArray): Float {
    var y = b
    for (i in w.indices) y += w[i] * (x[i] - mean[i]) / scale[i]
    return 1 / (1 + exp(-y))
  }

  private fun write(f: File) {
    val part = File(f.path + ".new")
    DataOutputStream(part.outputStream().buffered()).use { o ->
      o.writeInt(KIND)
      o.writeInt(w.size)
      for (a in listOf(mean, scale, w)) a.forEach(o::writeFloat)
      o.writeFloat(b)
    }
    if (!part.renameTo(f)) throw IllegalStateException("not saved")
  }

  // NHR: one moment that ends just after the word, with how sure the general network is of it
  private class Seen(val inner: FloatArray, val sure: Float)

  companion object {
    private fun file(c: Context) = File(c.applicationContext.filesDir, FILE)
    fun exists(c: Context): Boolean = file(c).exists()
    fun forget(c: Context) {
      file(c).delete()
      Engine.model(c).mine = null
    }

    fun read(c: Context): Mine? = try {
      DataInputStream(file(c).inputStream().buffered()).use { d ->
        require(d.readInt() == KIND)
        val n = d.readInt()
        require(n in 1..4096)
        val part = { FloatArray(n) { d.readFloat() } }
        Mine(part(), part(), part(), d.readFloat())
      }
    } catch (e: Exception) {
      null
    }

    // NHR: how sure it is of each recording when taught by the others; empty when they do not fit together, and then nothing is changed
    fun learn(c: Context, files: List<String>): List<Double> {
      val model = Engine.model(c)
      val clips = files.map { word(sound(File(it.removePrefix("file://")))) }
      val r = Random(5)
      val seen = clips.map { x -> if (x == null) emptyList() else NOISE.mapIndexed { i, q -> moments(model, x, q, i, r) } }
      // NHR: what the general network never takes for the name at all was something else
      val usable = seen.map { s -> s.isNotEmpty() && (s[0].maxOfOrNull { it.sure } ?: 0f) > HINT }
      val others = Others.read(c)
      val how = seen.indices.map { i ->
        if (!usable[i]) 0f else {
          val rest = seen.filterIndexed { k, _ -> k != i && usable[k] }.flatten().flatten().map { it.inner }
          if (rest.size < 6) 0f else fit(rest, others).let { m -> seen[i][0].map { m.like(it.inner) }.sortedDescending().let { it.getOrElse(1) { _ -> it.getOrElse(0) { 0f } } } }
        }
      }
      val good = seen.filterIndexed { i, _ -> how[i] > FITS }
      if (good.size < LEAST) return emptyList()
      val m = fit(good.flatten().flatten().map { it.inner }, others)
      m.write(file(c))
      model.mine = m
      return how.map { it.toDouble() }
    }

    // NHR: plain samples of a sound file this app wrote
    private fun sound(f: File): ShortArray {
      val raw = f.readBytes()
      if (raw.size <= 44) return ShortArray(0)
      return ShortArray((raw.size - 44) / 2).also { ByteBuffer.wrap(raw, 44, raw.size - 44).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(it) }
    }

    // NHR: only the word, without the quiet around it; null when it is too short or too long to be the name
    private fun word(x: ShortArray): FloatArray? {
      val step = RATE / 100
      val loud = FloatArray(x.size / step) { i ->
        var s = 0f
        for (k in 0 until step) s += (x[i * step + k] / 32768f).let { it * it }
        sqrt(s / step)
      }
      if (loud.isEmpty()) return null
      val floor = loud.sorted()[loud.size / 10]
      val line = max(loud.max() * 0.06f, floor * 3)
      val from = loud.indexOfFirst { it > line }
      val to = loud.indexOfLast { it > line }
      if (from < 0 || to - from !in 25..220) return null
      val a = max(0, from - 2) * step
      val z = minOf(x.size, (to + 2) * step)
      var peak = 1f
      for (i in a until z) peak = max(peak, abs(x[i].toFloat()))
      return FloatArray(z - a) { x[a + it] / peak * 0.5f }
    }

    // NHR: plays the word to the network after some quiet, each time at another point of its 80 ms step, and keeps the moments around the one most like the name
    private fun moments(model: WakeModel, x: FloatArray, below: Int, turn: Int, r: Random): List<Seen> {
      // NHR: long enough that nothing is left of the perfect silence before it; otherwise the start of any sound would be learned as part of the name
      val lead = RATE * 21 / 10 + turn * RATE / 50
      val all = FloatArray(lead + x.size + RATE * 2 / 5)
      x.copyInto(all, lead)
      var p = 0f
      for (v in x) p += v * v
      val gain = sqrt(p / x.size) * Math.pow(10.0, -below / 20.0).toFloat()
      // NHR: low rumble like wind and rooms, not hiss: every sample leans on the one before
      var low = 0f
      for (i in all.indices) {
        low = 0.9f * low + r.nextGaussian().toFloat()
        all[i] += low * 0.436f * gain
      }
      val wake = Wake(model)
      val out = ArrayList<Seen>()
      val step = RATE / 100
      val part = ShortArray(step)
      var at = 0
      while (at + step <= all.size) {
        for (i in 0 until step) part[i] = (all[at + i].coerceIn(-1f, 1f) * 32767).toInt().toShort()
        at += step
        if (wake.hear(part, step)) out.add(Seen(wake.inner.copyOf(), wake.now()))
      }
      val top = out.indices.maxByOrNull { out[it].sure } ?: return emptyList()
      return out.subList(max(0, top - 1), minOf(out.size, top + 2)).toList()
    }

    // NHR: learns to tell the examples from many other sounds, with both sides counting the same
    private fun fit(yes: List<FloatArray>, no: Others): Mine {
      val n = no.size
      val rows = yes.map { x -> FloatArray(n) { (x[it] - no.mean[it]) / no.scale[it] } }
      val w = FloatArray(n)
      var b = 0f
      val g = FloatArray(n)
      val m1 = FloatArray(n + 1)
      val m2 = FloatArray(n + 1)
      val a = 0.5f * PULL / rows.size
      val z = 0.5f * PULL / no.rows.size
      for (t in 1..ROUNDS) {
        w.copyInto(g)
        var gb = 0f
        fun side(list: List<FloatArray>, want: Float, much: Float) {
          for (x in list) {
            var y = b
            for (i in 0 until n) y += w[i] * x[i]
            val e = (1 / (1 + exp(-y)) - want) * much
            for (i in 0 until n) g[i] += e * x[i]
            gb += e
          }
        }
        side(rows, 1f, a)
        side(no.rows, 0f, z)
        val rate = 0.05f * (1 - t / (ROUNDS + 1f))
        val c1 = 1 - Math.pow(0.9, t.toDouble()).toFloat()
        val c2 = 1 - Math.pow(0.999, t.toDouble()).toFloat()
        for (i in 0..n) {
          val v = if (i == n) gb else g[i]
          m1[i] = 0.9f * m1[i] + 0.1f * v
          m2[i] = 0.999f * m2[i] + 0.001f * v * v
          val d = rate * (m1[i] / c1) / (sqrt(m2[i] / c2) + 1e-8f)
          if (i == n) b -= d else w[i] -= d
        }
      }
      return Mine(no.mean, no.scale, w, b)
    }
  }
}

// NHR: other people's words and outdoor sounds as the network sees them, so the golfer's own way is not taken too widely; made by tools/wake/own.py
private class Others(val mean: FloatArray, val scale: FloatArray, val rows: List<FloatArray>) {
  val size: Int get() = mean.size

  companion object {
    fun read(c: Context): Others = DataInputStream(c.applicationContext.assets.open("others.bin").buffered()).use { d ->
      val rows = d.readInt()
      val n = d.readInt()
      val part = { FloatArray(n) { d.readFloat() } }
      val mean = part()
      val scale = part()
      val top = part()
      val raw = ByteArray(rows * n).also { d.readFully(it) }
      Others(mean, scale, List(rows) { i -> FloatArray(n) { k -> ((raw[i * n + k].toInt() and 255) / 255f * top[k] - mean[k]) / scale[k] } })
    }
  }
}
