// NHR - Nahid Hasan Rayan
// state.tsx: app state and actions; screens call these and never touch ports directly
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { randomUUID } from "expo-crypto";
import { missTendency, recordTee, newCard, review, type Card as RecallCard, type HoleArms, type Visit } from "./engine";
import { loadCourse, playOrder, type Course } from "./core/course";
import { readSettings, shownName, type Settings } from "./core/settings";
import { scorecard, scoreEvent, resolveEvent, cellKey, type Cell, type Round, type Player, type Format } from "./core/round";
import { newTally, Outbox, type Context as OutCtx, type Message, type RoundTally } from "./core/outbox";
import { FixWindow, type PinSpot } from "./core/distance";
import { clubModel, type ClubModel, type Shot } from "./core/twin";
import { PHRASES } from "./core/phrases";
import type { Fix, Ports, StoredEvent } from "./ports";
import { WalkGps } from "./adapters/fake";
import { FieldGps } from "./adapters/fieldGps";
import type { Recognizer } from "./core/listen";
import { attention, type Attention } from "./core/attention";
import { useLobby } from "./lobby";
import { DEMO_PLAYERS, demoHistory, partnerScore } from "./core/demoData";
import { heatBand, heatIndexC, holesOfDaylight, lightning, stormKm } from "./engine";
import { VoiceId } from "./voiceId";
import { word } from "./core/wording";
import { emptyMemory, readMemory, type Memory } from "./core/memory";
import { askOnline, fetchForecast, FORECAST_MS, lookUp, type Forecast } from "./core/online";

const ENDPOINTS = require("../../contracts/endpoints.json") as { proxy: string };
// NHR: the proxy counts as set up only once a real https address replaces the placeholder
const PROXY_READY = ENDPOINTS.proxy.startsWith("https://") && !ENDPOINTS.proxy.includes("REPLACE-ME");
import { lockedMode } from "./core/lobby";

const PACK = require("../../packs/bukit-jalil.json") as unknown;

// NHR: practice entry type
export interface PracticeEntry {
  ts: number;
  drill: string;
  hits: number;
}
interface Persisted {
  shots: Shot[];
  visits: Record<string, Visit[]>;
  arms: Record<string, HoleArms>;
  practice: PracticeEntry[];
  recall: RecallCard[];
  rounds: { ts: number; gross: number; holes: number }[];
}
const EMPTY: Persisted = { shots: [], visits: {}, arms: {}, practice: [], recall: [], rounds: [] };

// NHR: start options type
export interface StartOptions {
  tee: string;
  holes: 9 | 18;
  start: 1 | 10;
  format: Format;
  handicapRound: boolean;
  teeTime: string;
  others: string[];
}

// NHR: alert type
export interface Alert {
  title: string;
  text: string;
}

// NHR: lightning timing and heat values, held here so voice and the safety screen share them
export interface Storm {
  flashAt: number | null;
  lastThunder: number | null;
  siren: boolean;
}

interface Api {
  ready: boolean;
  settings: Settings;
  course: Course;
  round: Round | null;
  cards: Map<string, Cell>;
  data: Persisted;
  models: ClubModel[];
  outbox: Outbox;
  version: number;
  quiet: boolean;
  demo: { on: boolean; gps: WalkGps; field: FieldGps; source: Settings["walk"] };
  mic: Recognizer | null;
  lobby: ReturnType<typeof useLobby>;
  wordOnline(m: Message, poorGps: boolean): Promise<Message>;
  proxyReady: boolean;
  guide: boolean;
  setGuide(v: boolean): void;
  fixes: FixWindow;
  pin: PinSpot;
  alert: Alert | null;
  toast: string;
  setPin(p: PinSpot): void;
  update(patch: Partial<Settings>): Promise<void>;
  startRound(o: StartOptions): Promise<void>;
  goHole(n: number): void;
  score(playerId: string, hole: number, strokes: number | null, extra?: { putts?: number | null; penalties?: number | null; pickup?: boolean; source?: StoredEvent["source"] }): Promise<void>;
  resolve(playerId: string, hole: number, keepId: string): Promise<void>;
  endRound(): Promise<void>;
  logShot(s: Shot, teeMiss?: Visit): Promise<void>;
  forgetHole(hole: number): Promise<void>;
  logPractice(drill: string, hits: number): Promise<void>;
  answerRecall(id: string, choice: number): Promise<boolean>;
  send(m: Message): ReturnType<Outbox["send"]>;
  setQuiet(q: boolean): void;
  raise(a: Alert, speakText?: string): void;
  dismiss(): void;
  flash(text: string): void;
  outCtx(): OutCtx;
  attention(): Attention;
  noteIgnored(): void;
  exportAll(): Promise<void>;
  setDemoData(on: boolean, fresh?: boolean): Promise<void>;
  speak(text: string, done?: () => void): void;
  voiceId: VoiceId;
  stopSpeaking(): void;
  storm: Storm;
  heat: { temp: number; rh: number };
  setHeat(temp: number, rh: number): void;
  sawFlash(): string;
  heardThunder(simulated?: boolean): string;
  sirenSounded(): string;
  allClear(): void;
  demoScene(kind: "storm" | "heat" | "sunset" | "battery"): void;
  shareText(text: string): Promise<void>;
  wipe(): Promise<void>;
  // NHR: what the golfer has told the caddy; learn changes it and saves it in one step
  memory: Memory;
  learn(change: (m: Memory) => Memory): void;
  // NHR: the online services; each returns null or a reason when it is off, unreachable or refused
  chatReady: boolean;
  forecast(): Promise<Forecast | null>;
  lookUp(q: string): ReturnType<typeof lookUp>;
  chat(text: string, history: { who: "me" | "caddy"; text: string }[], about: string[]): ReturnType<typeof askOnline>;
}

const Ctx = createContext<Api | null>(null);
// NHR: use app
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside provider");
  return v;
};

// NHR: app provider component
export function AppProvider({ ports, children }: { ports: Ports; children: ReactNode }) {
  const course = useMemo(() => loadCourse(PACK), []);
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(readSettings({}));
  const [round, setRound] = useState<Round | null>(null);
  const [events, setEvents] = useState<StoredEvent[]>([]);
  const [data, setData] = useState<Persisted>(EMPTY);
  const [quiet, setQuietState] = useState(false);
  const [pin, setPin] = useState<PinSpot>("middle");
  const [alert, setAlert] = useState<Alert | null>(null);
  const [toast, setToast] = useState("");
  const [guide, setGuide] = useState(false);
  const [memory, setMemory] = useState<Memory>(emptyMemory());
  const memoryRef = useRef<Memory>(memory);
  const lastForecast = useRef<Forecast | null>(null);
  const [storm, setStormState] = useState<Storm>({ flashAt: null, lastThunder: null, siren: false });
  const stormRef = useRef<Storm>(storm);
  const setStorm = (next: Storm) => {
    stormRef.current = next;
    setStormState(next);
  };
  const [heat, setHeatState] = useState({ temp: 0, rh: 0 });
  const stormTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceId = useRef(new VoiceId(ports.store, ports.audio)).current;
  const [version, setVersion] = useState(0);
  const outbox = useRef(new Outbox(ports.speaker, ports.clock)).current;
  const fixes = useRef(new FixWindow()).current;
  const walk = useRef(new WalkGps()).current;
  const field = useRef(new FieldGps(ports.gps, ports.steps, ports.compass)).current;
  const quietReq = useRef(0);
  const ignoredAt = useRef<number[]>([]);
  // NHR: which record the history lives in: the golfer's own, or the sample golfer's
  const dataKey = useRef<"data" | "demo-data">("data");
  const bump = () => setVersion((v) => v + 1);

  // NHR: open the encrypted store and restore everything; a failed open is shown, never hidden
  useEffect(() => {
    (async () => {
      try {
        await ports.store.open();
        const st = readSettings(await ports.store.get("settings"));
        setSettings(st);
        dataKey.current = st.demoData ? "demo-data" : "data";
        setData({ ...EMPTY, ...((await ports.store.get<Persisted>(dataKey.current)) ?? {}) });
        memoryRef.current = readMemory(await ports.store.get("memory"));
        setMemory(memoryRef.current);
        const r = await ports.store.get<Round>("round");
        if (r && !r.ended) {
          setRound(r);
          setEvents(await ports.store.events(r.id));
          const t = await ports.store.get<RoundTally>("rules-tally");
          outbox.tally = t?.roundId === r.id ? t : newTally(r.id);
        }
        outbox.onTally = (t) => void ports.store.set("rules-tally", t).catch(() => {});
      } catch (e) {
        setAlert({ title: "Storage problem", text: `Your data could not be opened (${String(e)}). Nothing has been deleted.` });
      } finally {
        setReady(true);
      }
    })();
  }, [ports]);

  // NHR: GPS runs only during a round; demo mode walks the hole instead
  useEffect(() => {
    if (!round || round.ended) return;
    const demoOn = settings.demoGps || !!ports.simulated;
    field.source = settings.walk;
    field.walk.setSpace(settings.walkSpace);
    const src = !demoOn ? ports.gps : settings.walk === "slider" || (ports.simulated && settings.walk === "gps") ? walk : field;
    let stop = () => {};
    let live = true;
    src.permission().then((ok) => {
      if (!ok || !live) return;
      stop = src.watch((f: Fix) => {
        fixes.push(f);
        bump();
      });
    });
    return () => {
      live = false;
      stop();
    };
  }, [round?.id, round?.ended, settings.demoGps, settings.walk, ports]);

  // NHR: the walk scale can change mid-hole without restarting the walk
  useEffect(() => {
    field.walk.setSpace(settings.walkSpace);
  }, [settings.walkSpace]);

  useEffect(() => {
    if (!round) return;
    const h = course.pack.holes.find((x) => x.n === round.current);
    if (h?.line) {
      walk.setLine(h.line);
      field.setHole(h.line);
    }
    fixes.reset();
    setPin("middle");
  }, [round?.current]);

  const saveData = useCallback(async (next: Persisted) => {
    setData(next);
    await ports.store.set(dataKey.current, next);
  }, [ports]);

  // NHR: group lobby; scores from other phones are stored like any other event, so the card stays one story
  const receiveRelay = useCallback(async (batch: StoredEvent[]) => {
    for (const e of batch) await ports.store.append(e);
    setEvents((x) => {
      const have = new Set(x.map((e) => e.id));
      const fresh = batch.filter((e) => !have.has(e.id));
      return fresh.length ? [...x, ...fresh] : x;
    });
  }, [ports]);
  const lobby = useLobby({ store: ports.store, roundId: round && !round.ended ? round.id : null, meLocal: "p1", events, receive: receiveRelay });

  const cards = useMemo(() => scorecard(events), [events]);
  const models = useMemo(() => Object.entries(settings.stated).map(([c, d]) => clubModel(c, d, data.shots)), [settings.stated, data.shots]);

  const outCtx = useCallback((): OutCtx => {
    const handicapRound = !!round?.handicapRound;
    const gateBlocks = handicapRound || settings.mode === "competition";
    const auto = attention({ now: ports.clock.now(), ignoredAt: ignoredAt.current, quietRequests: quietReq.current, events, shotTimes: data.shots.map((x) => x.ts), gateBlocks }).level;
    return { mode: settings.mode, handicapRound, organiserLock: false, distanceAllowed: settings.distanceAllowed, quiet, talk: settings.talk === "auto" ? auto : settings.talk, insights: settings.alerts.insights, paceAlerts: settings.alerts.pace, speak: settings.speak, lang: settings.lang };
  }, [round, settings, quiet, events, data.shots, ports]);

  // NHR: live load from behaviour only: closed answers, quiet requests, pace and time since the last shot
  const attentionNow = useCallback(() => {
    const gateBlocks = !!round?.handicapRound || settings.mode === "competition";
    return attention({ now: ports.clock.now(), ignoredAt: ignoredAt.current, quietRequests: quietReq.current, events, shotTimes: data.shots.map((x) => x.ts), gateBlocks });
  }, [round, settings.mode, events, data.shots, ports]);

  const noteIgnored = useCallback(() => {
    ignoredAt.current = [...ignoredAt.current.filter((t) => ports.clock.now() - t < 3_600_000), ports.clock.now()];
    bump();
  }, [ports]);

  const send = useCallback((m: Message) => {
    const r = outbox.send(m, outCtx());
    if (r === "blocked" && m.asked) {
      const ph = PHRASES[settings.lang];
      outbox.say("system", settings.distanceAllowed ? ph.decline : ph.banned, "scoring");
      outbox.lastWhy = ["Rules in force: " + (round?.handicapRound ? "a handicap round, so the Rules of Golf apply." : "Competition."), "Rule 4.3a: no club or line advice, no interpreted data, no measured wind, no body data during the round."];
    }
    bump();
    return r;
  }, [outCtx, settings, round]);

  const flash = useCallback((t: string) => {
    setToast(t);
    setTimeout(() => setToast((x) => (x === t ? "" : x)), 2800);
  }, []);

  const raise = useCallback((a: Alert, speakText?: string) => {
    setAlert(a);
    if (speakText) outbox.send({ type: "safety_alert", text: speakText, facts: [] }, outCtx());
    bump();
  }, [outCtx]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    const next = readSettings({ ...settings, ...patch });
    setSettings(next);
    await ports.store.set("settings", next);
  }, [settings, ports]);

  const saveRound = async (r: Round) => {
    setRound(r);
    await ports.store.set("round", r);
  };

  // NHR: tee insight on arrival, only with 8 or more visits and a clear majority (the engine's rule)
  const arrive = useCallback((n: number, r: Round) => {
    const v = data.visits[String(n)] ?? [];
    const dir = missTendency(v);
    if (dir) {
      const k = v.filter((x) => x === dir).length;
      const ph = PHRASES[settings.lang];
      send({ type: "tee_insight", text: ph.tee(v.length, k, ph.dir[dir]), facts: [v.length, k] });
    }
    void r;
  }, [data.visits, settings.lang, send]);

  const startRound = useCallback(async (o: StartOptions) => {
    const others = o.others.filter(Boolean).length ? o.others.filter(Boolean) : settings.demoData ? [...DEMO_PLAYERS] : [];
    const players: Player[] = [{ id: "p1", name: shownName(settings), me: true }, ...others.slice(0, 3).map((name, i) => ({ id: `p${i + 2}`, name, me: false }))];
    const r: Round = { id: randomUUID(), courseId: course.pack.id, tee: o.tee, holes: o.holes, start: o.start, format: o.format, handicapRound: o.handicapRound, startedAt: ports.clock.now(), teeTime: o.teeTime, players, current: o.start, ended: false };
    setEvents([]);
    outbox.transcript = [];
    outbox.tally = newTally(r.id);
    await saveRound(r);
    if (settings.alerts.wildlife) send({ type: "pace", text: PHRASES[settings.lang].wildlife, facts: [] });
    arrive(r.current, r);
  }, [settings, course, ports, send, arrive]);

  // NHR: lobby players join the round's card as they are let in
  useEffect(() => {
    const st = lobby.state;
    if (!round || round.ended || st.phase !== "in" || !st.myId) return;
    const want = st.members.filter((m) => m.id !== st.myId).map((m) => ({ id: `lobby-${m.id}`, name: m.name, me: false }));
    const missing = want.filter((w) => !round.players.some((p) => p.id === w.id));
    if (missing.length) void saveRound({ ...round, players: [...round.players, ...missing] });
  }, [lobby.state.members, lobby.state.phase, round?.id]);

  // NHR: the organiser's competition lock switches this phone to Competition, as the Rules require
  useEffect(() => {
    if (lockedMode(lobby.state) === "competition" && settings.mode !== "competition") {
      void update({ mode: "competition" });
      flash("The organiser locked this round to Competition");
    }
  }, [lobby.state.lock, lobby.state.phase]);

  const goHole = useCallback((n: number) => {
    if (!round) return;
    const r = { ...round, current: n };
    void saveRound(r);
    arrive(n, r);
  }, [round, arrive]);

  // NHR: every score is one stored event before the screen changes (survives a kill)
  const score = useCallback(async (playerId: string, hole: number, strokes: number | null, extra: { putts?: number | null; penalties?: number | null; pickup?: boolean; source?: StoredEvent["source"] } = {}) => {
    if (!round) return;
    const e = scoreEvent({ round, playerId, hole, strokes, source: extra.source ?? "tap", putts: extra.putts ?? null, penalties: extra.penalties ?? null, pickup: extra.pickup }, cards.get(cellKey(playerId, hole)), randomUUID(), ports.clock.now());
    await ports.store.append(e);
    const added = [e];
    // NHR: demo data only: simulated partners card a score on the same hole, marked as made by the demo
    if (settings.demoData && playerId === "p1" && strokes != null && !cards.get(cellKey(playerId, hole))) {
      const par = course.cards.find((c) => c.hole === hole)?.par ?? 4;
      for (const [i, pl] of round.players.entries()) {
        if (pl.me || pl.id.startsWith("lobby-") || cards.get(cellKey(pl.id, hole))) continue;
        const d = { ...scoreEvent({ round, playerId: pl.id, hole, strokes: partnerScore(par, i, hole), source: "tap" }, undefined, randomUUID(), ports.clock.now()), editor: "demo partner" };
        await ports.store.append(d);
        added.push(d);
      }
    }
    setEvents((x) => [...x, ...added]);
    ports.haptic.tick();
    const tee = data.shots.find((s) => s.ts >= round.startedAt && s.tee && s.hole === hole);
    if (playerId === "p1" && strokes != null && tee && !cards.get(cellKey(playerId, hole))) {
      const par = course.cards.find((c) => c.hole === hole)?.par ?? 4;
      await saveData({ ...data, arms: { ...data.arms, [String(hole)]: recordTee(data.arms[String(hole)] ?? {}, tee.club, strokes, par) } });
    }
  }, [round, cards, ports, data, course, saveData, settings.demoData]);

  const resolve = useCallback(async (playerId: string, hole: number, keepId: string) => {
    if (!round) return;
    const cell = cards.get(cellKey(playerId, hole));
    if (!cell) return;
    const e = resolveEvent(round, cell, keepId, randomUUID(), ports.clock.now());
    await ports.store.append(e);
    setEvents((x) => [...x, e]);
  }, [round, cards, ports]);

  const endRound = useCallback(async () => {
    if (!round) return;
    const mine = playOrder(round.holes, round.start).map((n) => cards.get(cellKey("p1", n))?.strokes).filter((x): x is number => x != null);
    const next = { ...data, rounds: mine.length === round.holes ? [...data.rounds, { ts: ports.clock.now(), gross: mine.reduce((a, b) => a + b, 0), holes: round.holes }].slice(-20) : data.rounds };
    await saveData(next);
    await saveRound({ ...round, ended: true });
  }, [round, cards, data, ports, saveData]);

  const logShot = useCallback(async (s: Shot, teeMiss?: Visit) => {
    const visits = { ...data.visits };
    const hole = s.hole;
    if (teeMiss && hole) visits[String(hole)] = [...(visits[String(hole)] ?? []), teeMiss].slice(-12);
    await saveData({ ...data, shots: [...data.shots, s].slice(-2000), visits });
  }, [data, saveData]);

  const forgetHole = useCallback(async (hole: number) => {
    const visits = { ...data.visits };
    delete visits[String(hole)];
    const arms = { ...data.arms };
    delete arms[String(hole)];
    await saveData({ ...data, visits, arms });
  }, [data, saveData]);

  const logPractice = useCallback(async (drill: string, hits: number) => {
    await saveData({ ...data, practice: [{ ts: ports.clock.now(), drill, hits }, ...data.practice].slice(0, 200) });
  }, [data, ports, saveData]);

  const answerRecall = useCallback(async (id: string, choice: number) => {
    const c = data.recall.find((x) => x.id === id);
    if (!c) return false;
    const next = review(c, choice, ports.clock.now());
    await saveData({ ...data, recall: data.recall.map((x) => (x.id === id ? next : x)) });
    return choice === c.answer;
  }, [data, ports, saveData]);

  // NHR: seed the first recall cards once, from the golfer's own setup
  useEffect(() => {
    if (!ready || data.recall.length) return;
    const now = ports.clock.now() - 86400000;
    void saveData({ ...data, recall: [newCard("storm", "Thunder follows a flash within 30 seconds. What do you do?", ["Finish the hole", "Stop and go to the clubhouse", "Shelter under a tree"], 1, now), newCard("nr", "A hole you did not finish is recorded as:", ["Zero", "Not recorded", "Par"], 1, now)] });
  }, [ready]);

  const setQuiet = useCallback((q: boolean) => {
    if (q) quietReq.current++;
    setQuietState(q);
    outbox.say("caddy", q ? PHRASES[settings.lang].quiet : PHRASES[settings.lang].resume, "scoring");
    if (!q) outbox.held = [];
    bump();
  }, [settings.lang]);

  // NHR: lightning by flash-to-bang: under 30 seconds means stop; the club siren always wins
  const sawFlash = useCallback(() => {
    setStorm({ ...stormRef.current, flashAt: ports.clock.now() });
    const text = settings.lang === "ms" ? 'Mengira. Kata "guruh" bila anda dengar.' : 'Counting. Say "thunder" when you hear it.';
    flash(text);
    return text;
  }, [ports, flash, settings.lang]);

  const heardThunder = useCallback((simulated = false) => {
    const x = stormRef.current;
    if (x.flashAt === null) return settings.lang === "ms" ? 'Kata "saya nampak kilat" dahulu, kemudian "guruh".' : 'Say "I saw a flash" first, then "thunder" when you hear it.';
    const secs = (ports.clock.now() - x.flashAt) / 1000;
    const l = lightning(secs, null, x.siren);
    const ph = PHRASES[settings.lang];
    if (l.stop) {
      setStorm({ ...x, flashAt: null, lastThunder: ports.clock.now() });
      const text = `${Math.round(secs)} seconds from flash to thunder, about ${stormKm(secs).toFixed(1)} km away. ${ph.lightning}`;
      raise({ title: simulated ? "Storm within 10 km (simulated)" : "Storm within 10 km", text }, ph.lightning);
      return text;
    }
    setStorm({ ...x, flashAt: null });
    const text = `${Math.round(secs)} seconds, about ${stormKm(secs).toFixed(0)} km away. Time the next one.`;
    flash(text);
    return text;
  }, [ports, settings.lang, raise, flash]);

  const sirenSounded = useCallback(() => {
    setStorm({ ...stormRef.current, siren: true });
    const ph = PHRASES[settings.lang];
    raise({ title: "Club siren", text: ph.siren }, ph.siren);
    return ph.siren;
  }, [settings.lang, raise]);

  const allClear = useCallback(() => setStorm({ flashAt: null, lastThunder: null, siren: false }), []);

  const setHeat = useCallback((temp: number, rh: number) => setHeatState({ temp, rh }), []);

  // NHR: classroom scenes; each says plainly that it is simulated, and none changes the golfer's records
  const demoScene = useCallback((kind: "storm" | "heat" | "sunset" | "battery") => {
    const ph = PHRASES[settings.lang];
    if (kind === "storm") {
      if (stormTimer.current) clearTimeout(stormTimer.current);
      sawFlash();
      flash("Simulated flash. Thunder follows in 8 seconds.");
      stormTimer.current = setTimeout(() => heardThunder(true), 8000);
    } else if (kind === "heat") {
      setHeatState({ temp: 34, rh: 75 });
      const hi = heatIndexC(34, 75);
      const band = heatBand(hi).replace(/_/g, " ");
      raise({ title: "Heat (simulated 34°C, 75%)", text: `Feels like ${Math.round(hi)}°C. ${ph.heat(band)}` }, ph.heat(band));
    } else if (kind === "sunset") {
      const holesLeft = round && !round.ended ? playOrder(round.holes, round.start).length - playOrder(round.holes, round.start).indexOf(round.current) : 18;
      const light = holesOfDaylight(18 * 60 + 40, new Date(ports.clock.now()).getMonth(), 14);
      const text = light < holesLeft ? `Simulated 6:40 pm. Light for about ${light} more holes, and you have ${holesLeft} to play. Plan to finish early.` : `Simulated 6:40 pm. Light for about ${light} more holes. Enough for the ${holesLeft} you have left.`;
      raise({ title: "Daylight", text }, text);
    } else {
      void update({ saver: true });
      raise({ title: "Battery low (simulated 15%)", text: `${ph.battery} The map is drawn plainly to save power.` }, ph.battery);
    }
  }, [settings, round, ports, sawFlash, heardThunder, raise, flash, update]);

  // NHR: a spoken reply in a conversation; with speech off it is only written, and done runs at once
  const speak = useCallback((text: string, done?: () => void) => {
    if (!settings.speak || !text) {
      done?.();
      return;
    }
    ports.speaker.rate = settings.voice.rate;
    // NHR: done runs once, when speech ends or after a generous time limit if the phone never says it ended
    let once = false;
    const end = () => {
      if (once) return;
      once = true;
      done?.();
    };
    setTimeout(end, Math.max(2500, text.length * 95) / settings.voice.rate);
    ports.speaker.say(text, settings.lang, end);
  }, [settings.speak, settings.lang, settings.voice.rate, ports]);

  const stopSpeaking = useCallback(() => ports.speaker.stop(), [ports]);

  // NHR: switch between the golfer's own history and the sample golfer; the other record is never touched
  const setDemoData = useCallback(async (on: boolean, fresh = false) => {
    if (on) {
      let d = fresh ? null : await ports.store.get<Persisted>("demo-data");
      if (!d) {
        d = demoHistory(settings.stated, ports.clock.now());
        await ports.store.set("demo-data", d);
      }
      dataKey.current = "demo-data";
      setData({ ...EMPTY, ...d });
    } else {
      dataKey.current = "data";
      setData({ ...EMPTY, ...((await ports.store.get<Persisted>("data")) ?? {}) });
    }
    await update({ demoData: on });
  }, [ports, settings, update]);

  const exportAll = useCallback(async () => {
    const allEvents = await ports.store.allEvents();
    const voices = (await voiceId.load()).profiles;
    await ports.share.json("mycaddy-export.json", { version: 1, exportedAt: new Date(ports.clock.now()).toISOString(), demo: settings.demoData, settings: { ...settings, identity: { ...settings.identity } }, round, events: allEvents, clubStats: Object.fromEntries(models.map((m) => [m.club, { mean: Math.round(m.mean), sd: Math.round(m.sd), count: m.count }])), data, memory: memoryRef.current, voiceId: voices });
  }, [round, ports, settings, models, data]);

  const wipe = useCallback(async () => {
    await lobby.leave();
    await ports.store.wipe();
    voiceId.forget();
    setSettings(readSettings({}));
    setRound(null);
    setEvents([]);
    setData(EMPTY);
    dataKey.current = "data";
    outbox.transcript = [];
    outbox.log = [];
    outbox.tally = null;
    memoryRef.current = emptyMemory();
    setMemory(memoryRef.current);
    lastForecast.current = null;
    bump();
  }, [ports, lobby]);

  // NHR: club advice reworded online only when switched on and allowed; the gate and number guard still run after
  const wordOnline = useCallback(async (m: Message, poorGps: boolean): Promise<Message> => {
    const mode = round?.handicapRound ? "competition" : settings.mode;
    if (!settings.onlineWording || !PROXY_READY || !ports.net || m.type !== "club_advice" || !m.names?.[0]) return m;
    const w = await word(ports.net, { enabled: true, url: ENDPOINTS.proxy, mode, lang: settings.lang, local: m.text, facts: { kind: "club_advice", club: m.names[0], distance: m.facts[0], plusMinus: m.facts[1], poorGps } });
    if (w.source === "local") return m;
    return { ...m, text: `${m.names[0]}. ${w.text}`, why: [...(m.why ?? []), "Worded online. Only the club and these numbers were sent, never your name, position or scores."] };
  }, [settings, round, ports]);

  const learn = useCallback((change: (m: Memory) => Memory) => {
    const next = change(memoryRef.current);
    if (next === memoryRef.current) return;
    memoryRef.current = next;
    setMemory(next);
    void ports.store.set("memory", next).catch(() => flash("That could not be saved"));
  }, [ports, flash]);

  // NHR: one forecast for the course is kept for a short while, so asking again costs nothing
  const forecast = useCallback(async () => {
    if (!settings.online.answers || !ports.net) return null;
    const now = ports.clock.now();
    if (lastForecast.current && now - lastForecast.current.at < FORECAST_MS) return lastForecast.current;
    const g = course.pack.holes[0]!.green[0]!;
    const f = await fetchForecast(ports.net, g, now);
    if (f) lastForecast.current = f;
    return f;
  }, [ports, settings.online.answers, course]);

  // NHR: names that must never go online: the golfer's own and everyone in the round
  const privateNames = () => [settings.identity.real, settings.identity.alias, ...memoryRef.current.facts.filter((f) => f.kind === "name").map((f) => f.value), ...(round?.players.map((p) => p.name) ?? [])].filter(Boolean);
  const rulesMode = () => (round?.handicapRound || lockedMode(lobby.state) === "competition" ? ("competition" as const) : settings.mode);
  const search = useCallback(async (q: string) => (settings.online.answers && ports.net && rulesMode() !== "competition" ? lookUp(ports.net, q, settings.lang, privateNames()) : null), [ports, settings, round, lobby.state]);
  const chat = useCallback(async (text: string, history: { who: "me" | "caddy"; text: string }[], about: string[]) => {
    if (!settings.online.answers || !PROXY_READY || !ports.net) return { ok: false as const, why: "off" as const };
    return askOnline(ports.net, { url: ENDPOINTS.proxy.replace(/\/word$/, "/chat"), mode: rulesMode(), lang: settings.lang, text, history, about: settings.online.about ? about : [], names: privateNames() });
  }, [ports, settings, round, lobby.state]);

  const api: Api = {
    memory, learn, forecast, lookUp: search, chat, chatReady: PROXY_READY,
    wordOnline, proxyReady: PROXY_READY, guide, setGuide,
    attention: attentionNow, noteIgnored,
    ready, settings, course, round, cards, data, models, outbox, version, quiet, demo: { on: settings.demoGps || !!ports.simulated, gps: walk, field, source: settings.walk }, mic: ports.recognizer ?? null, lobby, fixes, pin, alert, toast,
    setPin, update, startRound, goHole, score, resolve, endRound, logShot, forgetHole, logPractice, answerRecall, send, setQuiet, raise,
    dismiss: () => setAlert(null), flash, outCtx, exportAll, setDemoData, speak, stopSpeaking, voiceId, storm, heat, setHeat, sawFlash, heardThunder, sirenSounded, allClear, demoScene, wipe, shareText: (t: string) => ports.share.text(t),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
