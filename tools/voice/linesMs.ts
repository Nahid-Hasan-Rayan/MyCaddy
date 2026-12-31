// NHR - Nahid Hasan Rayan
// linesMs.ts: everything the caddy may need to say in Malay, read from the source, for speakMs.py to record; run: npx tsx tools/voice/linesMs.ts lines-ms.json
import { readFileSync, writeFileSync } from "node:fs";
import { STORY } from "../../app/src/core/about";
import { KNOW_MS } from "../../app/src/brain/knowledgeMs";
import { pieceKey, spokenText } from "../../app/src/core/voicePack";
import { PEOPLE } from "./names";

const app = new URL("../../app/src/", import.meta.url);
const FILES = ["core/dialog.ts", "core/smalltalk.ts", "core/general.ts", "core/voiceSettings.ts", "core/caddy.ts", "core/callText.ts", "core/leaders.ts", "core/lesson.ts", "core/phrases.ts", "core/online.ts", "core/sky.ts", "core/plainAsk.ts", "core/heat.ts", "core/skies.ts", "core/spokenGroup.ts", "core/missed.ts", "core/dates.ts", "core/golfAsk.ts", "core/memory.ts", "core/voicePack.ts", "core/banter.ts", "core/listen.ts", "core/strings.ts", "screens/VoiceGlobal.tsx", "screens/Conversation.tsx", "screens/Play.tsx", "screens/Safety.tsx", "screens/Improve.tsx", "screens/Lab.tsx", "screens/Rehearse.tsx", "screens/Rounds.tsx", "screens/Caddy.tsx", "screens/MemoryView.tsx", "watch.ts", "lobby.tsx", "missed.tsx", "state.tsx"];
const MALAY = /\b(sasar|hayunan|lancar|saya|anda|tidak|tak|yang|untuk|dan|lubang|boleh|kata|ini|itu|baik|belum|kayu|mod|jarak|tiada|padang|main|pukul|pukulan|dengan|dalam|ialah|semua|lagi|dimatikan|dihidupkan|bola|cuaca|hari|pusat|sila|semasa|telefon|peraturan|jika|ada|adakah|ke|di|dari|akan|sudah|telah|simpan|disimpan|skor|kumpulan|pusingan|minum|air|angin|hujan|panas|guruh|siren|kilat|berapa|mana|siapa|apa|bila|kenapa|sebab|atau|tetapi|tapi|juga|sahaja|dahulu|sekarang|esok|semalam|mungkin|betul|salah|ya|kiri|kanan|tengah|depan|belakang|hadapan|lebih|kurang|kira|mata|markah|suara|bahasa|melayu|nota|tolong|terima|kasih|selamat|pagi|petang|malam|tengah hari|jauh|dekat|bendera|peratus|darjah|jam|minit|pemain|semuanya|cuba|buka|tutup|hidup|mati|bahaya|tiup|cakap)\b/i;
const lines = new Map<string, string>();
const add = (raw: string) => {
  const t = spokenText(raw.replaceAll("${c.caddyName}", "Mango").replaceAll("${s.caddyName}", "Mango"), "ms").replace(/^[\s,;:.)]+/, "").replace(/[\s(]+$/, "");
  const key = pieceKey(t);
  // NHR: "18.2" is said with the word for the point; the key stays as it is written
  if (key && /[a-z]/.test(key) && !lines.has(key)) lines.set(key, t.replace(/(\d)\.(\d)/g, "$1 perpuluhan $2"));
};

const words = new Set<string>();
const gaps = (t: string) => t.replace(/\$\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, "#");
const take = (bare: string) => {
  for (const s of bare.match(/[^.!?]+[.!?]*["']?/g) ?? []) for (const part of s.split("#")) add(part);
  // NHR: single words only from lines that are put together while speaking; fixed lines are recorded whole
  if (bare.includes("#")) for (const w of bare.replace(/#/g, " ").split(/\s+/)) if (/^[A-Za-z'-]{2,}$/.test(pieceKey(w))) words.add(pieceKey(w));
};
for (const f of FILES) {
  let src = "";
  try { src = readFileSync(new URL(f, app), "utf8"); } catch { continue; }
  src = src.split("\n").filter((l) => !/^\s*(\/\/|import)/.test(l)).join("\n");
  // NHR: after "ms ?" it is Malay, whatever the words are, also inside another line
  for (const m of src.matchAll(/(?:\bms|=== "ms") \? (?:"((?:[^"\\\n]|\\.){2,500})"|'((?:[^'\\\n]|\\.){2,500})'|`([^`\n]{2,600})`)/g)) {
    const bare = gaps((m[1] ?? m[2] ?? m[3]!).replace(/\\(["'])/g, "$1"));
    if (/^[^<>{}=]*$/.test(bare)) take(bare);
  }
  for (const m of src.matchAll(/"((?:[^"\\\n]|\\.){2,500})"|'((?:[^'\\\n]|\\.){2,500})'|`([^`\n]{2,600})`/g)) {
    const t = (m[1] ?? m[2] ?? m[3]!).replace(/\\(["'])/g, "$1");
    const bare = t.replace(/\$\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, "#");
    if (!MALAY.test(bare) || /=>|<\/|\\b|\\d|\(\?|\|\||&&|[=!]==|^\W*$/.test(bare) || /\b(the|you|your|and|with|is|are|of|for|this|that)\b/i.test(bare)) continue;
    for (const s of bare.match(/[^.!?]+[.!?]*["']?/g) ?? []) for (const part of s.split("#")) add(part);
    if (!bare.includes("#") && bare.split(" ").length <= 40) add(bare);
    // NHR: single words only from lines that are put together while speaking; fixed lines are recorded whole
    if (bare.includes("#")) for (const w of bare.replace(/#/g, " ").split(/\s+/)) if (/^[A-Za-z'-]{2,}$/.test(pieceKey(w))) words.add(pieceKey(w));
  }
}
for (const a of Object.values(KNOW_MS)) {
  add(a);
  for (const s of a.match(/[^.!?]+[.!?]+/g) ?? []) add(s);
}
// NHR: clubs, units and the short words that join numbers
for (const p of STORY) for (const s of p.ms.match(/[^.!?]+[.!?]+/g) ?? []) add(s.trim());
for (const x of [...["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"].flatMap((d) => [`Hari ini ${d}`, `Esok ${d}`, d]), ...["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"].flatMap((m) => [m, `${m}.`]), "Pukul", "pagi", "tengah hari", "petang", "malam", "pagi.", "tengah hari.", "petang.", "malam.", "minit pagi", "minit petang", "minit", "minit.", "saat", "saat.", "jam", "jam.",
  "Baik. Saya ingatkan dalam", "Baik. Saya ingatkan pukul", "Baik. Saya ingatkan esok pukul", "Saya ingatkan dalam", "Saya ingatkan pukul", "Saya ingatkan esok pukul", "Saya ingatkan di lubang", "Pemasa ditetapkan dalam", "Pemasa ditetapkan pukul", "Pemasa ditetapkan esok pukul", "Penggera ditetapkan dalam", "Penggera ditetapkan pukul", "Penggera ditetapkan esok pukul", "Masa tamat.", "Ini peringatan anda.", "Ini penggera anda.", "Semasa anda tiada.", "Anda tiada peringatan.", "peringatan.", "Yang seterusnya dalam", "Yang seterusnya di lubang", "Tiada apa-apa untuk dibatalkan.", "Sudah dibatalkan.", "Semuanya dibatalkan.", "Senarai sudah penuh.", "Batalkan satu dahulu.", "Baik, tiada peringatan.", "Baik.", "Bila? Contohnya, dalam tiga puluh minit, atau pukul lima petang.",
  ...["utara", "timur laut", "timur", "tenggara", "selatan", "barat daya", "barat", "barat laut"].flatMap((d) => [d, `${d}.`]), "cerah", "separa berawan", "mendung", "berkabus", "renyai", "hujan ringan", "hujan", "hujan lebat", "ribut petir", "sekarang", "peratus", "Ramalan padang", "Ramalan esok", "Ramalan kata", "darjah", "terasa seperti", "hingga", "Angin", "angin", "kilometer sejam dari", "sekarang.", "peratus kemungkinan hujan dalam beberapa jam lagi.", "peratus kemungkinan hujan.", "Ini ramalan", "Matahari terbenam pukul", "untuk Anda di lubang", "Anda ada", "Tukar kepada", "Main.", "Tingkatkan.", "Kedi.", "Tetapan.", "Makmal pukulan.", "Lubang.", "Kad skor.", "Pusingan anda.", "Beg anda.", "Latihan.", "Mod play.", "Mod learn.", "Mod relax.", "Mod practice.", "Mod demo.", "Seorang pemain mahu sertai kumpulan anda. Benarkan?", "Skrin dihidupkan.", "Skrin digelapkan.", "Mod demo tidak dibuka.", "Demo tamat.", "driver", "kayu tiga", "kayu lima", "hybrid", "besi empat", "besi lima", "besi enam", "besi tujuh", "besi lapan", "besi sembilan", "pitching wedge", "gap wedge", "sand wedge", "lob wedge", "putter", "meter", "ela", "peratus", "perpuluhan", "ribu", "ratus", "darjah", "minit", "jam", "lubang", "par", "Selebihnya ada di skrin anda.", "Jawapannya ada di skrin anda.", "Satu pukulan pada satu masa.", "Bukit Jalil", "KLGCC West"]) add(x);
for (const w of [...words, ...PEOPLE]) add(w);

// NHR: numbers as Malay says them
const ONES = ["kosong", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan"];
export const malayNumber = (n: number): string => {
  if (n < 10) return ONES[n]!;
  if (n === 10) return "sepuluh";
  if (n === 11) return "sebelas";
  if (n < 20) return `${ONES[n - 10]} belas`;
  if (n < 100) return `${ONES[Math.floor(n / 10)]} puluh${n % 10 ? ` ${ONES[n % 10]}` : ""}`;
  return `${n < 200 ? "seratus" : `${ONES[Math.floor(n / 100)]} ratus`}${n % 100 ? ` ${malayNumber(n % 100)}` : ""}`;
};
for (let n = 0; n <= 500; n++) lines.set(`${n}`, `${malayNumber(n)},`);
for (let n = 0; n <= 120; n++) lines.set(`${n}.`, `${malayNumber(n)}.`);

writeFileSync(process.argv[2] ?? "lines-ms.json", JSON.stringify([...lines].map(([key, text]) => ({ key, text })), null, 0));
console.log(`${lines.size} pieces, ${[...lines.values()].reduce((a, t) => a + t.split(" ").length, 0)} words`);
