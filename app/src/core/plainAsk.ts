// NHR - Nahid Hasan Rayan
// plainAsk.ts: requests that were missed on a real phone, with the ways the speech engine wrote them; checked before anything else can misread them
import { tidy } from "./assistant";
import type { Command, Pending } from "./dialog";

type Lang = "en" | "ms";
// NHR: a request to carry out, an answer to give, or nothing
export type Plain = { command: Command } | { say: string; gate?: "golf_note" | "small_talk" } | { say: string; keep: true } | null;

const NINES = "(?:9 ?9 ?9|1 ?1 ?2|triple (?:nine|9)|(?:nine|9)(?: (?:nine|9)){2}|double (?:nine|9) (?:nine|9)|one one two|one double two)";
const PEOPLE = "(?:somebody|someone|anybody|anyone|people|help|a doctor|the doctor|doctor|the police|police|the hospital|hospital|the clubhouse|emergency|bomba)";
// NHR: a call for help in any of the ways it comes out; a wrong guess only opens the emergency page
const HELP = new RegExp(`^(?:please |can you |could you |quick |quickly |now |i need to |we need to )*(?:call|called|calls|calling|dial|dialled|ring|phone|cold|hubungi|panggil) (?:for )?(?:${NINES}|${PEOPLE}|(?:triple|tripple|treble|cripple|people|ripple|try pull) [a-z]+)(?: (?:now|know|no|please|quick|quickly|for me|for help|right now))*$|^${NINES}(?: (?:now|please))*$`);
// NHR: a plain "nine" in a score is "nine", never three of them
const ILL = /\b(?:i|we|he|she|my friend|my partner) (?:do not|don t|dont|did not|didn t|does not|doesn t|am not|m not|is not|isn t|not) (?:really |quite |very )?(?:feel(?:ing)?|felt) (?:so |too |very |that |really )?(?:good|well|great|ok|okay|fine|right|alright|myself)$|\bi (?:am|m|feel) (?:really |very |so |a bit |quite )?(?:unwell|not well(?= *$| and| today| now| at all)|too hot|overheated|light ?headed|going to faint|about to faint)\b|\bi feel (?:very |really |so )?hot and \w+$|\btak (?:sedap badan|berapa sihat)\b/;
const SINCE = /\bhow long (?:has it been|have (?:i|we) (?:been )?play(?:ed|ing)|have (?:i|we) been (?:out|here|going)|(?:am i|are we) playing|is (?:this|the|my) round|did (?:i|we) play)\b|^(?:it s been |time |how long |the time )?since (?:i|we) (?:have )?(?:started|start|began|begin|teed off)(?: (?:playing|play|the round|this round|golf))?$|\b(?:when|what time) did (?:i|we|this round|the round) (?:start|begin|tee off)\b|^berapa lama (?:saya|kami|kita) (?:sudah |dah )?(?:main|bermain)$/;
const NEED = /\b(?:what|which|how many) (?:score|scores|strokes|shots|should i (?:score|shoot)) (?:do|should|must|would) (?:i|we) (?:need|have to|get|make|shoot|aim for)\b|\bwhat (?:do|should) i (?:need|have) to (?:score|shoot|get)\b|\bwhat (?:is|s) (?:my|a good|the) (?:target|expected)(?: score)?\b|\bwhat should i (?:score|shoot)\b|^berapa skor (?:saya perlu|sasaran)/;
const LAB = /^(?:please |can you |now |and )*(?:open|show(?: me)?|see|go to|start|play|run|try|i want(?: to see| to try)?|let me see|give me|take me to) (?:me )?(?:(?:the|a|my|in|in the|on the|to|to the) )*(?:(?:shot|shut|short|shoot|shorter|shorts?|shout|chart|sharp) ?(?:lab|labs|left|lap|love|lamp|land|lad|lept|laugh|lob)|shortland|shotland|simulations?|simulator|simulated shot|swing (?:simulation|lab)|digital twin)(?: (?:now|please|of (?:it|the shot|the swing|my swing|a shot)))*$/;
const REHEARSE = /\b(?:simulat(?:e|ion|or|ing)|rehearse|rehearsal|try out)\b.*\b(?:this|the|that|next|each|a|every) hole\b|\bhow (?:do|should|would) i play this hole in the simulation\b|^(?:let me |i want to |can i )(?:simulate|rehearse)(?: (?:it|this|first|before (?:i|we) play))*$/;
const VOICE = /^(?:(?:yes|yeah|ok|okay|please|now|can you|could you|will you|just|i|i m|we|he|she|said|say|saying|told you|asked you|want you|need you|to|and|so) )*(?:change|switch|swap) (?:(?:to )?(?:your|the|a|another|different|other) )*(?:speaking )?voice(?: (?:please|now|mango))*$|^(?:another|different|other|new) voice(?: please)?$|^(?:your )?voice$/;
const HOW_APP = /^(?:tell me |show me |teach me |explain )?how (?:to|do i|do you|can i|do we|should i|does one) (?:use|work with|operate|navigate|start with|control) (?:this|the|your|my ?caddy|you|it|with this)(?: (?:app|application|thing|caddy|mango|phone))*$|^how (?:does|do) (?:this|the) (?:app|application|thing) works?$|^what (?:can|does) (?:this|the) app (?:do|does)$|^macam mana (?:nak )?guna (?:app|aplikasi) ini$/;
const RANGE = /^(?:what (?:is|s|are)|what does|explain|tell me about|define)(?: (?:a|an|the))? (?:laser )?range ?finders?(?: (?:do|mean|for))*$/;
const PAR = /^(?:(?:can you |please )?(?:explain|tell me|define)(?: to)?(?: me)? )?(?:what (?:does|do|is|s)|what the meaning of|(?:the )?meaning of|what is the meaning of|what s the meaning of|define|par)(?: (?:a|the))? ?(?:par|pa|pah|pars|part|pass|paw)? ?(?:(?:par|pa|part|pars) )?(?:mean|means|meaning|in golf|mean in golf)?$/;
const PAR_N = /\b(?:meaning of|what is|what s|what does|explain|define)(?: (?:a|the))? (?:par (?:three|four|five|3|4|5|tree|for|fore)|(?:three|four|five|3|4|5|for) ?par[ts]?)\b/;
const HOW_FAR = /^(?:so |and |ok |okay |tell me )*(?:how far|what distance|how long|how much)(?: is it)? (?:do|should|must|have|would) (?:i|we) (?:need to|have to|got to|want to|must)?(?: )?(?:hit|heat|eat|heed|hid|head|shoot|play)(?: (?:the|this|my|a|it|next))*(?: (?:ball|shot|one|it|here|now|from here))*$/;
const RULES = /^(?:please |can you |could you |you need to |i want you to |i want to |let me )*(?:teach|tell|explain|give|show|learn|know)(?: (?:to )?me)?(?: about)? (?:the )?(?:basic |main |simple |golf )*(?:rules?|laws)(?: (?:of|in|about|for) (?:the )?(?:golf|game|this game))?(?: please)?$|^what are the (?:basic |main )?rules(?: of (?:golf|the game))?$|^how (?:do you|to|do i) play golf$/;
const TALKED = /^(?:(?:please |can you )*(?:remember|keep|save|note|store)(?: down)? (?:our|this|the|all of our|my)(?: (?:whole|full|entire))? (?:conversation|talk|chat|discussion)s?(?: (?:all of it|please|for later))?|(?:our |the |this )?(?:conversation|chat)(?: all of it)?|do you (?:remember|keep) (?:our|this) (?:conversation|talk|chat))$/;
const READ = /^(?:please |can you )*(?:read|show|open|see|tell me)(?: me)? (?:our|the|this|my) (?:last |whole )?(?:conversation|talk|chat)s?(?: log)?$|^what (?:have|did) we (?:talk(?:ed)?|sp(?:oken?|eak)|discuss(?:ed)?)(?: about)?(?: (?:so far|today))?$/;
const MAKER = /^(?:and |so |tell me )*(?:who|hu) (?:builds?|built|makes?|made|bill|build|designs?|designed|creates?|created|develops?|developed|codes?|coded)(?: (?:you|this|the app|this app|it|mango|this application|my ?caddy|the caddy))+$/;
// NHR: the maker's own name as the engine writes it, asked about or said alone; "my name is" is left to the memory
const NAHID = /^(?:(?:who|what|hu) (?:is|s|was) |tell me about |about )?(?:nahid|naheed|nahit|nahiba|nahida|na he|nah he|nahi|not hid|nah hid) (?:(?:hasan|hassan|has an|has|san|husan|hasen) )?(?:rayan|ryan|rayhan|rayon|raya|rian)$/;

// NHR: "turn on the screen", from the dark resting screen; the engine often writes "scream" or "stream"
const SCREEN = /^(?:(?:please|can you|could you|now|ok|okay|mango) )*(?:(?:turn|switch|put|bring|light|wake)(?: (?:on|up|back|the|my|your))* (?:screen|scream|screens|stream|display|phone)(?: (?:back|up|on|again|now|please))*|(?:screen|scream|display) (?:back )?on|show(?: me)? (?:the )?(?:screen|display|app)|(?:hidupkan|buka) (?:skrin|paparan))$/;
// NHR: the main pages by their plain names, which are too short for the rest of the app to be sure about
const PLACES: [RegExp, Command][] = [
  [/^(?:play|home|the hole|hole|hole map|course map|main (?:page|screen))$/, { do: "go", tab: "play", view: "hole" }],
  [/^(?:rounds|my rounds|past rounds|old rounds|round history)$/, { do: "go", tab: "improve", view: "rounds" }],
  [/^(?:tees|tee page|tees page|tee choice)$/, { do: "go", tab: "improve", view: "tees" }],
  [/^(?:caddy|caddie|mango|chat|the chat)$/, { do: "go", tab: "caddy" }],
];
// NHR: the same request as a real phone wrote it: "darn on the screen", "dine on the screen", or only "turn on the"
const SCREEN_HEARD = /^(?:(?:please|now|mango) )*(?:(?:turned|turning|torn|tan|darn|diarn|diam|dine|done|down|dawn|don|town|turn|then|term) (?:on|down|the)(?: (?:the|my))?(?: (?:screen|screens|scream|stream|display))?|turn)$/;
// NHR: "birdie" and "bogey" are often written with the same word, so both are explained
export const EITHER = /^(?:what (?:is|s|does)|tell me what|explain|define|meaning of)(?: (?:is|a|an|the))* ?(?:body|bardy|birdy|burdy|purdy|buddy|bertie|birthday|bird|bardie)(?: (?:is|mean|means|in golf))*$/;
const GO = /^(?:(?:please|can you|now|ok|okay) )*(?:(?:go|open|show|take|switch|move|bring)(?: (?:me|back|up|to|the|my|please))* )?(?:the |my )?(.+?)(?: (?:page|tab|screen|please|now))*$/;
const SHOT = /^(?:(?:please|can you|now|ok|okay) )*(?:(?:hit|play|show|do|watch)(?: (?:it|that|this|the|shot|ball|me))* again|(?:hit|play|take)(?: (?:the|this|a))? (?:shot|ball|putt)|hit it|replay(?: (?:it|that|the shot))?|start the simulation|pukul(?: (?:lagi|bola|semula))*)(?: (?:please|now))*$/;
const DARK = /^(?:(?:please|can you|could you|now|ok|okay|mango) )*(?:(?:turn|switch) (?:off? (?:the |my )?(?:screen|scream|display)|(?:the |my )?(?:screen|scream|display) off)|(?:screen|scream|display) off|go (?:dark|black)|rest the screen|(?:matikan|tutup) (?:skrin|paparan))(?: (?:please|now))*$/;
// NHR: a fresh, precise position: "refresh the gps", "pinpoint me", "get my exact location"
const PINPOINT = new RegExp(`^(?:please |can you |could you |now |ok |okay |and |mango )*(?:(?:re ?fresh|re ?set|re ?start|update|fix|recheck|re check|check|re ?calibrate|sharpen|improve|correct|get|find|give me|take|lock)(?: (?:again|me|my|the|a|an|new|fresh|more|better|exact|precise|accurate|current))* ?(?:g ?p ?s|jeep ?(?:p ?)?s|location|position|spot|fix|reading|readings|satellites?)(?: (?:signal|position|location|reading|again|now|please|precisely|exactly|for me))*|pin ?point(?: (?:me|my|the|location|position|it|again|now|please))*|(?:precise|exact|accurate) (?:g ?p ?s|location|position|distance)(?: (?:please|now))*|(?:the )?(?:g ?p ?s|location|position|map) (?:is|s|seems|looks|has) (?:stuck|wrong|off|frozen|not moving|not right|old|lost)|(?:segar(?:kan)?|semak|kemas ?kini|betulkan|tepatkan|cari)(?: semula)? (?:g ?p ?s|lokasi|kedudukan|posisi)(?: (?:saya|sekarang|semula))*)$`);

// NHR: Malay requests that mean exactly the same as an English one
const SAME: [RegExp, string][] = [
  [/^(?:mula semula|mulakan semula|segar semula|hidupkan semula)(?: mango)?$/, "restart"],
  [/^(?:mulakan|mula|buka|buat) (?:satu )?kumpulan(?: baharu| baru)?$/, "start a group"],
  [/^(?:mulakan|mula) (?:satu )?pusingan(?: baharu| baru)?$/, "start a round"],
  [/^(?:tamatkan|tamat|habiskan) (?:pusingan|permainan)(?: ini)?$/, "end the round"],
  [/^(?:tunjuk|buka|baca) (?:perbualan|sembang)(?: kita)?$/, "show our conversation"],
  [/^(?:simulasi|makmal pukulan|buka simulasi|tunjuk simulasi)$/, "open the shot lab"],
  [/^(?:berapa skor (?:saya perlu|sasaran saya)|skor sasaran)$/, "what score do i need"],
];
// NHR: the English request a Malay one stands for, or null
export const sameInEnglish = (t: string, ms: boolean): string | null => {
  // NHR: "tukar ke Bahasa Melayu" heard with English ears keeps little more than these words
  const b = /(?:^| )(?:bahasa|bahsa|bahasah|bahas|basa|the hassan|bahasan) (mal[a-z]*|mel[a-z]*|mlay\w*|eng[a-z]*|ing[a-z]*)$/.exec(t);
  if (b && t.split(" ").length <= 7) return /^(?:eng|ing)/.test(b[1]!) ? "speak english" : "speak malay";
  const l = /^(?:(?:can|could|will|would) (?:you|we)|please|i want you to|let s|boleh (?:awak|anda|tak)?) ?(?:please )?(?:speak|talk|use|switch|change|go|cakap|guna|tukar)(?: back)?(?: in| to| into| ke| dalam)? ?(malay|melayu|bahasa melayu|english|bahasa inggeris|inggeris)(?: (?:please|now|again|instead))*$/.exec(t);
  if (l) return /eng|ing/.test(l[1]!) ? "speak english" : "speak malay";
  return ms ? SAME.find(([re]) => re.test(t))?.[1] ?? null : null;
};

// NHR: said to a waiting yes-or-no question, these are a clear yes in the question's own words: "Turn it on?" "Turn it on."
const SAME_WORDS: Partial<Record<Pending["kind"], RegExp>> = {
  confirm_online: /^(?:please |yes |ok |okay |just |then |so )*(?:turn (?:it|that|them) on|turn on|switch (?:it|that|them) on|switch on|do (?:it|that)|go ahead|allow it|enable it|i agree|agreed|hidupkan)(?: (?:please|now|mango))*$/,
  confirm_group: /^(?:please |yes |ok |okay |just |then |so )*(?:(?:start|open|join|leave|do|ask)(?: (?:it|that|them|him|her|now))+|go ahead|i agree|agreed|mulakan)(?: (?:please|now|mango))*$/,
  confirm_end: /^(?:please |yes |ok |okay |just )*(?:end (?:it|this|the round|this round)|finish (?:it|the round)|do it|go ahead)(?: (?:please|now|mango))*$/,
};
// NHR: true when the golfer says yes in the words of the question itself
export const yesInItsWords = (t: string, p: Pending | null): boolean => !!p && !!SAME_WORDS[p.kind]?.test(t);

// NHR: things said on a real phone on 27 December 2026 that mean a plainer request: the time, reading aloud, the lab, a club question
const MEANT: [RegExp, string][] = [
  [/^what (?:did|have) i (?:tell|told|ask|asked) you to (?:remember|keep|note)(?: down)?$/, "what do you remember about me"],
  [/^(?:(?:can you|please|now|just|ok|okay) )*(?:(?:tell|say|give|show|check|read|get)(?: (?:me|us))? )?(?:what )?(?:the |is the )?(?:current )?time(?: (?:it is|is it|now|please|right now))*$/, "what is the time"],
  [/^(?:(?:can you|please|now) )*(?:read|say)(?: (?:it|that|this))(?: (?:out|out loud|aloud|loud|again|to me|please))+$/, "say that again"],
  [/^(?:go )?(?:clothes|clothe|closed|cloth)$/, "close"],
  [/^(?:go|please go|now) ((?:turn|switch) (?:on|off) the (?:screen|scream))$/, "$1"],
  [/^(?:the |all |our |whole |my )*conversations?(?: (?:we had|all of it|history|so far|please))*$/, "remember our conversation"],
  [/^(?:i am|i m|i keep|i keep on) slicing(?: (?:the ball|it|again|everything))*$/, "how do i stop slicing"],
  [/^(?:i am|i m|my ball is|it s|it is) (?:stuck )?in (?:the|a) (?:greenside )?(?:bunker|sand)(?: (?:what (?:do|should) i do|help|now))*$/, "how do i get out of a bunker"],
  [/^(?:(?:why|y|whydriver|wy)(?: (?:the|that|this|a))? ?(?:driver|hybrid|wedge|putter|club|(?:\d|three|four|five|six|seven|eight|nine)[ -]?(?:iron|wood))?|club and why|and why)$/, "why"],
  [/^(?:(?:open|show|go|take|see|start|play|try|give|let|or|two|to|me|us|the|a|my|auto|now|please|mango|i want|want) )*(?:(?:shot|shots|short|shoot|shirt|shop|show|lab|lap|love|lapse|sort) (?:lab|lap|labs|love|laugh|live|shot|shots|short|laps)|(?:triad|try it|tried) (?:option|page|tab|part|button))$/, "open the shot lab"],
  [/^(?:start|begin|change|charge) (?:the|a|my) (?:match|game)(?: (?:first|now|please))*$/, "start a round"],
];
// NHR: the plainer request, or null when the words are already plain
export const plainerWords = (t: string): string | null => {
  for (const [re, to] of MEANT) if (re.test(t)) { const x = t.replace(re, to); return x === t ? null : x; }
  return null;
};

// NHR: "stop" is often written as "top"; alone, it is never about the swing
export const isStopMisheard = (t: string): boolean => /^(?:top|stob|stub|stopp)$/.test(t);

// NHR: a sentence that asks for something can never be the answer the caddy was waiting to learn
export const isRequest = (t: string): boolean => /^(?:please |can you |could you |now |ok |okay |and |so )*(?:teach|show|open|tell|explain|turn|switch|start|stop|change|give|take|go|play|read|help|let me|i want|i need|you need|check|find|call|repeat|restart|refresh|practi[cs]e|simulate|rehearse|record|save|score)\b/.test(t);

const RULES_TEXT = {
  en: "Play the ball as it lies, count every stroke, and the lowest score wins. Tee off first, then the player furthest from the hole goes next. Out of bounds or lost: one penalty, and play again from the same spot. Water: one penalty, and drop. Ask me about any one of them.",
  ms: "Pukul bola di mana ia berhenti, kira setiap pukulan, dan skor terendah menang. Luar sempadan atau hilang: satu penalti, pukul semula dari tempat asal. Air: satu penalti, kemudian jatuhkan bola.",
};

// NHR: the plain request in the words, or null; open is the question the caddy is waiting on. The words are already tidy, with the name taken off
export function plainAsk(t: string, c: { lang: Lang; pending: Pending | null; inRound: boolean; par: number; hole: number }): Plain {
  const ms = c.lang === "ms";
  if (HELP.test(t)) return { command: { do: "safety", event: "emergency" } };
  const place = GO.exec(t)?.[1];
  if (place) for (const [re, command] of PLACES) if (re.test(place) && (place !== "mango" && place !== "caddy" && place !== "caddie" || t !== place)) return { command };
  if (SHOT.test(t)) return { command: { do: "shot" } };
  if (DARK.test(t)) return { command: { do: "screen", on: false } };
  if (!c.pending && SCREEN_HEARD.test(t)) return { command: { do: "screen", on: true } };
  if (SCREEN.test(t)) return { command: { do: "screen", on: true } };
  if (PINPOINT.test(t)) return { command: { do: "pinpoint" } };
  if (ILL.test(t)) return { command: { do: "safety", event: "unwell" } };
  if (SINCE.test(t)) return { command: { do: "elapsed" } };
  if (NEED.test(t)) return { command: { do: "target" } };
  if (HOW_FAR.test(t)) return { command: { do: "distance" } };
  if (REHEARSE.test(t)) return { command: { do: "go", tab: "improve", view: "plan" } };
  if (LAB.test(t)) return { command: { do: "go", tab: "improve", view: "lab" } };
  if (VOICE.test(t)) return { command: { do: "voice", to: "other" } };
  if (HOW_APP.test(t)) return { command: { do: "help" } };
  if (READ.test(t)) return { command: { do: "log", how: "read" } };
  if (TALKED.test(t)) return { command: { do: "log", how: "open" } };
  if (RULES.test(t)) return { say: RULES_TEXT[c.lang], gate: "golf_note" };
  if (RANGE.test(t)) return { say: ms ? "Rangefinder ialah alat yang mengukur jarak ke bendera, biasanya dengan laser. Saya guna GPS untuk kerja yang sama." : "A rangefinder measures the distance to whatever you point it at, usually the flag, with a laser. I do the same job with GPS, and I tell you how far off I might be.", gate: "small_talk" };
  if (PAR_N.test(t)) {
    const n = /five|5/.test(t) ? 5 : /three|tree|3/.test(t) ? 3 : 4;
    return { say: ms ? `Par ${n} bermaksud pemain mahir dijangka siap dalam ${n} pukulan, termasuk dua putt.` : `A par ${n} is a hole a very good player should finish in ${n} strokes, two of them putts.`, gate: "small_talk" };
  }
  if (t !== "par" && /\b(?:par|pa|pah|pars)\b/.test(t) && PAR.test(t)) return { say: ms ? "Par ialah bilangan pukulan yang dijangka untuk satu lubang. Kurang satu ialah birdie, lebih satu ialah bogey." : "Par is the number of strokes a very good player should need. One less is a birdie, one more is a bogey.", gate: "small_talk" };
  if (NAHID.test(t) && !c.pending) return { say: ms ? "Nahid Hasan Rayan yang membina saya. Dia belajar kejuruteraan perisian di UTM Kuala Lumpur." : "Nahid Hasan Rayan made me. He studies software engineering at UTM Kuala Lumpur, and he taught me to say when I'm not sure. I'm biased, so ask his professor.", gate: "small_talk" };
  if (!c.pending && /^(?:but )?(?:i am|i m|we are|we re) not playing(?: (?:now|yet|today|right now|at the moment|golf))*$/.test(t)) return { say: ms ? 'Tiada masalah. Tanya apa sahaja tentang golf, atau kata "buka makmal pukulan".' : 'No problem. Ask me anything about golf, or say "open the shot lab".', gate: "small_talk" };
  if (!c.pending && /^(?:\d{1,3}|(?:(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|and) ?)+) (?:meters?|metres?|yards?)$/.test(t)) return { say: ms ? 'Itu satu jarak. Kata "kayu apa", dan saya pilih dari tempat anda berdiri.' : 'That sounds like a distance. Say "what club", and I\'ll choose one from where you stand.', gate: "small_talk" };
  if (MAKER.test(t)) return { say: ms ? "Nahid Hasan Rayan yang membina saya di Kuala Lumpur." : "Nahid Hasan Rayan built me in Kuala Lumpur.", gate: "small_talk" };
  if (/^(?:talk|talking|speak|say something)(?: (?:to me|mango|now))*$/.test(t)) return { say: ms ? "Saya dengar. Apa yang anda perlukan?" : "I'm listening. What do you need?", gate: "small_talk" };
  // NHR: "one" by itself is far more often the start of something than a hole in one
  if (/^(?:one|1|won)$/.test(t) && !c.pending) return { say: ms ? "Saya hanya dengar satu. Sebut semuanya sekali lagi?" : "I only caught one. Say all of it again?", keep: true };
  // NHR: the first letters of a word that was cut off
  if (/^(?:re|ma|wha|ho|sho|sco|i|th|st|be|de)$/.test(t) && !c.pending) return { say: ms ? "Saya terlepas selebihnya. Cakap sekali lagi?" : "I only caught the start of that. Say it again?", keep: true };
  return null;
}

// NHR: how long, in words a person would use
export function spanText(minutes: number, lang: Lang): { text: string; facts: number[] } {
  const m = Math.max(0, Math.round(minutes)), h = Math.floor(m / 60), r = m % 60, ms = lang === "ms";
  if (m < 1) return { text: ms ? "kurang seminit" : "less than a minute", facts: [] };
  const hours = h ? (ms ? `${h} jam` : `${h} ${h === 1 ? "hour" : "hours"}`) : "", mins = r ? (ms ? `${r} minit` : `${r} ${r === 1 ? "minute" : "minutes"}`) : "";
  return { text: [hours, mins].filter(Boolean).join(ms ? " " : " and "), facts: [...(h ? [h] : []), ...(r ? [r] : [])] };
}

// NHR: the words of a sentence ready to be matched
export const plainWords = (x: string): string => tidy(x);
