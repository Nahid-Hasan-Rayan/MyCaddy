// NHR - Nahid Hasan Rayan
// voicePack.ts: chooses the recorded pieces that make up a reply in the caddy's own voice; pure, so it is tested without sound

// NHR: recorded pieces by their words: where each starts in the sound file, its length in bytes, and how much it sounds like "stop" and like the name, from 0 to 99
export type VoiceIndex = Record<string, [number, number, number?, number?]>;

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

// NHR: a reply as it should be said aloud: units and club names in full
export const spokenText = (text: string): string => UNIT.reduce((t, [re, to]) => t.replace(re, to), text).replace(/\s+/g, " ").trim();

// NHR: the key of a piece: its words only
export const pieceKey = (text: string): string => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

// NHR: pause pieces, by how long they are silent
export const PAUSE = { comma: "~comma", stop: "~stop" } as const;
const MAX_WORDS = 60;

// NHR: the pieces for a reply in order, or null when any word was never recorded; then the phone's own voice says all of it
export function planVoice(text: string, index: VoiceIndex): string[] | null {
  const whole = pieceKey(spokenText(text));
  if (!whole) return null;
  if (index[whole]) return [whole];
  const out: string[] = [];
  const sentences = spokenText(text).match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) ?? [];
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
      if (!n) return null;
      a += n;
      if (a < words.length && words[a - 1]!.comma) out.push(PAUSE.comma);
    }
  }
  return out.length ? out : null;
}

// NHR: one voice installed on the phone, as the speech engine lists it
export interface PhoneVoice {
  identifier: string;
  language: string;
  quality?: string;
}

// NHR: the clearest voice kept on the phone for a language; voices that need the internet are never used, since they would send the words away
export function clearest(voices: PhoneVoice[], wanted: string): string | undefined {
  const low = (s: string) => s.toLowerCase().replace("_", "-");
  const lang = low(wanted).split("-")[0]!;
  const score = (v: PhoneVoice) => (low(v.language) === low(wanted) ? 4 : 0) + (/enhanced/i.test(v.quality ?? "") ? 2 : 0) + (/local/i.test(v.identifier) ? 1 : 0);
  return voices.filter((v) => low(v.language).split("-")[0] === lang && !/network/i.test(v.identifier)).sort((a, b) => score(b) - score(a))[0]?.identifier;
}

// NHR: the caddy's own recordings were played to its own ears once; a line that sounds like "stop" makes them ask for more while it is said
export function ownLike(text: string, index: VoiceIndex): [number, number] | null {
  const plan = planVoice(text, index);
  return plan && [Math.max(...plan.map((k) => index[k]![2] ?? 0)), Math.max(...plan.map((k) => index[k]![3] ?? 0))];
}
