// NHR - Nahid Hasan Rayan
// smalltalk.ts: everyday conversation and Rules facts that work with no signal; nothing here is advice on a shot
import { factOf, favouriteAsk, type Memory } from "./memory";

// NHR: what small talk may use to sound like it knows the golfer
export interface TalkContext {
  lang: "en" | "ms";
  caddyName: string;
  now: number;
  turns: number;
  memory?: Memory | null;
}

const pick = (list: string[], n: number) => list[Math.abs(n) % list.length]!;

type Entry = { re: RegExp; en: string[]; ms: string[] };
const TALK: Entry[] = [
  { re: /\byou (are not|aren t|re not|don t|do not|never|didn t|did not|can t|cannot) (listen|listening|understand|hear|get)( (to )?(me|it|that|anything))?$|\b(awak|anda) tak (faham|dengar)\b/, en: ["Sorry about that. Say it once more, a little slower. I'm listening."], ms: ["Maaf. Cuba sebut sekali lagi, perlahan sedikit. Saya dengar."] },
  { re: /\b(how are you|how re you|how is it going|how s it going|apa khabar)\b/, en: ["Doing well, and glad to be out here. How are you feeling today?", "All good. The bag is light and so am I. How about you?"], ms: ["Khabar baik. Anda pula macam mana hari ini?", "Baik sahaja. Seronok dapat keluar. Anda bagaimana?"] },
  { re: /^(i m |i am |im |i feel )?(very |really )?(good|fine|great|well|not bad|okay|excited|happy)( thanks| thank you| today)?$|^(baik|sihat)$/, en: ["Good to hear. Let's enjoy it.", "Lovely. One shot at a time, then."], ms: ["Bagus. Mari kita nikmati.", "Baguslah. Satu pukulan pada satu masa."] },
  { re: /\b(i m |i am |feeling )?(nervous|tense|under pressure|gemuruh)\b/, en: ["That just means it matters. Breathe out slowly, and look at something far away for a moment.", "Everyone gets that. Slow walk, slow breath, then only the next shot."], ms: ["Itu tanda anda peduli. Hembus nafas perlahan, pandang jauh sekejap.", "Semua orang rasa begitu. Jalan perlahan, nafas perlahan, fikir pukulan seterusnya sahaja."] },
  { re: /\b(bad|terrible|awful|horrible|poor|worst) (shot|putt|drive|hole|round)\b|\b(shanked|duffed|topped) it\b|\bplaying (so )?(badly|terribly)\b|\bi m (so )?(frustrated|angry)\b|\b(teruk|geram)\b/, en: ["That one is gone. Good rounds have bad shots in them too. What's next is all we play.", "It happens to everyone. Same routine, next ball.", "Leave it there. We've got plenty of golf left."], ms: ["Yang itu dah lepas. Pusingan yang baik pun ada pukulan teruk. Kita main yang seterusnya.", "Semua orang pernah kena. Rutin sama, bola seterusnya.", "Tinggalkan di situ. Masih banyak lagi golf."] },
  { re: /\b(good|great|nice|perfect|lovely|best) (shot|putt|drive|hole)\b|\b(nailed|flushed|smashed|striped) it\b|\b(cantik|mantap)\b/, en: ["That was yours. Enjoy it, you earned it.", "Lovely strike. Remember how that felt.", "Great one. Walk tall to that ball."], ms: ["Cantik. Nikmati, memang hasil anda.", "Pukulan yang baik. Ingat rasanya.", "Hebat. Jalan dengan yakin."] },
  { re: /\bwhy (are you called|is your name|the name|did they call you|do they call you)\b|\bwhy mango\b|\bkenapa nama (awak|anda)\b/, en: ["Because it is easy to say in any accent, and easy to hear in the wind."], ms: ["Kerana mudah disebut dalam apa-apa loghat, dan mudah didengar dalam angin."] },
  { re: /\b(who are you|what are you|what is your name|what s your name|siapa (awak|anda|kamu))\b/, en: ["I'm {name}, your caddy. I run on this phone, I'm software, and I'm honest about what I don't know."], ms: ["Saya {name}, kedi anda. Saya perisian di telefon ini, dan saya jujur tentang apa yang saya tidak tahu."] },
  { re: /\b(are you (a )?(human|real|person|robot|computer|machine))\b/, en: ["I'm software, not a person. The numbers are real though, and I tell you how sure I am."], ms: ["Saya perisian, bukan manusia. Tapi nombor saya betul, dan saya beritahu tahap keyakinannya."] },
  { re: /\b(who made you|who built you|who created you|siapa (buat|cipta))\b/, en: ["Nahid Hasan Rayan built me in Kuala Lumpur."], ms: ["Nahid Hasan Rayan membina saya di Kuala Lumpur."] },
  { re: /\b(joke|make me laugh|something funny|lawak|jenaka)\b/, en: ["Why do golfers carry two pairs of socks? In case they get a hole in one.", "My favourite wood? The pencil. It never misses the card.", "Golf is simple. It's the ball that complicates things."], ms: ["Kenapa pemain golf bawa dua pasang stoking? Takut ada hole in one.", "Kayu kegemaran saya? Pensel. Tak pernah tersasar dari kad."] },
  { re: /\b(i m |i am )?bored\b|\b(talk to me|chat with me|let s chat|tell me something|say something|borak|bosan)\b/, en: ["Happy to. What do you do when you're not playing golf?", "Sure. What's the best round you've ever had?", "Let's. If you could play any course in the world tomorrow, which one?"], ms: ["Boleh. Apa anda buat bila tak main golf?", "Boleh. Apa pusingan terbaik anda setakat ini?", "Mari. Kalau boleh main di mana-mana padang esok, di mana?"] },
  { re: /\b(i m |i am )?(tired|exhausted|penat|letih)\b/, en: ["Then let's slow the walk down. A little water, some shade, and no rush.", "Take a minute. Water first, golf second."], ms: ["Kita perlahankan langkah. Minum sedikit air, cari teduh, tak perlu tergesa.", "Rehat sekejap. Air dahulu, golf kemudian."] },
  { re: /\b(i m |i am )?(hungry|starving|lapar)\b/, en: ["The halfway house is a fine excuse. Something light, and keep the bag zipped, the monkeys are quick."], ms: ["Kedai separuh jalan alasan yang baik. Makan ringan, dan zip beg, kera cepat tangan."] },
  { re: /\b(i love you|you re (great|awesome|the best|smart)|good job|well done|bagus kedi)\b/, en: ["Kind of you. You're doing the hard part.", "Thank you. Now let's give you something to celebrate."], ms: ["Terima kasih. Anda yang buat kerja susah.", "Terima kasih. Mari kita cari sebab untuk meraikan."] },
  { re: /\b(your favou?rite|which do you (like|prefer))\b/, en: ["I like whichever one you're about to play well. What's yours?", "Hard to choose. Tell me yours and I'll remember it."], ms: ["Saya suka yang anda akan main dengan baik. Anda pula?", "Susah nak pilih. Beritahu saya kegemaran anda, saya akan ingat."] },
  { re: /\b(good night|selamat malam)\b/, en: ["Good night. Rest well."], ms: ["Selamat malam. Rehat secukupnya."] },
];

// NHR: words that mean someone may be in danger; answered with care, never kept and never sent anywhere
const CRISIS = /\b(kill myself|end my life|suicid\w*|want to die|hurt myself|harm myself|bunuh diri|nak mati)\b/;
// NHR: true when the golfer may be in danger
export const isCrisis = (t: string) => CRISIS.test(t);
// NHR: a caring answer that points to people who can help
export const crisisText = (lang: "en" | "ms") =>
  lang === "ms"
    ? "Saya risau tentang anda, dan golf boleh tunggu. Tolong beritahu seseorang bersama anda sekarang. Jika anda dalam bahaya, hubungi 999. Befrienders Kuala Lumpur sedia mendengar pada bila-bila masa di 03 7627 2929."
    : "I'm worried about you, and golf can wait. Please tell someone who is with you right now. If you are in danger, call 999. Befrienders Kuala Lumpur will listen at any hour on 03 7627 2929.";

type Fact = { re: RegExp; en: string; ms: string };
// NHR: short facts from the Rules of Golf; the full Rules and the Committee always decide
const RULES: Fact[] = [
  { re: /\b(lost (my |the |a )?ball|look(ing)? for (my|a|the) ball|search time|how long .*(look|search)|bola hilang)\b/, en: "You have three minutes to search. After that the ball is lost: one penalty stroke, and play again from where you last played. That's Rule 18.2.", ms: "Anda ada tiga minit untuk mencari. Selepas itu bola hilang: satu pukulan penalti, dan main semula dari tempat asal. Peraturan 18.2." },
  { re: /\b(out of bounds|o b|ob)\b/, en: "Out of bounds is stroke and distance: one penalty stroke, and play again from where you last played. Rule 18.2.", ms: "Luar sempadan bermakna satu pukulan penalti dan main semula dari tempat asal. Peraturan 18.2." },
  { re: /\bprovisional\b/, en: "If your ball might be lost outside a penalty area or out of bounds, say the word provisional, then play another before you go forward. Rule 18.3.", ms: "Jika bola mungkin hilang di luar kawasan penalti atau luar sempadan, sebut perkataan provisional, kemudian pukul satu lagi sebelum ke depan. Peraturan 18.3." },
  { re: /\bunplayable\b/, en: "You can call it unplayable anywhere except in a penalty area. One penalty stroke, then: replay from the last spot, go back on the line from the hole, or drop within two club-lengths, not nearer the hole. In a bunker there are extra limits. Rule 19.", ms: "Anda boleh isytihar bola tidak boleh dimainkan di mana-mana kecuali dalam kawasan penalti. Satu penalti, kemudian: ulang dari tempat asal, undur di garisan dari lubang, atau jatuhkan dalam dua panjang kayu, tidak lebih dekat ke lubang. Dalam bunker ada had tambahan. Peraturan 19." },
  { re: /\b(penalty area|in the water|water hazard|red stakes?|yellow stakes?|kawasan penalti)\b/, en: "In a penalty area you can play it as it lies with no penalty. For one stroke, replay from the last spot, or drop back on the line where it crossed the edge. Red areas also allow two club-lengths from where it crossed. Rule 17.", ms: "Dalam kawasan penalti anda boleh main bola seadanya tanpa penalti. Dengan satu pukulan, ulang dari tempat asal, atau undur di garisan tempat ia melintasi tepi. Kawasan merah juga benarkan dua panjang kayu. Peraturan 17." },
  { re: /\b(bunker|sand)\b.*\b(touch|ground|allowed|rule|stone|leaf|leaves|practice swing)\b|\b(touch|ground|move)\b.*\b(bunker|sand)\b/, en: "In a bunker you may move loose impediments, but don't test the sand, touch it right in front of or behind the ball, or touch it in a practice swing or your backswing. Rule 12.2.", ms: "Dalam bunker anda boleh alih benda longgar, tetapi jangan uji pasir, sentuh pasir betul-betul di depan atau belakang bola, atau semasa hayunan latihan atau hayunan belakang. Peraturan 12.2." },
  { re: /\b(embedded|plugged|terbenam)\b/, en: "A ball embedded in its own pitch mark in the general area gets free relief: drop within one club-length, not nearer the hole. Rule 16.3.", ms: "Bola terbenam dalam kesan jatuhnya di kawasan am dapat pelepasan percuma: jatuhkan dalam satu panjang kayu, tidak lebih dekat ke lubang. Peraturan 16.3." },
  { re: /\b(cart path|ground under repair|g u r|gur|temporary water|casual water|puddle|abnormal)\b/, en: "That's free relief: find the nearest point of complete relief, then drop within one club-length, not nearer the hole. Rule 16.1.", ms: "Itu pelepasan percuma: cari titik pelepasan penuh terdekat, kemudian jatuhkan dalam satu panjang kayu, tidak lebih dekat ke lubang. Peraturan 16.1." },
  { re: /\bwrong ball\b/, en: "In stroke play, a wrong ball costs two penalty strokes and you must correct it by playing your own ball. In match play you lose the hole. Rule 6.3c.", ms: "Dalam stroke play, memukul bola salah dikenakan dua penalti dan mesti dibetulkan dengan bola sendiri. Dalam match play anda kalah lubang itu. Peraturan 6.3c." },
  { re: /\b(how many clubs|fourteen clubs|14 clubs|berapa kayu boleh)\b/, en: "Fourteen clubs at most. Rule 4.1b.", ms: "Paling banyak empat belas kayu. Peraturan 4.1b." },
  { re: /\b(flagstick|pin|flag)\b.*\b(in|leave|hit|hits|penalty|remove|out)\b.*\b(putt\w*|rule|allowed|penalty)\b|\bputt\w*\b.*\b(flagstick|flag|pin)\b/, en: "You can putt with the flagstick in, and there's no penalty if the ball hits it. Rule 13.2.", ms: "Anda boleh putt dengan tiang bendera di dalam, dan tiada penalti jika bola terkenanya. Peraturan 13.2." },
];
const RULE_ASK = /\b(rule|rules|allowed|penalty|can i|may i|what happens|what if|do i (get|have)|relief|drop|how long|how many|what do i do|lost|unplayable|provisional|embedded|plugged|bounds|peraturan|boleh (saya|ke)|hilang)\b/;

// NHR: a Rules fact for a question about the Rules, or null
export function ruleAnswer(t: string, lang: "en" | "ms"): string | null {
  if (!RULE_ASK.test(t)) return null;
  const r = RULES.find((x) => x.re.test(t));
  return r ? r[lang] : null;
}

// NHR: an everyday reply, or null when the words are not small talk
export function smallTalk(t: string, c: TalkContext): string | null {
  if (/^what( s| is)? (the )?time( is it)?( now| please)?$|\btime is it\b|^pukul berapa( sekarang)?$/.test(t)) {
    const hm = clockText(c.now);
    return c.lang === "ms" ? `Pukul ${hm}.` : `It's ${hm}.`;
  }
  if (!/\b(off|free|holiday|when|did|my|our|will|does|payday|expire)\b/.test(t) && /\b(what( s| is)? (the |today s )?(date|day)|what day is it|hari apa|tarikh)\b/.test(t)) {
    const d = new Date(c.now).toLocaleDateString(c.lang === "ms" ? "ms-MY" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
    return c.lang === "ms" ? `Hari ini ${d}.` : `Today is ${d}.`;
  }
  const e = TALK.find((x) => x.re.test(t));
  return e ? pick(e[c.lang], c.turns).replace("{name}", c.caddyName) : null;
}

// NHR: hours and minutes as the phone shows them
export const clockText = (now: number) => new Date(now).toTimeString().slice(0, 5);

// NHR: a greeting that uses what the golfer has told the caddy: name, goal and what they usually ask for
export function greeting(c: TalkContext, name: string | null): string {
  const ms = c.lang === "ms";
  const h = new Date(c.now).getHours();
  const who = name ?? (c.memory ? factOf(c.memory, "name") : null);
  const hi = ms ? (h < 12 ? "Selamat pagi" : h < 15 ? "Selamat tengah hari" : h < 19 ? "Selamat petang" : "Selamat malam") : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const goal = c.memory ? factOf(c.memory, "goal") : null;
  const fav = c.memory ? favouriteAsk(c.memory) : null;
  const ASK: Record<string, [string, string]> = { club: ["Shall we start with a club?", "Mula dengan pilihan kayu?"], distance: ["Want your distance?", "Mahu jarak anda?"], weather: ["Want the forecast?", "Mahu ramalan cuaca?"], tally: ["Want your score so far?", "Mahu skor setakat ini?"], hazards: ["Shall I check the hazards?", "Periksa bahaya?"] };
  const end = fav && ASK[fav] ? ASK[fav]![ms ? 1 : 0] : ms ? 'Tanya "berapa jauh", beritahu skor, atau berbual sahaja.' : 'Ask "how far", tell me your score, or just talk.';
  const mid = goal && c.turns % 2 === 1 ? (ms ? ` Kita kejar sasaran anda: ${goal}.` : ` Still chasing your goal: ${goal.replace(/^to /, "")}.`) : "";
  return `${hi}${who ? `, ${who}` : ""}.${mid} ${end}`;
}
