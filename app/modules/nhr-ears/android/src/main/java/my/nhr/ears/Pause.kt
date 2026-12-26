// NHR - Nahid Hasan Rayan
// Pause.kt: tells a golfer who is thinking of the number from one who has finished, so the end of the sentence is not cut off
package my.nhr.ears

// NHR: a sentence that is clearly not over waits this many blocks longer, a good second (proposal)
internal const val THINKING = 18
private const val HOLE = "(?:hole|hold|whole|hall|home|hill)"
private val OPEN = Regex(
  "(?:^| )(?:is|i|a|an|the|to|for|on|my|of|and|with|at|than|hole number)$" +
    "|(?<!is |s |show |me |see |open )(?<![a-z])(?:my|the) (?:score|school|point|points)(?: (?:for|on|at) (?:this |the )?$HOLE(?: \\w+)?)?$" +
    "|(?:^| )(?:go|jump|move|take me|skip) (?:back )?to (?:the )?$HOLE$" +
    "|(?:^| )i (?:just |only |have )*(?:scored|got|made|took|shot|had|finished with)$" +
    "|(?:^| )(?:put me down|write down|save|record|which|what|how|open|show me)$",
)

// NHR: whether the golfer is probably still going to say something
internal fun goingOn(text: String): Boolean =
  OPEN.containsMatchIn(text.lowercase().replace(Regex("[^a-z0-9 ]"), "").trim())
