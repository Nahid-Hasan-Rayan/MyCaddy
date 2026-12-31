// NHR - Nahid Hasan Rayan
// lines.ts: everything the caddy may need to say in its own voice, for speak.py to record; run: npx tsx tools/voice/lines.ts lines.json
import { readFileSync, writeFileSync } from "node:fs";
import { ENTRIES, ASKS, offer } from "../../app/src/brain/think";
import { WORLD_LINES } from "../../app/src/brain/world";
import { BANTER_LINES } from "../../app/src/core/banter";
import { OFTEN } from "../../app/src/core/askedOften";
import { ASKED } from "../../app/src/core/soundalike";
import { ON_SCREEN, pieceKey, spokenText } from "../../app/src/core/voicePack";
import { COMMON } from "../../app/src/core/reminders";
import { FEASTS, ZONES } from "../../app/src/core/general";
import { STORY } from "../../app/src/core/about";
import { KNOWN } from "../../app/src/core/golfPro";
import { PEOPLE } from "./names";
import { SCENES } from "../../app/src/core/tour";

const app = new URL("../../app/src/", import.meta.url);
const lines = new Map<string, string>();
const add = (text: string, key = pieceKey(spokenText(text))) => { if (key && !lines.has(key)) lines.set(key, spokenText(text)); };

for (const e of Object.values(ENTRIES)) add(e.answer);
for (const id of [...Object.keys(ENTRIES).map((k) => `k:${k}`), ...Object.keys(ASKS).map((k) => `r:${k}`)]) add(`${offer(id)}?`);

// NHR: humour and general knowledge; a reply of several sentences is kept whole and in parts
for (const x of [...BANTER_LINES, ...WORLD_LINES, ...KNOWN.map((k) => k[2]), ...STORY.map((s) => s.en)]) add(x);
for (const x of ["I'm back, and I'm listening.", "I keep missing you. Say \"refresh\", and I'll restart my ears.", "Press on it firmly with something clean, and keep pressing.", "If it doesn't stop in ten minutes, or you feel faint, call 999.", "Stop there, and don't swing through pain.", "Rest it and cool it.", "If you can't move it, can't stand on it, or it looks out of shape, get help or call 999.", "Good morning.", "Good afternoon.", "Good evening.", "Ask \"how far\", tell me your score, or just talk.", "Sorry about that. Try asking it another way.", "That's nearly all I have.", "I work in English and Malay.", "Keep the good ones for the holes with no water.", "One day. Christmas is tomorrow.", "I count strokes for a living, so I have to be strict.", "One extra day for golf.", "It's the capital.", "I counted them one by one:", "There's no ordinary number for that. Mathematicians call it i, the imaginary one. Like my best round.", ...["Konnichiwa", "Bonjour", "Hola", "Namaste", "Ni hao", "Annyeong haseyo", "Marhaba", "Hallo", "Ciao"].map((h) => `${h}.`)]) add(x);
for (const x of [...ASKED, ...OFTEN]) add(`Did you say, ${x}?`);

for (const x of [...PEOPLE, "thousand", "hundred", "point", ON_SCREEN.en.some, ON_SCREEN.en.all]) add(x);

// NHR: fixed English replies are read from the source, so a new reply is recorded without listing it here
const MALAY = /\b(sasar|hayunan|lancar|saya|anda|tidak|tak|yang|untuk|dan|lubang|boleh|kata|ini|itu|baik|belum|kayu|mod|jarak|tiada|padang|main|pukul|dengan|dalam|ialah|semua|lagi|dimatikan|dihidupkan|bola|cuaca|hari|pusat|sila|semasa|telefon|peraturan|jika|adakah|sila|suara|berapa|satu|pemain|tanya|rehat|sasaran|kedi|masih|kita|mari|bagus|cuba|awak|sudah|hanya|keluar|kunci|dibuka|permintaan|penganjur|kod|kumpulan|panggilan|mesej|ditolak|masuk)\b/i;
for (const f of ["core/dialog.ts", "core/smalltalk.ts", "core/general.ts", "core/voiceSettings.ts", "core/caddy.ts", "core/callText.ts", "core/leaders.ts", "core/lesson.ts", "core/phrases.ts", "core/online.ts", "core/sky.ts", "core/plainAsk.ts", "core/heat.ts", "core/skies.ts", "core/spokenGroup.ts", "core/missed.ts", "screens/VoiceGlobal.tsx", "screens/Conversation.tsx", "screens/Play.tsx", "screens/Safety.tsx", "state.tsx"]) {
  const src = readFileSync(new URL(f, app), "utf8").split("\n").filter((l) => !/^\s*(\/\/|import)/.test(l)).join("\n");
  for (const m of src.matchAll(/"((?:[^"\\\n]|\\.){4,400})"|'((?:[^'\\\n]|\\.){4,400})'|`([^`\n]{4,400})`/g)) {
    const t = (m[1] ?? m[2] ?? m[3]!).replace(/\\(["'])/g, "$1").replace(/(?<!\$)\{name\}/g, "Mango").replaceAll("${c.caddyName}", "Mango").trim();
    if (!/^"?[A-Z][A-Za-z' ]/.test(t) || !/[.!?]["']?$/.test(t) || MALAY.test(t) || /=>|<\/|\{\{|\\b|" ?[:?)]|[=!]=/.test(t)) continue;
    if (!t.includes("${")) { if (t.split(" ").length <= 45) add(t); }
    for (const s of t.match(/[^.!?]+[.!?]+["']?/g) ?? []) if (!s.includes("${") && !s.includes("}") && /^\s*"?[A-Z]/.test(s)) add(s);
  }
}

const MONTHS = "January February March April May June July August September October November December".split(" ");
const DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
const NTH = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first".split(" ");
// NHR: what golfers ask to be reminded of, whole; and everyday words, kept apart under "w:", for a reminder nobody thought of
for (const x of COMMON) add(`${x.charAt(0).toUpperCase()}${x.slice(1)}.`);
for (const x of ["call", "message", "text", "email", "meet", "pick up", "pay", "ask", "tell", "invite", "wait for", "thank"]) add(x);
const EVERYDAY = ("about after again all also am an and animal another answer any apple april around arrive ask assignment at aunt baby back bag bake balance ball balls bank bath battery be before begin behind bicycle big bike bill birthday black blue boat book books boots borrow both bottle box boys bread break breakfast bring brother buggy build bus business buy by cable cake call camera car card carry cash cat catch change charge charger check chicken children chocolate choose church city class clean cleaner clock close clothes club clubs coach coat code coffee cold collect college come complete computer confirm cook cooker copy course cream credit cup curtain cut dad dance daughter day deadline deliver delivery dentist desk diary dinner dish dishes do doctor document documents dog doing door double down draw dress drink drive drop dry early earphones east eat eggs eight electricity eleven email empty end evening every everyone exam exercise eye face family fan fast father feed fees feet file files fill film find finish fire first fish fit five fix flight floor flowers food for form forward four friday friend friends from front fruit fuel full game garden gas gate get gift girls give glasses glove gloves go golf good grandfather grandmother green grip groceries group guest gym hair half hand hat have head headphones help her here him his holiday home homework hospital hotel hour house how ice if important in interview invite iron is it jacket job join juice keep key keys kitchen lab laptop last late later laundry leave lecture lecturer left lend lesson letter library licence lift light lights list little lock long look lunch machine mail main make manager mask match meal meat medicine meet meeting message milk minute mom monday money month more morning mosque mother move movie much mum music my name need neighbour new next night nine no north not note notes number of off office oil old on one online open or order other our out oven over own page paint paper parcel parents park parking party passport past pay pen people petrol phone photo photos pick picture pills pizza place plan plant plants plate play please plug police post practice prayer prepare present presentation print printer project proposal pull pump push put question quick quiet quiz rain read ready receipt record red register remember rent repair reply report reservation rest return review rice ride right ring road room round rubbish run saturday save school score seat second see sell send seven shave she ship shirt shoes shop shopping short shot shots shower sign sister sit six slides small snack soap socks some son song soon south speak start station stay steps still stop store street student study sunday sunglasses sunscreen supper supervisor swim swing switch table take talk tank taxi tea teach teacher team tell ten test text thank that the their them then there these they thing things this three through thursday ticket tickets tidy time to today together tomorrow tonight too tools top towel town train training trash trip try tuesday turn twelve two tyre umbrella uncle under uniform university until up update upload us use vegetables video visit vitamins wait wake walk wallet want warm wash washing watch water wear website wednesday week weekend weight west wet what when where white who wife wifi will window with work workout write year yellow yes yesterday you your").split(" ");
for (const w of EVERYDAY) lines.set(`w:${w}`, `${w}.`);

// NHR: replies with numbers in them: # is a number, said from its own recording; every other choice is recorded in full
const CLUBS = ["driver", "three wood", "hybrid", "five iron", "six iron", "seven iron", "eight iron", "nine iron", "pitching wedge", "sand wedge"];
const UNITS = ["metres", "yards"];
const SKY = ["clear", "partly cloudy", "cloudy", "foggy", "drizzling", "light rain", "rain", "heavy rain", "thunderstorms", "mixed"];
const WAYS = ["north", "north east", "east", "south east", "south", "south west", "west", "north west"];
const WITH_NUMBERS = [
  "{club}.", "# {unit} to the pin, give or take #.", "Front #, middle #, back # {unit}.", "Water: # to reach, # to carry.", "Bunker: # to reach, # to carry.",
  "Lay up to leave # {unit}, your best {club} distance.", "You, # on hole #.", "Saved.", "Save it?", "Who is that for?", "Hole #, par #.", "stroke index #, # {unit} on the card.",
  "# after # holes, # over par.", "# after # hole, # under par.", "# after # holes, level par.", "# holes to go, with this one.", "Your index is #.", "On this course you get # strokes.",
  "Your {club} averages # {unit}, from # shots.", "from # shot.", "You told me # {unit} for the {club}.", "Your {club} is the steadiest.",
  "Your {club} came up short # times out of #, by about # {unit}.", "Your {club} missed right # times out of #, by about # {unit}.", "Your {club} missed left # times out of #, by about # {unit}.", "Your {club} varies a lot, from # to # {unit}.",
  "To the pin: # {unit}, give or take #.", "Your {club}: # {unit} average, length spread #, side spread #, from # shots.", "You said #.", "Compared {club}: # {unit} average, # percent water or out of bounds, # percent sand.", "{club}: # {unit} average,", "The first costs fewer strokes on average.",
  "Logging your {club}.", "Handicap index #.", "Pin set to the front.", "Pin set to the middle.", "Pin set to the back.", "Hole # is not in this round.", "We are # minutes behind time par.", "About # holes of daylight left at this pace.",
  // NHR: the caddy's call
  "{club}. Aim at the pin.", "Aim # {unit} left of the pin.", "Aim # {unit} right of the pin.", "Aim down the middle.", "Aim down the left side.", "Aim down the right side.",
  "That leaves about # {unit}.", "That leaves about # {unit}, a {club}.", "That leaves about # {unit}, an eight iron.", ...["left", "right"].flatMap((a) => [`If you miss, miss ${a}.`, ...["water", "out of bounds", "sand"].map((d) => `There's ${d} on the ${a}.`)]),
  "I like the {club} better here.", "Compared with your {club}: nearly the same, so either is fine.", "Compared with your {club}: it saves about a stroke.", "Compared with your {club}: it saves about one stroke in every # shots like this.", "Water or out of bounds: # percent against # percent.",
  "Hole #, par #, # {unit}.", "What did you make on hole #?", "Okay. Hole # stays empty for now.", "That's every hole.", "# in all.", "What did everyone make on hole #?", "You lead at # over.", "You lead at # under.", "You lead at level par.", "You're # back.", "The next hole is worth #.", "Tokens: You #.", "Say \"end the round\" when you're ready.",
  // NHR: weather ahead, and a precise position
  "Thunderstorms are likely in about # hours.", "Thunderstorms are likely within the hour.", "Rain is likely within the hour.", "Rain is likely in about # hours.", "Strong wind in the forecast, # kilometres an hour.", "Your position is fresh again.", "This is a sample.", "Refreshing your position.", "Demo mode.", "A golfer asks to join your group. Let them in?", "The screen is on.", "Going dark.", "Demo mode is not open.", "The demo is finished.", ...SCENES.map((s) => `${s.title}.`),
  // NHR: thunder, sirens, heat and water
  "You've been playing for # minutes.", "You've been playing for # hour and # minutes.", "You've been playing for # hours and # minutes.", "You've been playing for less than a minute.", "You're on hole #.", "Say yes to go ahead, or no.", "Par for # holes is #.", "With your index of #, about # is a good target.", "A par # is a hole a very good player should finish in # strokes, two of them putts.",
  "The safe wait after thunder is # minutes, so there are about # to go.", "The safe wait is # minutes after the last thunder.", "It's been # minutes since the last thunder I know of.",
  "It's getting hotter.", ...["Bukit Jalil", "KLGCC West", "the course"].map((c) => `The forecast for ${c} says # degrees, feels like #.`), "By the values you set, it's # degrees, feels like #.", "feels like #, climbing to # by # am.", "feels like #, climbing to # by # pm.", "I'll remind you every # minutes.", "Good.", "I'll remind you again in # minutes.", "Storms are in the forecast too.", "I think I heard thunder.", "Let's head for the clubhouse, or a closed car.", "Let's head for the clubhouse, or a closed car. Not under trees. If it was something else, say, all good.", "Not under trees.", "Drink often.", "Stay in the shade between shots, and stop if you feel dizzy.", "If the sky is clear and the club agrees, say, all clear, and we play on.",
  // NHR: a saved score said back, a change, the pages and the modes
  ...["a hole in one", "an albatross", "an eagle", "a birdie", "a par", "a bogey", "a double bogey", "a triple bogey"].map((x) => `# for you on hole #, ${x}.`), "# for you on hole #.", "You have # on hole #.", "has # on hole #.", "Change it to #?", "No score on hole # yet.", "Taken off.", "Hole # is empty again.", "Put back to # on hole #.",
  ...["Play", "Learn", "Relax", "Practice"].map((x) => `${x} mode.`), ...["Play", "Improve", "Caddy", "Settings", "Shot Lab", "The hole", "Scorecard", "Your rounds", "Your bag", "Practice", "Best club off each tee", "Recall questions", "Rehearse a hole"].map((x) => `${x}.`),
  ...["white", "blue", "red", "yellow", "black", "gold"].map((x) => `# holes, from the ${x} tees.`), "Play well.", "It counts for your handicap, so distances only.", "For your last", "Which screen? Play, Improve, Caddy or Me.",
  // NHR: the time, the day and the date, here and in other places
  "It's", "a m.", "p m.", "a m", "p m", "noon.", "midnight.", "noon", "midnight", "Sunset is at", "It's today.",
  ...Array.from({ length: 9 }, (_, i) => `oh ${i + 1}`), ...Array.from({ length: 31 }, (_, i) => `the ${NTH[i]} of`), ...MONTHS.flatMap((m) => [m, `${m}.`, `It's ${m}.`]),
  ...DAYS.flatMap((d) => [`Today is ${d}`, `Tomorrow is ${d}`, `on ${d}`]), ...Object.keys(ZONES).map((z) => `in ${z.length === 2 ? z.toUpperCase() : z.replace(/\b[a-z]/g, (x) => x.toUpperCase())}.`),
  ...[...new Set(Object.values(FEASTS).map((x) => x[2]))].flatMap((x) => [`days until ${x}.`, `One day.`, `${x} is tomorrow.`, `Happy ${x}!`]), ...Array.from({ length: 17 }, (_, i) => `It's ${2024 + i}.`),
  // NHR: reminders, timers and alarms
  "Okay. I'll remind you in", "Okay. I'll remind you at", "Okay. I'll remind you tomorrow at", "Okay. I'll remind you on hole #.", "Okay.", "I'll remind you in", "I'll remind you at", "I'll remind you tomorrow at", "I'll remind you on hole #.", "Timer set for", "Timer set.", "It ends at", "It ends tomorrow at", "Alarm set.", "I'll call you in", "I'll call you at", "I'll call you tomorrow at",
  ...["second", "seconds", "minute", "minutes", "hour", "hours"].flatMap((x) => [`# ${x}.`, `# ${x}`]), "hour and", "hours and", "Time's up.", "Your timer is done.", "Here's your alarm.", "Here's your reminder.", "While you were away.", "You have no reminders.", "You have one reminder.", "You have # reminders.", "The next one is in", "The next one is on hole #.",
  "There's nothing to cancel.", "It's cancelled.", "All of them are cancelled.", "The list is full.", "Cancel one first.", "Okay, no reminder.", "When? Say something like in thirty minutes, or at five p m.",
  "Did you mean", "or", "The forecast for the course: {sky}, # degrees, feels like #.", "Tomorrow's forecast: {sky}, # to # degrees, # percent chance of rain.", "Wind # kilometres an hour from the {way}.", "# percent chance of rain in the next few hours.", "The forecast says # degrees, feels like #.", "The forecast says {sky} right now.", "By the forecast:", "wind # kilometres an hour from the {way}.", "Almost no wind.", "No calls.", "No messages.", "# putts saved on hole #.", "# putt saved on hole #.", "Join group", "The group code is", ...[..."ABCDEFGHJKLMNPQRSTUVWXYZ"], "# holes, from the white tees.", "from the blue tees.", "from the red tees.", "from the black tees.", "from the gold tees.",
];
const fill = (t: string): string[] => {
  const m = t.match(/\{(club|unit|sky|way)\}/);
  if (!m) return [t];
  return { club: CLUBS, unit: UNITS, sky: SKY, way: WAYS }[m[1] as "club"].flatMap((v) => fill(t.replace(m[0], v)));
};
for (const p of WITH_NUMBERS) for (const t of fill(p)) for (const part of t.split("#")) {
  const text = part.replace(/^[\s,]+/, "").trim();
  if (pieceKey(text) && !/\ba eight\b/.test(text)) add(text);
}
for (let n = 0; n <= 560; n++) lines.set(`${n}`, `${n},`);
for (let n = 0; n <= 200; n++) lines.set(`${n}.`, `${n}.`);

// NHR: spellings that make the voice say a word properly; the key, and the text on screen, stay as they are
const SOUNDS: [RegExp, string][] = [[/\bdivot/g, "divvet"], [/\bDivot/g, "Divvet"], [/\bMyCaddy\b/g, "My Caddy"], [/^357,$/, "three fifty-seven,"]];
for (const [k, t] of lines) lines.set(k, SOUNDS.reduce((x, [re, to]) => x.replace(re, to), t));

writeFileSync(process.argv[2] ?? "lines.json", JSON.stringify([...lines].map(([key, text]) => ({ key, text })), null, 0));
const words = [...lines.values()].reduce((a, t) => a + t.split(" ").length, 0);
console.log(`${lines.size} pieces, ${words} words, about ${Math.round(words / 165)} minutes`);
