// NHR - Nahid Hasan Rayan
// phrases.ts: static phrase bank in English and Malay; numbers come only from engine facts
export type Lang = "en" | "ms";

type Bank = {
  advice: (club: string, d: number, g: number, u: string) => string;
  distances: (f: number, m: number, b: number, u: string) => string;
  decline: string;
  banned: string;
  quiet: string;
  resume: string;
  tee: (visits: number, misses: number, dir: string) => string;
  dir: Record<"left" | "right" | "short" | "long", string>;
  readback: (who: string, n: number, hole: number) => string;
  saved: (who: string, n: number) => string;
  layup: (club: string, d: number, u: string) => string;
  lightning: string;
  siren: string;
  heat: (band: string) => string;
  daylight: (holes: number) => string;
  battery: string;
  pace: (min: number) => string;
  routine: string;
  // NHR: what the caddy says when the golfer wants to hear its voice for the first time
  hello: string;
  wildlife: string;
  poorGps: string;
  offHole: string;
  cardLogged: string;
  cardMixed: string;
  cardStated: string;
};

// NHR: phrases
export const PHRASES: Record<Lang, Bank> = {
  en: {
    advice: (c, d, g, u) => `${c}. ${d} ${u} to the pin, give or take ${g}.`,
    distances: (f, m, b, u) => `Front ${f}, middle ${m}, back ${b} ${u}.`,
    decline: "Competition rules: I cannot give advice. Distances only.",
    banned: "Distance devices are banned by the Committee: scoring only.",
    quiet: "Okay, I will stay quiet. Safety alerts still sound.",
    resume: "I am back.",
    tee: (v, k, d) => `Last ${v} times here you missed ${d} ${k} times off the tee.`,
    dir: { left: "left", right: "right", short: "short", long: "long" },
    readback: (p, n, h) => `${p}, ${n} on hole ${h}. Correct?`,
    saved: (p, n) => `Saved. ${p}, ${n}.`,
    layup: (c, d, u) => `Lay up to leave ${d} ${u}, your best ${c} distance.`,
    lightning: "Lightning risk. Play must stop now. Walk to the clubhouse. Not under trees, not in a hut beside trees.",
    siren: "The club siren has sounded. Play must stop. Take shelter now.",
    heat: (b) => `Heat is at ${b}. Drink water now and find shade between shots.`,
    daylight: (n) => `About ${n} holes of daylight left at this pace.`,
    battery: "Battery low. Saver mode is on.",
    pace: (m) => `We are ${m} minutes behind time par. Ready golf on the next tee will help.`,
    routine: "Pick a small target. One rehearsal. Breathe out. Commit.",
    hello: "I'm Mango, a golf caddy that lives on this phone. I measure distances, suggest a club, keep the score, know the Rules, and own up when I'm not sure.",
    wildlife: "Before we go: bags zipped and food away. Macaques take both.",
    poorGps: "GPS is weak here, so I have widened the give or take.",
    offHole: "You are not at this hole, so distances and advice are off. You can still score.",
    cardLogged: "This golfer's distances, from logged shots.",
    cardMixed: "From logged shots. Clubs marked * are the golfer's own estimate.",
    cardStated: "The golfer's own estimates. No shots logged yet.",
  },
  ms: {
    advice: (c, d, g, u) => `${c}. ${d} ${u} ke bendera, lebih kurang ${g}.`,
    distances: (f, m, b, u) => `Depan ${f}, tengah ${m}, belakang ${b} ${u}.`,
    decline: "Peraturan pertandingan: saya tidak boleh beri nasihat. Jarak sahaja.",
    banned: "Peranti jarak dilarang oleh Jawatankuasa: skor sahaja.",
    quiet: "Baik, saya diam. Amaran keselamatan tetap berbunyi.",
    resume: "Saya kembali.",
    tee: (v, k, d) => `Dalam ${v} kali lepas di sini, ${k} kali pukulan anda tersasar ke ${d}.`,
    dir: { left: "kiri", right: "kanan", short: "pendek", long: "panjang" },
    readback: (p, n, h) => `${p}, ${n} di lubang ${h}. Betul?`,
    saved: (p, n) => `Disimpan. ${p}, ${n}.`,
    layup: (c, d, u) => `Letak bola untuk tinggal ${d} ${u}, jarak terbaik ${c} anda.`,
    lightning: "Risiko kilat. Berhenti bermain dan pergi ke rumah kelab sekarang. Jangan berlindung di bawah pokok.",
    siren: "Siren kelab berbunyi. Berhenti bermain dan berlindung sekarang.",
    heat: (b) => `Cuaca panas tahap ${b}. Minum air dan cari tempat teduh.`,
    daylight: (n) => `Lebih kurang ${n} lubang lagi sebelum gelap.`,
    battery: "Bateri rendah. Mod jimat dihidupkan.",
    pace: (m) => `Kita lewat ${m} minit. Main sedia pada tee seterusnya.`,
    routine: "Pilih sasaran kecil. Satu latihan hayun. Hembus nafas. Yakin.",
    hello: "Saya Mango, kedi golf dalam telefon ini. Saya ukur jarak, cadang kayu, simpan skor dan tahu Peraturan.",
    wildlife: "Sebelum mula: zip beg dan simpan makanan. Kera suka ambil.",
    poorGps: "GPS lemah di sini, jadi julat jarak saya luaskan.",
    offHole: "Anda tidak berada di lubang ini, jadi jarak dan nasihat dimatikan. Skor masih boleh direkod.",
    cardLogged: "Jarak pemain ini, dari pukulan yang direkod.",
    cardMixed: "Dari pukulan yang direkod. Kayu bertanda * ialah anggaran pemain sendiri.",
    cardStated: "Anggaran pemain sendiri. Belum ada pukulan direkod.",
  },
};
