// NHR - Nahid Hasan Rayan
// Box.kt: holds what arrived during a round in memory only, until the app moves it into its encrypted store
package my.nhr.calls

import android.content.Context

// NHR: who called or wrote, from which app and when; there is no field for the words of a message, so they cannot be kept
data class Arrival(val id: String, val kind: String, val who: String, val app: String, val at: Long)

// NHR: box
object Box {
  private const val MAX = 200
  private const val PREFS = "nhr_calls"
  private const val UNTIL = "until"
  private val items = LinkedHashMap<String, Arrival>()

  // NHR: noting is on only until this time, so a round that was never ended cannot leave it running
  fun watchUntil(context: Context, until: Long) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(UNTIL, until).apply()
    if (until == 0L) synchronized(items) { items.clear() }
  }

  // NHR: is on
  fun isOn(context: Context, now: Long): Boolean =
    now < context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(UNTIL, 0L)

  // NHR: the same notice updated again replaces itself; the oldest goes first when full
  fun put(a: Arrival) = synchronized(items) {
    items.remove(a.id)
    items[a.id] = a
    while (items.size > MAX) items.remove(items.keys.first())
  }

  // NHR: hand everything over and keep nothing
  fun take(): List<Arrival> = synchronized(items) {
    val out = items.values.toList()
    items.clear()
    out
  }
}
