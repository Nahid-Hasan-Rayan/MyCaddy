// NHR - Nahid Hasan Rayan
// keep.test.ts: one voice in two languages, a conversation that is kept, Malay answers, and a phone that stays cool
import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENTRIES } from "../src/brain/think";
import { KNOW_MS, knowMs } from "../src/brain/knowledgeMs";
import { isWarm, mayRest, REST_MS } from "../src/core/cool";
import { fresh, turn, type DialogContext, type DialogState, type Turn } from "../src/core/dialog";
import { emptyMemory, LEFT_OUT } from "../src/core/memory";
import { Settings } from "../src/core/settings";
import { BEATS, SWING } from "../src/core/lab";
import { COLUMNS, HEAD_PATH, ROWS, SWING_TIMES } from "../src/core/swingFrames";
import { thread } from "../src/core/thread";
import { planSpoken, planVoice, type VoiceIndex } from "../src/core/voicePack";

const read = (f: string): VoiceIndex => JSON.parse(readFileSync(new URL(`../src/voice/${f}.json`, import.meta.url), "utf8")) as VoiceIndex;
const en = read("calm"), ms = read("calm-ms");
const base: DialogContext = { players: [{ id: "p1", name: "You", me: true }], clubs: ["driver", "7-iron"], par: 4, hole: 3, lang: "ms", caddyName: "Mango", inRound: true, now: 1e9, memory: emptyMemory() };
const talk = (lang: "en" | "ms", ...said: string[]): Turn => {
  let s: DialogState = fresh(), t!: Turn;
  for (const x of said) { t = turn(s, x, { ...base, lang }); s = t.state; }
  return t;
};

describe("one voice", () => {
  it("@M06 nothing in the app can speak with the phone's own voice", () => {
    const files = ["src/adapters/real.ts", "src/adapters/calmVoice.ts", "src/state.tsx", "src/screens/Me.tsx", "package.json"].map((f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8")).join("\n");
    expect(files).not.toMatch(/expo-speech"|Speech\.speak|getAvailableVoices/);
    // NHR: the caddy never turns its own voice down in the middle of a sentence
    expect(files).not.toMatch(/volume = 0\.\d/);
  });

  it("@M06 a name it cannot say is left out, a number never is, and what is lost is on the screen", () => {
    const names = planSpoken("Zebulon, 5 on hole 3. Save it?", en);
    expect(names.whole).toBe(false);
    expect(names.plan.join(" ")).toMatch(/^5 .*on hole.*save it/);
    const lost = planSpoken("The quokka weighs 4 xylophones. Save it?", en).plan.join(" ");
    expect(lost).not.toMatch(/weighs/);
    expect(lost).toMatch(/screen/);
    // NHR: when most of a sentence is names, the little that is left would mean something else
    expect(planSpoken("Zebulon Xanthippe Quillon save it?", en).plan.join(" ")).not.toMatch(/save it/);
    expect(planSpoken("Xylophonic marsupials flabbergast.", en).plan.join(" ")).toMatch(/answer is on your screen/);
    expect(planSpoken("Water: 1250 to reach, 7.4 to carry.", en).plan.join(" ")).toMatch(/1 thousand 2 hundred 50 .*7 point 4/);
    for (const x of ["Ahmad, 5 on hole 3. Save it?", "Siti, 4 on hole 7. Save it?"]) expect(planVoice(x, en), x).not.toBeNull();
  });

  it("@S05 Malay is spoken in the same voice: numbers, clubs, scores and every golf answer", () => {
    expect(statSync(new URL("../assets/voice/calm-ms.bin", import.meta.url)).size).toBe(Math.max(...Object.values(ms).map(([at, size]) => at + size)));
    for (const [id, a] of Object.entries(KNOW_MS)) expect(planVoice(a, ms, "ms"), id).not.toBeNull();
    for (const x of ["Anda, 5 untuk lubang 3. Simpan?", "Disimpan. 4 untuk Anda di lubang 7.", "Baik, saya cakap Bahasa Melayu.", "Baik, saya berhenti.", 'Kata "ya" untuk teruskan, atau "tidak".', "Selebihnya ada di skrin anda."]) expect(planVoice(x, ms, "ms"), x).not.toBeNull();
    for (let n = 0; n <= 500; n++) expect(ms[`${n}`], String(n)).toBeDefined();
  });
});

describe("two languages", () => {
  it("@S05 the language changes both ways, in either language", () => {
    const to = (lang: "en" | "ms", x: string) => { const c = talk(lang, x).command; return c?.do === "set" ? c.change.patch(Settings.parse({})).lang : undefined; };
    for (const x of ["speak Malay", "switch back to malay", "can you talk in malay please", "bahasa melayu", "cakap melayu"]) for (const l of ["en", "ms"] as const) expect(to(l, x), `${l} ${x}`).toBe("ms");
    for (const x of ["speak English", "english please", "cakap bahasa inggeris", "tukar ke bahasa inggeris", "can you speak english"]) for (const l of ["en", "ms"] as const) expect(to(l, x), `${l} ${x}`).toBe("en");
    expect(to("en", "speak mandarin")).toBeUndefined();
  });

  it("@S05 golf questions in Malay get Malay answers, and warnings still come first", () => {
    for (const id of Object.keys(KNOW_MS)) expect(ENTRIES[id], id).toBeDefined();
    const ask: Record<string, string> = { "bola saya hilang": "lost_ball", "macam mana keluar bunker": "bunker_how", "kenapa saya selalu slice": "slice_fix", "bola masuk air": "penalty_area", "boleh saya cabut bendera": "flagstick", "siapa pukul dulu": "order_of_play" };
    for (const [q, id] of Object.entries(ask)) expect(talk("ms", q).say, q).toBe(KNOW_MS[id]);
    expect(knowMs("selamat pagi")).toBeNull();
    // NHR: the closest answer wins, not the first
    expect(knowMs("macam mana keluar bunker fairway")?.id).toBe("fairway_bunker");
    expect(talk("ms", "ada guruh").command).toEqual({ do: "safety", event: "thunder" });
    expect(talk("ms", "hubungi 999").command).toEqual({ do: "safety", event: "emergency" });
    expect(talk("ms", "berapa jauh ke bendera").command).toEqual({ do: "distance" });
    // NHR: advice in Malay goes through the same rules gate as advice in English
    expect(talk("ms", "kenapa saya selalu slice").gate).toBe("golf_note");
  });

  it("@S05 rounds, groups and the restart can be asked for in Malay", () => {
    expect(talk("ms", "tamatkan pusingan", "ya").command).toEqual({ do: "endRound" });
    expect(talk("ms", "mulakan kumpulan", "mulakan").command).toEqual({ do: "group", act: "start", agreed: true });
    expect(talk("ms", "mula semula").command).toEqual({ do: "restart" });
  });
});

describe("the conversation is kept", () => {
  const day = 86_400_000, t0 = new Date(2026, 11, 26, 10).getTime();
  it("@M03 everything that was said is shown, newest first, once, with a mark for each day", () => {
    const journal = [{ ts: t0, me: "how far", caddy: "150 metres." }, { ts: t0 + day, me: "what club", caddy: "7-iron." }];
    const live = [{ ts: t0 + day + 5, who: "me", text: "what club" }, { ts: t0 + day + 900, who: "caddy", text: "7-iron." }, { ts: t0 + day + 5000, who: "caddy", text: "I think I heard thunder." }, { ts: t0 + day + 6000, who: "system", text: "hidden" }];
    const all = thread(journal, live);
    expect(all.map((x) => x.text)).toEqual(["I think I heard thunder.", "7-iron.", "what club", "150 metres.", "how far"]);
    expect(all.filter((x) => x.day).map((x) => x.text)).toEqual(["what club", "how far"]);
  });
  it("@C5 private words are not shown a second time in full", () => {
    const all = thread([{ ts: t0, me: LEFT_OUT, caddy: "" }], [{ ts: t0 - 500, who: "me", text: "my pin number is 1234" }]);
    expect(all.map((x) => x.text)).toEqual([LEFT_OUT]);
  });
  it("@M03 two thousand exchanges are put together quickly", () => {
    const journal = Array.from({ length: 2000 }, (_, i) => ({ ts: t0 + i * 60_000, me: `question ${i}`, caddy: `answer ${i}` })), at = performance.now();
    expect(thread(journal, [])).toHaveLength(4000);
    expect(performance.now() - at).toBeLessThan(400);
  });
  it("@M03 memory is on by default", () => expect(Settings.parse({}).memory).toBe(true));
});

describe("a phone that stays cool", () => {
  it("@M10 warm starts at once and ends only when it is cool again", () => {
    expect([-1, 0, 1, 2, 3].map((x) => isWarm(false, x))).toEqual([false, false, false, true, true]);
    expect([-1, 0, 1, 2].map((x) => isWarm(true, x))).toEqual([false, false, true, true]);
  });
  it("@M10 the screen rests only when nobody touches it, nothing is open and no warning is up", () => {
    const c = { on: true, keptAwake: true, busy: false, sheet: false, alert: false, idleMs: REST_MS, warm: false };
    expect(mayRest(c)).toBe(true);
    for (const x of [{ on: false }, { keptAwake: false }, { busy: true }, { sheet: true }, { alert: true }, { idleMs: REST_MS - 1 }]) expect(mayRest({ ...c, ...x }), JSON.stringify(x)).toBe(false);
    expect(mayRest({ ...c, warm: true, idleMs: REST_MS / 3 })).toBe(true);
  });
});

describe("the swing pictures", () => {
  it("@S06 there is a picture for every moment, close together at the strike, and the path follows the same poses", () => {
    expect(existsSync(new URL("../assets/swing/swing.webp", import.meta.url))).toBe(true);
    expect(SWING_TIMES.length).toBeGreaterThan(40);
    expect(COLUMNS * ROWS).toBeGreaterThanOrEqual(SWING_TIMES.length);
    for (let i = 1; i < SWING_TIMES.length; i++) expect(SWING_TIMES[i]!).toBeGreaterThan(SWING_TIMES[i - 1]!);
    expect(SWING_TIMES[SWING_TIMES.length - 1]!).toBeLessThanOrEqual(SWING[SWING.length - 1]!.t);
    const near = SWING_TIMES.filter((t) => Math.abs(t - BEATS.impact) < 0.05);
    expect(near.length).toBeGreaterThanOrEqual(5);
    // NHR: the club head is fastest just before the ball, so its dots are furthest apart there
    const gap = HEAD_PATH.slice(1).map((q, i) => ({ t: q[2], d: Math.hypot(q[0] - HEAD_PATH[i]![0], q[1] - HEAD_PATH[i]![1]) })), top = gap.reduce((a, b) => (b.d > a.d ? b : a));
    expect(Math.abs(top.t - BEATS.impact)).toBeLessThan(0.1);
  });
});
