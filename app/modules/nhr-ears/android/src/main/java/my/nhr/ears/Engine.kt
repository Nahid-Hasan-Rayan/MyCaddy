// NHR - Nahid Hasan Rayan
// Engine.kt: turns sound into words with a model that is part of the app, so no speech service on the phone is needed
package my.nhr.ears

import android.content.Context
import com.k2fsa.sherpa.onnx.EndpointConfig
import com.k2fsa.sherpa.onnx.EndpointRule
import com.k2fsa.sherpa.onnx.OnlineModelConfig
import com.k2fsa.sherpa.onnx.OnlineRecognizer
import com.k2fsa.sherpa.onnx.OnlineRecognizerConfig
import com.k2fsa.sherpa.onnx.OnlineTransducerModelConfig

const val RATE = 16000

// NHR: engine; loaded once, kept while the app runs
object Engine {
  @Volatile private var made: OnlineRecognizer? = null

  // NHR: the order of the words in wake.bin
  const val NAME = 0
  const val STOP = 1
  @Volatile private var known: WakeModel? = null

  // NHR: whether it is loaded already
  val isReady: Boolean get() = made != null && known != null

  // NHR: a fresh pair of ears for the name and for "stop"; the weights are read once
  @Synchronized
  fun words(context: Context): Wake = Wake(known ?: WakeModel(context.applicationContext.assets.open("wake.bin")).also { known = it })

  // NHR: forgets the loaded engine, so the next use loads it afresh, and hands the old one back to be freed
  @Synchronized
  fun renew(): OnlineRecognizer? {
    val old = made
    made = null
    known = null
    return old
  }

  // NHR: takes a second or two the first time, so it is never called on the main thread
  @Synchronized
  fun get(context: Context): OnlineRecognizer = made ?: OnlineRecognizer(
    assetManager = context.applicationContext.assets,
    config = OnlineRecognizerConfig(
      modelConfig = OnlineModelConfig(
        transducer = OnlineTransducerModelConfig(
          encoder = "ears/encoder.onnx",
          decoder = "ears/decoder.onnx",
          joiner = "ears/joiner.onnx",
        ),
        tokens = "ears/tokens.txt",
        numThreads = 2,
      ),
      // NHR: half a second of quiet after words ends the sentence; the last rule cuts talk that never pauses
      endpointConfig = EndpointConfig(
        rule1 = EndpointRule(false, 2.4f, 0f),
        rule2 = EndpointRule(true, 0.5f, 0f),
        rule3 = EndpointRule(false, 0f, 20f),
      ),
      enableEndpoint = true,
    ),
  ).also { made = it }
}
