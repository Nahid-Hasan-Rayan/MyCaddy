// NHR - Nahid Hasan Rayan
// lines.ts: everything the caddy may need to say in its own voice, for speak.py to record; run: npx tsx tools/voice/lines.ts lines.json
import { readFileSync, writeFileSync } from "node:fs";
import { ENTRIES, ASKS, offer } from "../../app/src/brain/think";
import { WORLD_LINES } from "../../app/src/brain/world";
import { BANTER_LINES } from "../../app/src/core/banter";
import { OFTEN } from "../../app/src/core/askedOften";
import { ASKED } from "../../app/src/core/soundalike";
import { ON_SCREEN, pieceKey, spokenText } from "../../app/src/core/voicePack";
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
