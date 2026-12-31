// NHR - Nahid Hasan Rayan
// general.ts: everyday questions the phone can work out by itself: sums, units, dates, spelling, chance; nothing is guessed
import { tidy } from "./assistant";

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const BIG: Record<string, number> = { hundred: 100, thousand: 1000, million: 1e6, billion: 1e9 };

// NHR: number words become figures: "two hundred and five" is 205, "three point one four" is 3.14
export function figures(text: string): string {
  const ws = text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/%/g, " percent ").replace(/(\d)\s*[x×*]\s*(?=\d)/g, "$1 times ").replace(/(\d)\s*[÷/]\s*(?=\d)/g, "$1 over ").replace(/\+/g, " plus ").replace(/(\d)\s*[-−]\s*(?=\d)/g, "$1 minus ").replace(/[^\p{L}\p{N}.\s]/gu, " ").replace(/\.(?!\d)/g, " ").replace(/([a-z])-([a-z])/g, "$1 $2").split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < ws.length; ) {
    let total = 0, part = 0, used = 0, last = Infinity;
    for (; i + used < ws.length; used++) {
      const w = ws[i + used]!;
      const one = ONES.indexOf(w), ten = TENS.indexOf(w);
      if (one >= 0 && last > (one > 9 ? 90 : 9) ) (part += one), (last = one === 0 ? 0 : one > 9 ? 1 : 1);
      else if (ten > 1 && last > 90) (part += ten * 10), (last = 90);
      else if (w === "hundred" && used && part) (part *= 100), (last = Infinity);
      else if (BIG[w] && w !== "hundred" && used && part) (total += part * BIG[w]!), (part = 0), (last = Infinity);
      else if (w === "and" && used && last === Infinity && (ONES.includes(ws[i + used + 1] ?? "") || TENS.includes(ws[i + used + 1] ?? ""))) continue;
      else break;
    }
    if (!used) { out.push(ws[i++]!); continue; }
    i += used;
    let n = String(total + part);
    if (ws[i] === "point" && ONES.indexOf(ws[i + 1] ?? "") > 9) {
      n += `.${ONES.indexOf(ws[i + 1]!)}`;
      i += 2;
    } else if (ws[i] === "point" && ONES.slice(0, 10).includes(ws[i + 1] ?? "")) {
      let d = "";
      for (i++; ONES.slice(0, 10).includes(ws[i] ?? ""); i++) d += ONES.indexOf(ws[i]!);
      n += `.${d}`;
    }
    out.push(n);
  }
  return out.join(" ").replace(/\b(?:a|an) (hundred|thousand|million|billion)\b/g, "1 $1").replace(/(\d+) (hundred|thousand|million|billion)\b/g, (_, a: string, b: string) => String(Number(a) * BIG[b]!)).replace(/(\d+(?:\.\d+)?) and a half\b/g, (_, a: string) => String(Number(a) + 0.5));
}

// NHR: a number as people say it: whole when it is whole, otherwise two places at most
export const plain = (n: number): string => {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? r.toLocaleString("en-US").replace(/,/g, Math.abs(r) < 10_000 ? "" : ",") : String(r);
};

// NHR: a sum in words, left to right with times and over first; null when any word is not part of a sum
export function sum(words: string): number | null {
  let t = ` ${words} `
    .replace(/ add (\S+) (?:to|and) /g, " $1 + ").replace(/ divide (\S+) by /g, " $1 / ").replace(/ multiply (\S+) (?:by|and|with) /g, " $1 * ").replace(/ (?:divided by|over) /g, " / ").replace(/ (?:multiplied by|times) /g, " * ").replace(/ (?:plus|added to) /g, " + ").replace(/ (?:minus|less|take away|subtract) /g, " - ")
    .replace(/ (?:the )?square root of (\d+(?:\.\d+)?) /g, (_, a: string) => ` ${Math.sqrt(Number(a))} `).replace(/ (?:the )?cube root of (\d+) /g, (_, a: string) => ` ${Math.round(Math.cbrt(Number(a)) * 1e6) / 1e6} `)
    .replace(/ (\d+(?:\.\d+)?) squared /g, (_, a: string) => ` ${Number(a) ** 2} `).replace(/ (\d+(?:\.\d+)?) cubed /g, (_, a: string) => ` ${Number(a) ** 3} `)
    .replace(/ (\d+(?:\.\d+)?) (?:to the power of|to the power|power) (\d+)(?:th)? /g, (_, a: string, b: string) => ` ${Number(a) ** Number(b)} `)
    .replace(/ (\d+(?:\.\d+)?) percent of (\d+(?:\.\d+)?) /g, (_, a: string, b: string) => ` ${(Number(a) * Number(b)) / 100} `)
    .replace(/ (?:a )?half of (\d+(?:\.\d+)?) /g, (_, a: string) => ` ${Number(a) / 2} `).replace(/ (?:a )?quarter of (\d+(?:\.\d+)?) /g, (_, a: string) => ` ${Number(a) / 4} `).replace(/ (?:double|twice) (\d+(?:\.\d+)?) /g, (_, a: string) => ` ${Number(a) * 2} `)
    .trim();
  if (/^-? ?\d/.test(t) === false) t = t.replace(/^- /, "0 - ");
  const parts = t.split(" ");
  if (parts.length % 2 === 0 || parts.some((p, i) => (i % 2 ? !/^[*/+-]$/.test(p) : !/^\d+(\.\d+)?(e\+\d+)?$/.test(p)))) return null;
  const nums = [Number(parts[0])];
  for (let i = 1; i < parts.length; i += 2) {
    const n = Number(parts[i + 1]);
    if (parts[i] === "*") nums.push(nums.pop()! * n);
    else if (parts[i] === "/") nums.push(nums.pop()! / n);
    else nums.push(parts[i] === "-" ? -n : n);
  }
  return nums.reduce((a, b) => a + b, 0);
}

type Unit = { names: string; one: string; many: string; kind: string; size: number };
const UNITS: Unit[] = [
  { names: "metre|metres|meter|meters|m", one: "metre", many: "metres", kind: "length", size: 1 }, { names: "yard|yards|yd|yds", one: "yard", many: "yards", kind: "length", size: 0.9144 }, { names: "foot|feet|ft", one: "foot", many: "feet", kind: "length", size: 0.3048 }, { names: "inch|inches", one: "inch", many: "inches", kind: "length", size: 0.0254 },
  { names: "kilometre|kilometres|kilometer|kilometers|km|kms|k", one: "kilometre", many: "kilometres", kind: "length", size: 1000 }, { names: "mile|miles", one: "mile", many: "miles", kind: "length", size: 1609.344 }, { names: "centimetre|centimetres|centimeter|centimeters|cm", one: "centimetre", many: "centimetres", kind: "length", size: 0.01 }, { names: "millimetre|millimetres|millimeter|millimeters|mm", one: "millimetre", many: "millimetres", kind: "length", size: 0.001 },
  { names: "kilogram|kilograms|kilo|kilos|kg", one: "kilogram", many: "kilograms", kind: "weight", size: 1000 }, { names: "gram|grams|g", one: "gram", many: "grams", kind: "weight", size: 1 }, { names: "pound|pounds|lb|lbs", one: "pound", many: "pounds", kind: "weight", size: 453.59237 }, { names: "ounce|ounces|oz", one: "ounce", many: "ounces", kind: "weight", size: 28.349523 }, { names: "tonne|tonnes|ton|tons", one: "tonne", many: "tonnes", kind: "weight", size: 1e6 },
  { names: "litre|litres|liter|liters|l", one: "litre", many: "litres", kind: "volume", size: 1 }, { names: "millilitre|millilitres|milliliter|milliliters|ml", one: "millilitre", many: "millilitres", kind: "volume", size: 0.001 }, { names: "gallon|gallons", one: "US gallon", many: "US gallons", kind: "volume", size: 3.785412 }, { names: "teaspoon|teaspoons", one: "teaspoon", many: "teaspoons", kind: "volume", size: 0.005 }, { names: "tablespoon|tablespoons", one: "tablespoon", many: "tablespoons", kind: "volume", size: 0.015 }, { names: "cup|cups", one: "US cup", many: "US cups", kind: "volume", size: 0.2365882 },
  { names: "second|seconds", one: "second", many: "seconds", kind: "time", size: 1 }, { names: "minute|minutes", one: "minute", many: "minutes", kind: "time", size: 60 }, { names: "hour|hours", one: "hour", many: "hours", kind: "time", size: 3600 }, { names: "day|days", one: "day", many: "days", kind: "time", size: 86400 }, { names: "week|weeks", one: "week", many: "weeks", kind: "time", size: 604800 },
];
const unitOf = (w: string) => UNITS.find((u) => u.names.split("|").includes(w));
const ANY = UNITS.map((u) => u.names).join("|");
const N = String.raw`(\d+(?:\.\d+)?|a|an|one)`;

function convert(t: string): string | null {
  const temp = t.match(/(minus )?(\d+(?:\.\d+)?) ?(?:degrees? )?(celsius|centigrade|c|fahrenheit|f)\b.*\b(?:to|in|into|as) (?:degrees? )?(celsius|centigrade|c|fahrenheit|f)\b/);
  if (temp) {
    const n = Number(temp[2]) * (temp[1] ? -1 : 1), hot = temp[3]![0] === "f";
    if (hot === (temp[4]![0] === "f")) return null;
    return `${plain(n)} ${hot ? "Fahrenheit" : "Celsius"} is about ${plain(Math.round((hot ? ((n - 32) * 5) / 9 : (n * 9) / 5 + 32) * 10) / 10)} ${hot ? "Celsius" : "Fahrenheit"}.`;
  }
  const tall = t.match(/(\d+) (?:foot|feet|ft) (\d+)(?: inch(?:es)?)? (?:to|in|into) (cm|centimetres|centimeters|metres|meters|m)\b/);
  if (tall) { const cm = Number(tall[1]) * 30.48 + Number(tall[2]) * 2.54; return `${tall[1]} foot ${tall[2]} is about ${tall[3]![0] === "c" ? `${Math.round(cm)} centimetres` : `${plain(cm / 100)} metres`}.`; }
  const a = t.match(new RegExp(`^(?:how many|what is|how much is)? ?(${ANY}) (?:is |are )?(?:there )?(?:will |would |do |does )?(?:in|per|make|makes|equals?|is|are) ${N} (${ANY})$`));
  const b = t.match(new RegExp(`^(?:convert |change |turn |what is |what s |how much is |how long is |how far is |how heavy is )?${N} (${ANY}) (?:to|in|into|as) (${ANY})$`));
  const [n, from, to] = a ? [a[2]!, unitOf(a[3]!), unitOf(a[1]!)] : b ? [b[1]!, unitOf(b[2]!), unitOf(b[3]!)] : [];
  if (!n || !from || !to || from === to) return null;
  if (from.kind !== to.kind) return `Those don't measure the same thing. ${from.many[0]!.toUpperCase()}${from.many.slice(1)} are ${from.kind}, ${to.many} are ${to.kind}.`;
  const v = /^\d/.test(n) ? Number(n) : 1, r = (v * from.size) / to.size;
  const near = r !== 0 && Math.abs(r) < 0.01 ? r.toPrecision(2) : plain(r);
  return `${plain(v)} ${v === 1 ? from.one : from.many} is ${Math.abs(Number(near) - r) > 1e-9 ? "about " : ""}${near} ${Number(near) === 1 ? to.one : to.many}.`;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = "january february march april may june july august september october november december".split(" ");
const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);
export const FEASTS: Record<string, [number, number, string]> = { christmas: [11, 25, "Christmas"], "christmas eve": [11, 24, "Christmas Eve"], "new year": [0, 1, "New Year"], "new years": [0, 1, "New Year"], "new year s eve": [11, 31, "New Year's Eve"], halloween: [9, 31, "Halloween"], "valentine s day": [1, 14, "Valentine's Day"], valentines: [1, 14, "Valentine's Day"], merdeka: [7, 31, "Merdeka Day"], "merdeka day": [7, 31, "Merdeka Day"], "malaysia day": [8, 16, "Malaysia Day"] };
const dayText = (d: Date) => `${DAYS[d.getDay()]} ${d.getDate()} ${cap(MONTHS[d.getMonth()]!)}`;

export const ZONES: Record<string, string> = { london: "Europe/London", paris: "Europe/Paris", berlin: "Europe/Berlin", madrid: "Europe/Madrid", rome: "Europe/Rome", amsterdam: "Europe/Amsterdam", moscow: "Europe/Moscow", istanbul: "Europe/Istanbul", cairo: "Africa/Cairo", dubai: "Asia/Dubai", riyadh: "Asia/Riyadh", mecca: "Asia/Riyadh", karachi: "Asia/Karachi", delhi: "Asia/Kolkata", "new delhi": "Asia/Kolkata", mumbai: "Asia/Kolkata", kolkata: "Asia/Kolkata", india: "Asia/Kolkata", dhaka: "Asia/Dhaka", bangladesh: "Asia/Dhaka", pakistan: "Asia/Karachi", bangkok: "Asia/Bangkok", thailand: "Asia/Bangkok", jakarta: "Asia/Jakarta", singapore: "Asia/Singapore", "kuala lumpur": "Asia/Kuala_Lumpur", malaysia: "Asia/Kuala_Lumpur", "hong kong": "Asia/Hong_Kong", beijing: "Asia/Shanghai", shanghai: "Asia/Shanghai", china: "Asia/Shanghai", tokyo: "Asia/Tokyo", japan: "Asia/Tokyo", osaka: "Asia/Tokyo", seoul: "Asia/Seoul", korea: "Asia/Seoul", sydney: "Australia/Sydney", melbourne: "Australia/Melbourne", auckland: "Pacific/Auckland", adelaide: "Australia/Adelaide", perth: "Australia/Perth", brisbane: "Australia/Brisbane", nairobi: "Africa/Nairobi", kenya: "Africa/Nairobi", tanzania: "Africa/Dar_es_Salaam", lagos: "Africa/Lagos", nigeria: "Africa/Lagos", johannesburg: "Africa/Johannesburg", "south africa": "Africa/Johannesburg", jamaica: "America/Jamaica", mexico: "America/Mexico_City", brazil: "America/Sao_Paulo", argentina: "America/Argentina/Buenos_Aires", hawaii: "Pacific/Honolulu", manila: "Asia/Manila", philippines: "Asia/Manila", vietnam: "Asia/Ho_Chi_Minh", hanoi: "Asia/Bangkok", myanmar: "Asia/Yangon", nepal: "Asia/Kathmandu", "sri lanka": "Asia/Colombo", dublin: "Europe/Dublin", ireland: "Europe/Dublin", lisbon: "Europe/Lisbon", zurich: "Europe/Zurich", switzerland: "Europe/Zurich", stockholm: "Europe/Stockholm", oslo: "Europe/Oslo", vienna: "Europe/Vienna", athens: "Europe/Athens", france: "Europe/Paris", germany: "Europe/Berlin", italy: "Europe/Rome", spain: "Europe/Madrid", britain: "Europe/London", uk: "Europe/London", la: "America/Los_Angeles", california: "America/Los_Angeles", "las vegas": "America/Los_Angeles", washington: "America/New_York", boston: "America/New_York", florida: "America/New_York", "new york": "America/New_York", toronto: "America/Toronto", chicago: "America/Chicago", "los angeles": "America/Los_Angeles", "san francisco": "America/Los_Angeles", england: "Europe/London", scotland: "Europe/London", "saint andrews": "Europe/London", "st andrews": "Europe/London" };

function calendar(t: string, now: number): string | null {
  const d = new Date(now);
  const at = (days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
  const place = t.match(/\b(?:time|clock)\b.* (?:in|at) ([a-z ]+?)(?: right now| now| at this moment| at the moment| currently| today)?$/)?.[1];
  const zone = place ?? t.match(/\btime ?zone (?:is |for |in |of )(?:the )?([a-z ]+?)(?: in)?$/)?.[1];
  const where = [zone, zone?.split(" ").slice(0, 2).join(" "), zone?.split(" ")[0]].find((x) => x && ZONES[x]);
  if (where) {
    const place = where;
    try {
      const f = new Intl.DateTimeFormat("en-GB", { timeZone: ZONES[place]!, weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
      const g = (k: string) => f.find((x) => x.type === k)?.value;
      if (g("hour")) return `It's ${g("hour")}:${g("minute")} on ${g("weekday")} in ${place.length === 2 ? place.toUpperCase() : place.split(" ").map(cap).join(" ")}.`;
    } catch { return null; }
  }
  if (/^what( is| s)? (the )?(day|date) (is |will be )?(it )?tomorrow$|^what day (is|will) tomorrow( be)?$|^what day comes after today$/.test(t)) return `Tomorrow is ${dayText(at(1))}.`;
  if (/^what (day|date) was (it )?yesterday$|^what was yesterday( s date)?$/.test(t)) return `Yesterday was ${dayText(at(-1))}.`;
  if (/^what( is| s)? (the )?(current )?year( is it)?( now)?$|^which year( is it| are we in)?$/.test(t)) return `It's ${d.getFullYear()}.`;
  if (/^(what|which) month( is it)?( now)?$/.test(t)) return `It's ${cap(MONTHS[d.getMonth()]!)}.`;
  const leap = t.match(/\bis (\d{4}|this year|it) (?:a )?leap year\b/);
  if (leap) {
    const y = /^\d/.test(leap[1]!) ? Number(leap[1]) : d.getFullYear();
    return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? `Yes, ${y} is a leap year. One extra day for golf.` : `No, ${y} is not a leap year.`;
  }
  const until = t.match(/^(?:how (?:many|long)(?: days| sleeps)?(?: is it| are there| is there| left)?|days) (?:until|till|to|before) (.+)$/)?.[1];
  const named = until ? FEASTS[until] ?? (() => { const m = until.match(/^(?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: of)? ([a-z]+)$/) ?? until.match(/^([a-z]+) (?:the )?(\d{1,2})(?:st|nd|rd|th)?$/); if (!m) return null; const [day, mon] = /^\d/.test(m[1]!) ? [m[1]!, m[2]!] : [m[2]!, m[1]!]; const k = MONTHS.findIndex((x) => x.startsWith(mon.slice(0, 3)) && mon.length >= 3); return k < 0 ? null : ([k, Number(day), `${Number(day)} ${cap(MONTHS[k]!)}`] as [number, number, string]); })() : null;
  if (named) {
    const today = at(0).getTime();
    let x = new Date(d.getFullYear(), named[0], named[1]);
    if (x.getTime() < today) x = new Date(d.getFullYear() + 1, named[0], named[1]);
    const n = Math.round((x.getTime() - today) / 86_400_000);
    return n === 0 ? `It's today. Happy ${named[2]}!` : n === 1 ? `One day. ${named[2]} is tomorrow.` : `${n} days until ${named[2]}.`;
  }
  const when = t.match(/^what day (?:is|was|will)(?: it)?(?: be)?(?: on)? (?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: of)? ([a-z]+)(?: (\d{4}))?$/);
  const k = when ? MONTHS.indexOf(when[2]!) : -1;
  if (when && k >= 0) { const y = Number(when[3] ?? d.getFullYear()), x = new Date(y, k, Number(when[1])); return x.getMonth() === k ? `${Number(when[1])} ${cap(when[2]!)} ${y} ${x.getTime() < at(0).getTime() ? "was" : "is"} a ${DAYS[x.getDay()]}.` : "That date doesn't exist. Nice try."; }
  return null;
}

const OPPOSITE = Object.fromEntries("up down;hot cold;big small;good bad;happy sad;left right;fast slow;high low;long short;young old;new old;light dark;light heavy;hard soft;open closed;day night;win lose;love hate;true false;yes no;in out;on off;first last;easy difficult;wet dry;black white;front back;start finish;begin end;early late;strong weak;rich poor;full empty;clean dirty;loud quiet;near far;push pull;fade draw;slice hook;fairway rough;birdie bogey".split(";").flatMap((p) => { const [a, b] = p.split(" ") as [string, string]; return [[a, b], [b, a]]; }).reverse());
const letters = (w: string) => w.toUpperCase().split("").join(", ");

function wordPlay(t: string, name: string): string | null {
  const fix = (w: string) => (/^your name$/.test(w) ? name.toLowerCase() : /^my name$/.test(w) ? "" : w).replace(/^(?:the )?word /, "").replace(/[^a-z]/g, "");
  let m = t.match(/^(?:can you |please |how do you |could you )?spell (?:out )?(.+?)(?: for me)?( backwards?| in reverse)?$/);
  if (m) { const w = fix(m[1]!); return w.length > 1 && w.length < 40 && m[1]!.split(" ").length <= 3 ? `${letters(m[2] ? [...w].reverse().join("") : w)}.` : null; }
  m = t.match(/\b(?:spelling (?:of|for)|how to spell) (?:the word )?([a-z]+)/);
  if (m) return `${letters(m[1]!)}.`;
  m = t.match(/^(?:what is |what s |say )(.+?) (?:spelled |spelt )?backwards?$/);
  if (m) { const w = fix(m[1]!); return w ? `${cap([...w].reverse().join(""))}. Easier to write than to say.` : null; }
  m = t.match(/\bhow many letters (?:are )?(?:there )?(?:in|does|has) (.+?)(?: have)?$/);
  if (m) { const w = fix(m[1]!); if (/^(the )?(english )?alphabet$/.test(m[1]!)) return "Twenty-six."; return w ? `${cap(w)} has ${w.length} letters.` : null; }
  m = t.match(/\bhow many ([a-z])(?: s|s)? (?:are )?(?:there )?(?:in|does|has) (.+?)(?: have)?$/);
  if (m) { const w = fix(m[2]!), n = [...w].filter((x) => x === m![1]).length; return w ? `${n === 0 ? "None" : n}. I counted them one by one: ${letters(w)}.` : null; }
  m = t.match(/\b(?:opposite|antonym) of (?:the word )?([a-z]+)$/);
  if (m) return OPPOSITE[m[1]!] ? `${cap(OPPOSITE[m[1]!]!)}.` : null;
  m = t.match(/^is (?:the word )?([a-z]+) a palindrome$/);
  if (m) return [...m[1]!].reverse().join("") === m[1] ? `Yes, ${m[1]} reads the same both ways.` : `No. Backwards, ${m[1]} is ${[...m[1]!].reverse().join("")}.`;
  if (/^(?:can you |please )?(?:say|recite|sing|tell me) the alphabet( backwards?)?$/.test(t)) return `${letters(/backward/.test(t) ? "zyxwvutsrqponmlkjihgfedcba" : "abcdefghijklmnopqrstuvwxyz")}.`;
  return null;
}

function counting(f: string, par: number): string | null {
  f = f.replace(/^add (\S+) (?:to|and) /, "$1 plus ");
  let m = f.match(/^(?:can you |please )?count (?:up )?(?:from (\d+) )?(?:to|till|until) (\d+)$/);
  if (m) { const a = Number(m[1] ?? 1), b = Number(m[2]); return b > a && b - a <= 30 ? `${Array.from({ length: b - a + 1 }, (_, i) => a + i).join(", ")}.` : "I could, but the group behind would like to play. I'll stop at thirty."; }
  m = f.match(/^(?:can you |please )?count (?:down|backwards?) from (\d+)(?: to \d+)?$/);
  if (m) { const a = Number(m[1]); return a > 0 && a <= 30 ? `${Array.from({ length: a }, (_, i) => a - i).join(", ")}. Fore!` : "That's a long countdown. Give me thirty or less."; }
  m = f.match(/^(?:what is |find |solve (?:for )?)?x (?:if|when|where|in) (\d+) ?x (plus|minus) (\d+) (?:equals|is|equal to) (\d+)$/) ?? f.match(/^solve (\d+) ?x (plus|minus) (\d+) (?:equals|is) (\d+)$/);
  if (m) return `x is ${plain((Number(m[4]) - (m[2] === "plus" ? 1 : -1) * Number(m[3])) / Number(m[1]))}.`;
  m = f.match(/\b(area|circumference) of a circle (?:with|of) (?:a )?(radius|diameter) (?:of )?(\d+(?:\.\d+)?)/);
  if (m) { const r = Number(m[3]) / (m[2] === "radius" ? 1 : 2); return `About ${plain(m[1] === "area" ? Math.PI * r * r : 2 * Math.PI * r)}.`; }
  m = f.match(/\barea of a (?:rectangle|square) (?:of |with (?:sides |side )?)?(\d+(?:\.\d+)?)(?: (?:times|by|and) (\d+(?:\.\d+)?))?$/);
  if (m) return `${plain(Number(m[1]) * Number(m[2] ?? m[1]))}.`;
  if (/\broot of (?:minus|negative) (\d+)$/.test(f)) { const v = Math.sqrt(Number(f.match(/(\d+)$/)![1])); return `There's no ordinary number for that. Mathematicians call it ${v === 1 ? "" : `${plain(v)} times `}i, the imaginary one. Like my best round.`; }
  if (/\binfinity\b/.test(f)) return "Still infinity. Not a score I would write down.";
  m = f.match(/\b(\d+) factorial\b|\bfactorial (?:of )?(\d+)\b/);
  if (m) { const k = Number(m[1] ?? m[2]); if (k > 20) return "That's a number with more digits than I'd read out on a tee."; let r = 1; for (let i = 2; i <= k; i++) r *= i; return `${plain(r)}.`; }
  m = f.match(/^(?:is )?(\d+) (?:is )?(?:an? )?(?:even|odd)(?: or (?:even|odd))?(?: number)?$/);
  if (m) return `${m[1]} is ${Number(m[1]!.slice(-1)) % 2 ? "odd" : "even"}.`;
  m = f.match(/\btravels? (\d+(?:\.\d+)?) ?(km|kilomet(?:re|er)s?|miles?|met(?:re|er)s?) in (\d+(?:\.\d+)?) (hours?|minutes?|seconds?)\b.*\b(?:speed|fast)\b/);
  if (m && Number(m[3])) return `${plain(Number(m[1]) / Number(m[3]))} ${/^k/.test(m[2]!) ? "kilometres" : /^mi/.test(m[2]!) ? "miles" : "metres"} ${/^h/.test(m[4]!) ? "an hour" : /^m/.test(m[4]!) ? "a minute" : "a second"}.`;
  m = f.match(/\bat (\d+(?:\.\d+)?) ?(km|kilomet(?:re|er)s?|miles?) (?:an|per) hour (?:for|in) (\d+(?:\.\d+)?) hours?\b.*\bhow far\b|\bhow far\b.*\bat (\d+(?:\.\d+)?) ?(km|kilomet(?:re|er)s?|miles?) (?:an|per) hour (?:for|in) (\d+(?:\.\d+)?) hours?\b/);
  if (m) return `${plain(Number(m[1] ?? m[4]) * Number(m[3] ?? m[6]))} ${/^k/.test((m[2] ?? m[5])!) ? "kilometres" : "miles"}.`;
  m = f.match(/\b(?:average|mean) of ((?:\d+(?:\.\d+)? ?(?:and )?){2,12})$/);
  if (m) { const l = m[1]!.match(/\d+(?:\.\d+)?/g)!.map(Number); return `${plain(l.reduce((a, b) => a + b, 0) / l.length)}.`; }
  m = f.match(/^(?:which|what)(?: number)? is (?:the )?(bigger|larger|greater|higher|more|smaller|less|lower)(?: number)?(?: between)? (\d+(?:\.\d+)?) (?:or|and) (\d+(?:\.\d+)?)$/);
  if (m) { const a = Number(m[2]), b = Number(m[3]), up = /bigger|larger|greater|higher|more/.test(m[1]!); return a === b ? "They're the same." : `${(a > b) === up ? m[2] : m[3]} is ${m[1]}.`; }
  m = f.match(/^is (\d+) (?:a |an )?(prime|even|odd)(?: number)?$/);
  if (m) {
    const n = Number(m[1]);
    if (m[2] !== "prime") return `${(n % 2 === 0) === (m[2] === "even") ? "Yes" : "No"}, ${n} is ${n % 2 ? "odd" : "even"}.`;
    let k = 2;
    while (k * k <= n && n % k) k++;
    return n < 2 ? `No. Primes start at 2.` : k * k > n ? `Yes, ${n} is prime.` : `No. ${n} is ${k} times ${n / k}.`;
  }
  m = f.match(/(?:what|which)(?: number)? comes? (?:next|after)(?: in)? ((?:\d+ ?(?:and )?){3,8})$/) ?? f.match(/^((?:\d+ ?(?:and )?){3,8})(?: what| which)(?: number)? (?:is|comes) next$/);
  if (m) {
    const s = m[1]!.match(/\d+/g)!.map(Number), n = s.length, d = s.slice(1).map((x, i) => x - s[i]!);
    if (d.every((x) => x === d[0])) return `${s[n - 1]! + d[0]!}. It goes ${d[0]! < 0 ? "down" : "up"} by ${Math.abs(d[0]!)} each time.`;
    if (s.every((x) => x) && s.slice(1).every((x, i) => x / s[i]! === s[1]! / s[0]!)) return `${plain(s[n - 1]! * (s[1]! / s[0]!))}. Each one is times ${plain(s[1]! / s[0]!)}.`;
    if (s.slice(2).every((x, i) => x === s[i]! + s[i + 1]!)) return `${s[n - 1]! + s[n - 2]!}. Each number is the two before it, added. That's Fibonacci.`;
    const dd = d.slice(1).map((x, i) => x - d[i]!);
    if (dd.length && dd.every((x) => x === dd[0])) return `${s[n - 1]! + d[d.length - 1]! + dd[0]!}. The gaps grow by ${dd[0]} each time.`;
    return "I don't see the pattern, and I'd rather say so than make one up.";
  }
  m = f.match(/^(?:if )?i have (\d+) ([a-z ]+?) (?:and|then) (?:i )?(lose|lost|give away|gave away|give you|gave you|eat|ate|sell|sold|drop|dropped|use|used|break|broke|buy|bought|find|found|get|got|win|won) (\d+)(?: more| of them| away)?(?: [a-z]+)? how many (?:are left|do i have|have i got|are there|remain|[a-z ]+ left).*$/);
  if (m) { const a = Number(m[1]), b = Number(m[4]), less = /lose|lost|give|gave|eat|ate|sell|sold|drop|use|break|broke/.test(m[3]!), r = less ? a - b : a + b; return r < 0 ? "You can't lose more than you have. Although in golf it feels that way." : `${r}.${/ball/.test(m[2]!) && less ? " Keep the good ones for the holes with no water." : ""}`; }
  // NHR: a claim about a sum is checked, not agreed with
  m = f.match(/^(?:is |so |but )?(.+?) (?:is|equals|makes) (?:equal to )?(\d+(?:\.\d+)?)(?: right| correct| true| isn t it| yes)?$/);
  m ??= f.match(/^is (.+ .+) (\d+(?:\.\d+)?)$/);
  const claim = m ? sum(m[1]!) : null;
  if (m && claim !== null && / /.test(m[1]!)) return Math.abs(claim - Number(m[2])) < 1e-9 ? `Yes, ${plain(claim)}.` : `No, it's ${plain(claim)}. I count strokes for a living, so I have to be strict.`;
  const q = f.replace(/^(?:hey |ok |okay |so |now )*(?:(?:can you |could you |please )*(?:tell me |calculate |compute |work out |solve |add up |add |do )?)(?:what is |what s |whats |what are |how much is |how much are |what does )?/, "").replace(/ (?:equal|equals|make|come to|please|then)$/, "");
  // NHR: "what is 7 and 8" adds; "one and two" on its own is not a sum
  // NHR: "three and two" is a match play result, not a sum
  if (/^([2-9]|10) and [1-8]$/.test(q) && Number(q.split(" ")[0]) > Number(q.split(" ")[2])) return null;
  const v = / /.test(q) ? sum(q === f ? q : q.replace(/ and (?=\d)/g, " plus ")) : null;
  if (v === null) return null;
  if (!Number.isFinite(v)) return "You can't divide by zero. It's like asking for the ball back from the lake.";
  if (Number.isNaN(v)) return null;
  return `${v < 0 ? `Minus ${plain(-v)}` : plain(v)}.${v === par ? " That's par here." : v === 18 ? " A full round." : v === 72 ? " Par on most courses." : ""}`;
}

// NHR: chance: seeded by the moment, so a test can repeat it
export function chance(t: string, seed: number): string | null {
  const r = (n: number) => Math.floor((Math.abs(Math.sin(seed * 12.9898 + 78.233)) * 43758.5453) % n);
  if (/\b(flip|toss) (a |the |me a )?coin\b|^heads or tails$/.test(t)) return r(2) ? "Heads. You have the honour." : "Tails. The others go first.";
  const sided = figures(t).match(/\b(\d+) ?(?:sides?|sided)\b/);
  if (sided && /\b(dice|die)\b/.test(t)) return Number(sided[1]) > 1 ? `It's a ${r(Number(sided[1])) + 1}, out of ${sided[1]}.` : "That's a marble, not a die.";
  const dice = t.match(/\b(?:roll|throw) (?:a |the |me a |two |2 |some )?(dice|die)\b/);
  if (dice) return /\b(two|2)\b/.test(t) ? `${r(6) + 1} and ${Math.floor(r(36) / 6) + 1}.` : `It's a ${r(6) + 1}.`;
  const m = figures(t).match(/\b(?:number|pick|choose|random)\b.*\b(?:between|from) (\d+) (?:and|to) (\d+)$/);
  if (m && Number(m[2]) > Number(m[1])) return `${Number(m[1]) + r(Number(m[2]) - Number(m[1]) + 1)}.`;
  if (/^(rock paper scissors|paper scissors rock|let s play rock paper scissors)( shoot)?$/.test(t)) return ["Rock. And I promise I picked before you did.", "Paper. It's what the scorecard is made of.", "Scissors. If you have rock, well played."][r(3)]!;
  return null;
}

// NHR: an answer the phone can work out, or null
export function general(said: string, c: { now: number; name: string; par: number }): string | null {
  const t = tidy(said).replace(/^(?:so |now |okay |ok |well |and |please )+/, "").replace(/ please$/, "");
  const f = figures(said.replace(/[’‘]/g, "'").replace(/'/g, " ")).replace(/^(?:so |now |okay |ok |well |please )+/, "").replace(/ please$/, "");
  return calendar(t, c.now) ?? chance(t, Math.floor(c.now / 1000)) ?? wordPlay(t, c.name) ?? convert(f) ?? counting(f, c.par);
}
