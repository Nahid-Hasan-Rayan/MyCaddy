// NHR - Nahid Hasan Rayan
// chat.ts: what an open answer may never say, and what is stripped from a question before it leaves the phone
export const CHAT_MAX = 420;

const CLUB = "(?:driver|\\d{1,2}[- ]?(?:iron|wood|hybrid)|(?:three|four|five|six|seven|eight|nine)[- ](?:iron|wood)|hybrid|rescue|(?:pitching|sand|gap|lob) wedge|wedge|putter|pw|sw)";
const RULES: [string, RegExp][] = [
  ["distance", /\b\d+(?:\.\d+)?\s*(?:m|metres?|meters?|yards?|yds?|yd|meter|ela)\b/i],
  ["distance", /\b(?:hundred|ninety|eighty|seventy|sixty|fifty|forty|thirty|twenty|ten)\s+(?:metres?|meters?|yards?)\b/i],
  ["club", new RegExp(`\\b(?:take|hit|use|try|grab|pull|play|choose|go with|guna|cuba|ambil)\\b[^.?!]{0,24}\\b${CLUB}\\b`, "i")],
  ["club", new RegExp(`\\b(?:one|1|two|2) (?:more|less|extra) club\\b`, "i")],
  ["slope", /\b(?:plays? like|uphill|downhill|elevation|slope)\b/i],
  ["storm", /\b(?:safe|fine|okay|ok|selamat)\b[^.?!]{0,30}\b(?:lightning|thunder|storm|kilat|guruh|ribut)\b|\b(?:lightning|thunder|storm|kilat|guruh)\b[^.?!]{0,40}\b(?:safe|fine|okay|ok|selamat)\b/i],
  ["link", /https?:\/\/|www\./i],
];

// NHR: the reason an open answer is refused, or null when it may be spoken; the caddy's own engine answers these instead
export function chatProblem(text: string): string | null {
  const t = text.trim();
  if (!t) return "empty";
  if (t.length > CHAT_MAX) return "long";
  for (const [why, re] of RULES) if (re.test(t)) return why;
  return null;
}

// NHR: take out contact details, long numbers, positions and the names of people in the round before a question is sent
export function redact(text: string, names: string[] = []): string {
  let t = text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[removed]")
    .replace(/https?:\/\/\S+/gi, "[removed]")
    .replace(/-?\d{1,3}\.\d{3,}/g, "[removed]")
    .replace(/\+?\d(?:[\s()-]?\d){6,}/g, "[removed]");
  for (const n of names) {
    const w = n.trim();
    if (w.length < 2 || /^you$/i.test(w)) continue;
    t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu"), "a friend");
  }
  return t.replace(/\s+/g, " ").trim();
}
