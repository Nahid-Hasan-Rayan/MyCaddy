// NHR - Nahid Hasan Rayan
// voicePack.ts: chooses the recorded pieces that make up a reply in the caddy's own voice; pure, so it is tested without sound

// NHR: recorded pieces by their words: where each starts in the sound file, its length in bytes, and how much it sounds like "stop" and like the name, from 0 to 99
export type VoiceIndex = Record<string, [number, number, number?, number?]>;

// NHR: "1,250" is one number
const NUMBER: [RegExp, string][] = [[/(\d),(\d{3})\b/g, "$1$2"]];
// NHR: "16:05" is said "4 oh 5 pm", and "2 January" is said "the second of January"
const NTH = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first".split(" ");
const MONTH = "January|February|March|April|May|June|July|August|September|October|November|December";
const TIME = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
const timeEn = (_: string, a: string, b: string): string => {
  const h = Number(a), m = Number(b);
  if (!m && h === 0) return "midnight";
  if (!m && h === 12) return "noon";
  return `${h % 12 || 12}${m ? (m < 10 ? ` oh ${m}` : ` ${m}`) : ""} ${h < 12 ? "a m" : "p m"}`;
};
const timeMs = (_: string, a: string, b: string): string => {
  const h = Number(a), m = Number(b);
  return `${h % 12 || 12}${m ? ` ${m} minit` : ""} ${h < 12 ? "pagi" : h < 14 ? "tengah hari" : h < 19 ? "petang" : "malam"}`;
};
const WHEN_EN: [RegExp, unknown][] = [[TIME, timeEn], [new RegExp(`\\b(\\d{1,2}) (${MONTH})\\b`, "g"), (_: string, d: string, m: string) => `the ${NTH[Number(d) - 1] ?? d} of ${m}`]];
const UNIT: [RegExp, string][] = [
  [/(\d) ?m\b/g, "$1 metres"],
  [/(\d) ?yd\b/g, "$1 yards"],
  [/\b1 metres\b/g, "1 metre"],
  [/\b3-wood\b/g, "three wood"],
  [/\b([5-9])-iron\b/g, (_: string, n: string) => `${{ 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine" }[n]} iron`] as unknown as [RegExp, string],
  [/\bPW\b/g, "pitching wedge"],
  [/\bSW\b/g, "sand wedge"],
  [/(\d)%/g, "$1 percent"],
];

const UNIT_MS: [RegExp, string][] = [
  [/(\d) ?m\b/g, "$1 meter"],
  [/(\d) ?yd\b/g, "$1 ela"],
  [/\b([35])-wood\b/g, (_: string, n: string) => `kayu ${{ 3: "tiga", 5: "lima" }[n]}`] as unknown as [RegExp, string],
  [/\b([4-9])-iron\b/g, (_: string, n: string) => `besi ${{ 4: "empat", 5: "lima", 6: "enam", 7: "tujuh", 8: "lapan", 9: "sembilan" }[n]}`] as unknown as [RegExp, string],
  [/\bPW\b/g, "pitching wedge"],
  [/\bSW\b/g, "sand wedge"],
  [/(\d)%/g, "$1 peratus"],
];

// NHR: the languages the caddy's one voice speaks
export type VoiceLang = "en" | "ms";
// NHR: a reply as it should be said aloud: units and club names in full
export const spokenText = (text: string, lang: VoiceLang = "en"): string => [...((lang === "ms" ? [[TIME, timeMs]] : WHEN_EN) as [RegExp, string][]), ...NUMBER, ...(lang === "ms" ? UNIT_MS : UNIT)].reduce((t, [re, to]) => t.replace(re, to), text).replace(/\s+/g, " ").trim();

// NHR: the key of a piece: its words only
export const pieceKey = (text: string): string => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

// NHR: pause pieces, by how long they are silent
export const PAUSE = { comma: "~comma", stop: "~stop" } as const;
const MAX_WORDS = 60;
// NHR: a sentence ends at a stop, but not at the point inside 7.4
const SENTENCE = /(?:[^.!?]|\.(?=\d))+[.!?]+["']?|(?:[^.!?]|\.(?=\d))+$/g;

// NHR: said when part of a reply, or all of it, was never recorded; one voice is used, so the rest is read on the screen
export const ON_SCREEN = { en: { some: "The rest is on your screen.", all: "The answer is on your screen." }, ms: { some: "Selebihnya ada di skrin anda.", all: "Jawapannya ada di skrin anda." } } as const;

// NHR: thousands, hundreds above what was recorded, and decimals, in parts that were
const bigNumber = (k: string, index: VoiceIndex, lang: VoiceLang): string[] | null => {
  const part = /^(\d{1,3}) (\d{1,2})$/.exec(k);
  if (part) {
    const said = [part[1]!, lang === "ms" ? "perpuluhan" : "point", ...(part[2]!.startsWith("0") ? [...part[2]!] : [part[2]!])];
    return said.every((x) => index[x]) ? said : null;
  }
  if (!/^\d{3,5}$/.test(k)) return null;
  const n = Number(k), th = Math.floor(n / 1000), h = Math.floor((n % 1000) / 100), r = n % 100;
  const out = [...(th ? [`${th}`, lang === "ms" ? "ribu" : "thousand"] : []), ...(h ? (lang === "ms" ? [`${h * 100}`] : [`${h}`, "hundred"]) : []), ...(r ? [`${r}`] : [])];
  if (lang === "ms" && h > 5) out.splice(th ? 2 : 0, 1, `${h}`, "ratus");
  return out.every((x) => index[x]) ? out : null;
};

// NHR: what can be said of a reply in the caddy's one voice. A name that was never recorded is left out; a sentence that would lose its number or its sense is not said at all
export function planSpoken(text: string, index: VoiceIndex, lang: VoiceLang = "en"): { plan: string[]; whole: boolean } {
  const all = planVoice(text, index, lang);
  if (all) return { plan: all, whole: true };
  const plan: string[] = [];
  let lost = false;
  for (const s of spokenText(text, lang).match(SENTENCE) ?? []) {
    let part = planVoice(s, index, lang);
    if (!part) {
      // NHR: only names may be left out, and only when most of the sentence is still there
      const words = s.trim().split(" "), known = words.filter((w) => !/^["'(]?\p{Lu}/u.test(w) || planVoice(w, index, lang)), gone = words.length - known.length;
      if (gone && known.length >= 3 && gone <= Math.max(1, words.length / 4)) part = planVoice(known.join(" "), index, lang);
      if (!part) lost = true;
    }
    if (!part) continue;
    if (plan.length) plan.push(PAUSE.stop);
    plan.push(...part);
  }
  const note = planVoice(plan.length ? ON_SCREEN[lang].some : ON_SCREEN[lang].all, index, lang) ?? [];
  return lost || !plan.length ? { plan: [...plan, ...(plan.length ? [PAUSE.stop] : []), ...note], whole: false } : { plan, whole: false };
}

// NHR: the pieces for a reply in order, or null when any word was never recorded
export function planVoice(text: string, index: VoiceIndex, lang: VoiceLang = "en"): string[] | null {
  const whole = pieceKey(spokenText(text, lang));
  if (!whole) return null;
  if (index[whole]) return [whole];
  // NHR: what the golfer asked to be reminded of can be any words, so there, and only there, everyday words are put together one by one
  const own = lang === "en" && /^(?:while you were away )?(?:here's your (?:reminder|alarm)|you have (?:one reminder|\d+ reminders)) /.test(whole);
  const out: string[] = [];
  const sentences = spokenText(text, lang).match(SENTENCE) ?? [];
  for (const [i, s] of sentences.entries()) {
    const key = pieceKey(s);
    if (!key) continue;
    if (i > 0 && out.length) out.push(PAUSE.stop);
    if (index[key]) {
      out.push(key);
      continue;
    }
    // NHR: words keep the comma after them, so a list of numbers is said with small rests
    const words = s.trim().split(" ").map((w) => ({ k: pieceKey(w), comma: /[,:;]["']?$/.test(w) })).filter((w) => w.k);
    for (let a = 0; a < words.length; ) {
      let n = Math.min(MAX_WORDS, words.length - a);
      for (; n > 0; n--) {
        const part = words.slice(a, a + n).map((w) => w.k).join(" ");
        const last = a + n === words.length && index[`${part}.`] ? `${part}.` : part;
        if (index[last]) {
          out.push(last);
          break;
        }
      }
      if (!n) {
        const big = bigNumber(words[a]!.k, index, lang) ?? (own && index[`w:${words[a]!.k}`] ? [`w:${words[a]!.k}`] : null);
        if (!big) return null;
        out.push(...big);
        n = 1;
      }
      a += n;
      if (a < words.length && words[a - 1]!.comma) out.push(PAUSE.comma);
    }
  }
  return out.length ? out : null;
}

// NHR: the caddy's own recordings were played to its own ears once; a line that sounds like "stop" makes them ask for more while it is said
export function ownLike(text: string, index: VoiceIndex, lang: VoiceLang = "en"): [number, number] | null {
  const { plan } = planSpoken(text, index, lang);
  return !plan.length ? null : [Math.max(...plan.map((k) => index[k]![2] ?? 0)), Math.max(...plan.map((k) => index[k]![3] ?? 0))];
}
