// NHR - Nahid Hasan Rayan
// state.tsx: app state and actions; screens call these and never touch ports directly
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { randomUUID } from "expo-crypto";
import { centroidOf, haversine, learn as learnCause, type Cause, type Skills, missTendency, recordTee, newCard, review, type Card as RecallCard, type HoleArms, type Visit } from "./engine";
import { loadCourse, playOrder, type Course } from "./core/course";
import { readSettings, shownName, type Settings } from "./core/settings";
import { scorecard, scoreEvent, resolveEvent, cellKey, simLocked, type Cell, type Round, type Player, type Format } from "./core/round";
import { newTally, Outbox, type Context as OutCtx, type Message, type RoundTally } from "./core/outbox";
import { FixWindow, type PinSpot } from "./core/distance";
import { goneQuiet, pinState, type Pin } from "./core/pinpoint";
import { outlook, sampleForecast, warnNow } from "./core/skies";
import { bagModels, type ClubModel, type Shot } from "./core/twin";
import { amend, PAST_KEPT, toPast, type PastRound } from "./core/history";
import { attach, CHECKINS_KEPT, type CheckIn } from "./core/checkin";
import { PHRASES } from "./core/phrases";
import type { Fix, Ports, StoredEvent } from "./ports";
import { WalkGps } from "./adapters/fake";
import { FieldGps } from "./adapters/fieldGps";
import type { Recognizer } from "./core/listen";
import { attention, type Attention } from "./core/attention";
import { readBoard, useLobby } from "./lobby";
import { sameRound } from "./core/lobby";
import type { Board } from "../../contracts/src";
import { DEMO_PLAYERS, demoHistory, partnerScore } from "./core/demoData";
import { heatBand, heatIndexC, holesOfDaylight, lightning, stormKm } from "./engine";
import { VoiceId } from "./voiceId";
import { isWarm } from "./core/cool";
import { signal, type Signal } from "./live";
import { word } from "./core/wording";
import { emptyMemory, readMemory, type Memory } from "./core/memory";
import { knowCalls } from "./core/mishear";
import { hearSpeaker } from "./core/oneVoice";
import { useWatch } from "./watch";
import type { SkyKind } from "./core/sky";
import { useMissed } from "./missed";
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
  // NHR: every round as it was played, finished or not, and the golfer's own check-ins
  past: PastRound[];
  checkins: CheckIn[];
  // NHR: how well each cause of a bad shot is read in the Shot Lab
  reading?: Skills;
}
const EMPTY: Persisted = { shots: [], visits: {}, arms: {}, practice: [], recall: [], rounds: [], past: [], checkins: [] };

// NHR: what the golfer had before the demo began; it is stored, so closing the app in the middle loses nothing
interface Kept {
  settings: Settings;
  round: Round | null;
  step: number;
}

// NHR: start options type
export interface StartOptions {
  tee: string;
  holes: 9 | 18;
  start: 1 | 10;
  format: Format;
  handicapRound: boolean;
  teeTime: string;
  others: string[];
  demo?: boolean;
}

// NHR: alert type
export interface Alert {
  title: string;
  text: string;
  // NHR: thunder or a siren the caddy thinks it heard, so the golfer can answer
  sky?: SkyKind;
  // NHR: a reminder the golfer asked for, which is no danger
  calm?: boolean;
}

// NHR: lightning timing and heat values, held here so voice and the safety screen share them
export interface Storm {
  flashAt: number | null;
  lastThunder: number | null;
  siren: boolean;
}

// NHR: farther than this from the course is not playing it, and this long without a position is long enough to wait (proposals)
const FAR_M = 3000;
const ASSUME_MS = 6000;

// NHR: gps state type
export type GpsState = "waiting" | "ok" | "denied" | "off";

interface Api {
  ready: boolean;
  settings: Settings;
  course: Course;
  round: Round | null;
  cards: Map<string, Cell>;
  data: Persisted;
  models: ClubModel[];
  outbox: Outbox;
  // NHR: changes with every position; only the hole screen listens, so other screens stay still
  live: Signal<number>;
  // NHR: whether the phone can give a position: waiting, working, refused by the golfer, or switched off
  gps: GpsState;
  // NHR: ask for the position again, after the golfer has allowed it or switched location on
  retryGps(): void;
  // NHR: fresh readings for a precise position, asked for with the button or by voice; pinning shows how it is going
  pinpoint(): Promise<Pin>;
  pinning: Signal<Pin | null>;
  // NHR: true while Rule 4.3a keeps the simulations shut
  simLocked: boolean;
  // NHR: the last forecast, for the cards that show it
  weather: Signal<Forecast | null>;
  // NHR: the guided demo: the step it is on, or null; and what the golfer had before it is kept until it ends
  tour: number | null;
  startTour(): Promise<void>;
  setTour(step: number): void;
  endTour(): Promise<void>;
  // NHR: redraw the hole at once after a demo control
  poke(): void;
  quiet: boolean;
  warm: boolean;
  demo: { assumed: "no" | "lost" | "away"; on: boolean; simulated: boolean; gps: WalkGps; field: FieldGps; source: Settings["walk"] };
  mic: Recognizer | null;
  lobby: ReturnType<typeof useLobby>;
  wordOnline(m: Message, poorGps: boolean): Promise<Message>;
  proxyReady: boolean;
  guide: boolean;
  setGuide(v: boolean): void;
  fixes: FixWindow;
  pin: PinSpot;
  alert: Alert | null;
  toast: Signal<string>;
  // NHR: changes with every line said, answer held or question closed; only pages that show them listen
  lines: Signal<number>;
  // NHR: changes when something is learned or forgotten
  learned: Signal<Memory>;
  setPin(p: PinSpot): void;
  update(patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)): Promise<void>;
  startRound(o: StartOptions): Promise<void>;
  goHole(n: number): void;
  score(playerId: string, hole: number, strokes: number | null, extra?: { putts?: number | null; penalties?: number | null; pickup?: boolean; source?: StoredEvent["source"] }): Promise<void>;
  resolve(playerId: string, hole: number, keepId: string): Promise<void>;
  // NHR: correct a score in a round that has ended; the old value stays in its history
  amendPast(roundId: string, playerId: string, hole: number, strokes: number | null): Promise<void>;
  // NHR: the lobby board, or null when it cannot be reached
  board(): Promise<Board | null>;
  camera: Ports["camera"];
  endRound(): Promise<void>;
  logShot(s: Shot, teeMiss?: Visit): Promise<void>;
  forgetHole(hole: number): Promise<void>;
  logPractice(drill: string, hits: number): Promise<void>;
  answerRecall(id: string, choice: number): Promise<boolean>;
  answerFlight(cause: Cause, right: boolean): Promise<void>;
  send(m: Message): ReturnType<Outbox["send"]>;
  setQuiet(q: boolean): void;
  raise(a: Alert, speakText?: string, facts?: number[]): void;
  dismiss(): void;
  flash(text: string): void;
  outCtx(): OutCtx;
  attention(): Attention;
  noteIgnored(): void;
  saveCheckIn(c: CheckIn): Promise<void>;
  dropCheckIn(id: string): Promise<void>;
  exportAll(): Promise<void>;
  setDemoData(on: boolean, fresh?: boolean): Promise<void>;
  speak(text: string, done?: () => void): void;
  voiceId: VoiceId;
  stopSpeaking(): void;
  // NHR: hold what is being said and carry on with it later; hold gives false when it cannot be held
  holdSpeaking(): boolean;
  carryOn(): void;
  like(text: string): [number, number] | null;
  haptic(): void;
  // NHR: calls and messages noted during the round
  missed: ReturnType<typeof useMissed>;
  // NHR: the phone's own alarms for reminders; absent where the phone has none
  remind: Ports["remind"];
  // NHR: true while the caddy talks, whoever asked it to
  talking: Signal<boolean>;
  // NHR: what is being spoken now
  saying(): string;
  storm: Storm;
  heat: { temp: number; rh: number };
  setHeat(temp: number, rh: number): void;
  sawFlash(): string;
  heardThunder(simulated?: boolean): string;
  sirenSounded(): string;
  allClear(): void;
  demoScene(kind: "storm" | "heat" | "sunset" | "battery" | "thunder" | "siren" | "rain"): void;
  // NHR: listening for thunder and sirens, and the water reminders
  watch: ReturnType<typeof useWatch>;
  shareText(text: string): Promise<void>;
  // NHR: deletes a recording this app made
  dropSound(uri: string): void;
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

// NHR: keeps a hidden page or a closed sheet from redrawing: while it is not on show it sees the app as it last was
export function Hold({ shown, children }: { shown: boolean; children: ReactNode }) {
  const v = useContext(Ctx);
  const kept = useRef(v);
  if (shown) kept.current = v;
  return <Ctx.Provider value={kept.current}>{children}</Ctx.Provider>;
}

// NHR: app provider component
export function AppProvider({ ports, children }: { ports: Ports; children: ReactNode }) {
  const course = useMemo(() => loadCourse(PACK), []);
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(readSettings({}));
  const [round, setRound] = useState<Round | null>(null);
  const [events, setEvents] = useState<StoredEvent[]>([]);
  const [data, setData] = useState<Persisted>(EMPTY);
  const [quiet, setQuietState] = useState(false);
  // NHR: the phone says that it is getting warm: less moves, thunder is looked for less often, and the screen rests sooner
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (!ports.warmth) return;
    const id = setInterval(() => AppState.currentState === "active" && setWarm((was) => isWarm(was, ports.warmth!())), 20_000);
    return () => clearInterval(id);
  }, [ports]);
  useEffect(() => ports.ease?.(warm), [warm, ports]);
  const [pin, setPin] = useState<PinSpot>("middle");
  const [alert, setAlert] = useState<Alert | null>(null);
  const toast = useRef(signal("")).current;
  const live = useRef(signal(0)).current;
  const [gps, setGps] = useState<GpsState>("waiting");
  const [gpsTry, setGpsTry] = useState(0);
  const gpsNow = useRef<GpsState>("waiting");
  gpsNow.current = gps;
  // NHR: when the last position came, how often the phone was asked again, and whether this try is such a quiet one
  const heardFix = useRef(Date.now());
  const tries = useRef(0);
  const again = useRef(false);
  // NHR: whether the golfer is only taken to be on the hole: no, for want of a position, or because the phone is far from the course
  const [assumed, setAssumed] = useState<"no" | "lost" | "away">("no");
  const assumedNow = useRef(assumed);
  assumedNow.current = assumed;
  const farAway = (f: Fix) => haversine(f, centroidOf(course.pack.holes[0]!.green)) > FAR_M;
  const retryGps = useCallback(() => setGpsTry((n) => n + 1), []);
  const [guide, setGuide] = useState(false);
  const learned = useRef(signal<Memory>(emptyMemory())).current;
  const memoryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastForecast = useRef<Forecast | null>(null);
  const weather = useRef(signal<Forecast | null>(null)).current;
  const pinning = useRef(signal<Pin | null>(null)).current;
  const [tour, setTourAt] = useState<number | null>(null);
  const tourNow = useRef<number | null>(null);
  const [storm, setStormState] = useState<Storm>({ flashAt: null, lastThunder: null, siren: false });
  const stormRef = useRef<Storm>(storm);
  const setStorm = (next: Storm) => {
    stormRef.current = next;
    setStormState(next);
  };
  const [heat, setHeatState] = useState({ temp: 0, rh: 0 });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stormTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceId = useRef(new VoiceId(ports.store, ports.audio)).current;
  const lines = useRef(signal(0)).current;
  const voice = useRef(hearSpeaker(ports.speaker)).current;
  const outbox = useRef(new Outbox(voice, ports.clock)).current;
  const fixes = useRef(new FixWindow()).current;
  const walk = useRef(new WalkGps()).current;
  const field = useRef(new FieldGps(ports.gps, ports.steps, ports.compass)).current;
  const quietReq = useRef(0);
  const ignoredAt = useRef<number[]>([]);
  // NHR: which record the history lives in: the golfer's own, or the sample golfer's
  const dataKey = useRef<"data" | "demo-data">("data");
  const bump = () => lines.set(lines.get() + 1);
  outbox.onChange = bump;
  const tick = () => live.set(live.get() + 1);
  const poke = useCallback(() => {
    field.poke();
    walk.poke();
    tick();
  }, []);
  fixes.onChange = tick;
  field.onTurn = tick;

  // NHR: the newest values, readable at once; two quick actions in a row must never undo each other
  const settingsNow = useRef(settings);
  const dataNow = useRef(data);
  const roundNow = useRef(round);
  const eventsNow = useRef(events);
  const putSettings = (x: Settings) => {
    knowCalls(x.voice.heardAs);
    setSettings((settingsNow.current = x));
  };
  const putData = (x: Persisted) => setData((dataNow.current = x));
  const putRound = (x: Round | null) => setRound((roundNow.current = x));
  const putEvents = (x: StoredEvent[]) => setEvents((eventsNow.current = x));

  // NHR: open the encrypted store and restore everything; a failed open is shown, never hidden
  useEffect(() => {
    (async () => {
      try {
        await ports.store.open();
        const st = readSettings(await ports.store.get("settings"));
        putSettings(st);
        dataKey.current = st.demoData ? "demo-data" : "data";
        putData({ ...EMPTY, ...((await ports.store.get<Persisted>(dataKey.current)) ?? {}) });
        learned.set(readMemory(await ports.store.get("memory")));
        const r = await ports.store.get<Round>("round");
        // NHR: a finished round is kept too, so its debrief is still there after the app was closed
        if (r) {
          putRound(r);
          putEvents(await ports.store.events(r.id));
          const t = await ports.store.get<RoundTally>("rules-tally");
          outbox.tally = t?.roundId === r.id ? t : newTally(r.id);
        }
        const kept = await ports.store.get<Kept>("demo-kept");
        if (kept) setTourAt((tourNow.current = kept.step));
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
    const demoOn = settings.demoGps || !!ports.simulated || assumed !== "no";
    field.source = settings.walk;
    field.walk.setSpace(settings.walkSpace);
    const src = !demoOn ? ports.gps : settings.walk === "slider" || (ports.simulated && settings.walk === "gps") ? walk : field;
    let stop = () => {};
    let on = true;
    // NHR: a quiet phone is asked again without taking the last position off the screen
    const same = again.current;
    again.current = false;
    if (!same) {
      setGps("waiting");
      fixes.reset();
      tries.current = 0;
    }
    heardFix.current = Date.now();
    src.permission().catch(() => false).then((ok) => {
      if (!on) return;
      if (!ok) return setGps("denied");
      let first = true;
      stop = src.watch((f: Fix) => {
        heardFix.current = Date.now();
        tries.current = 0;
        // NHR: far from the course: the golfer is put on the tee, and moves from there
        if (src === ports.gps && settingsNow.current.demoGps === false && farAway(f)) return setAssumed("away");
        fixes.push(f);
        if (!first) return;
        first = false;
        setGps("ok");
      }, () => setGps("off"));
    });
    return () => {
      on = false;
      stop();
    };
  }, [round?.id, round?.ended, settings.demoGps, settings.walk, ports, gpsTry, assumed]);

  // NHR: the app always takes the golfer to be at the course. Without a position after a few seconds, or with location refused, it starts on the tee and follows the steps; the real position takes over as soon as it is there
  useEffect(() => setAssumed("no"), [round?.id]);
  const real = !settings.demoGps && !ports.simulated && !!round && !round.ended;
  useEffect(() => {
    if (!real || assumed !== "no") return;
    if (gps === "denied" || gps === "off") return setAssumed("lost");
    if (gps !== "waiting") return;
    const id = setTimeout(() => setAssumed("lost"), ASSUME_MS);
    return () => clearTimeout(id);
  }, [real, assumed, gps]);
  useEffect(() => {
    if (!real || assumed !== "lost") return;
    let stop = () => {}, on = true;
    void (ports.gps.ready?.() ?? Promise.resolve(false)).catch(() => false).then((ok) => {
      if (ok && on) stop = ports.gps.watch((f) => setAssumed(farAway(f) ? "away" : "no"));
    });
    return () => {
      on = false;
      stop();
    };
  }, [real, assumed, ports]);
  // NHR: nobody plays this course from kilometres away, so such a round is a demo round: it never counts, and the simulator stays open
  useEffect(() => {
    const r = roundNow.current;
    if (assumed === "away" && r && !r.ended && !r.demo) void saveRound({ ...r, demo: true });
  }, [assumed]);

  // NHR: a phone that stops giving positions is noticed and asked again by itself, also after the app was in the background
  useEffect(() => {
    if (!round || round.ended) return;
    const ask = () => {
      again.current = true;
      tries.current++;
      setGpsTry((n) => n + 1);
    };
    const id = setInterval(() => {
      if (AppState.currentState !== "active" || gpsNow.current === "denied" || gpsNow.current === "off") return;
      if (goneQuiet(Date.now() - heardFix.current, tries.current)) ask();
    }, 3000);
    let was = AppState.currentState;
    const sub = AppState.addEventListener("change", (x) => {
      if (x === "active" && was === "background") ask();
      was = x;
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [round?.id, round?.ended]);

  // NHR: fresh readings, as many and as quickly as the phone can give them, starting from nothing
  const pinRun = useRef(0);
  const pinpoint = useCallback(async (): Promise<Pin> => {
    const mine = ++pinRun.current, began = Date.now();
    again.current = false;
    setGpsTry((n) => n + 1);
    await new Promise((r) => setTimeout(r, 0));
    for (;;) {
      if (settingsNow.current.demoGps || ports.simulated || assumedNow.current !== "no") (field.poke(), walk.poke());
      const at = fixes.position();
      const now = pinState(fixes.count, at?.radius68 ?? null, Math.max(0.5, at?.intervalS ?? 1), Date.now() - began);
      if (mine !== pinRun.current) return now;
      pinning.set(now);
      if (now.state !== "looking") {
        setTimeout(() => mine === pinRun.current && pinning.set(null), now.state === "done" ? 2600 : 0);
        return now;
      }
      await new Promise((r) => setTimeout(r, 350));
    }
  }, [ports]);

  // NHR: back from the phone's settings: try again by itself
  useEffect(() => {
    if (gps !== "denied" && gps !== "off") return;
    const sub = AppState.addEventListener("change", (x) => {
      // NHR: check first without asking, so a refused permission never brings its dialog back by itself
      if (x === "active") void ports.gps.ready?.().then((ok) => ok && retryGps()).catch(() => {});
    });
    return () => sub.remove();
  }, [gps]);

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
    poke();
  }, [round?.current]);

  const saveData = useCallback(async (change: (d: Persisted) => Persisted) => {
    const next = change(dataNow.current);
    putData(next);
    await ports.store.set(dataKey.current, next);
  }, [ports]);

  // NHR: group lobby; scores from other phones are stored like any other event, so the card stays one story
  const receiveRelay = useCallback(async (batch: StoredEvent[]) => {
    for (const e of batch) await ports.store.append(e);
    const have = new Set(eventsNow.current.map((e) => e.id));
    const fresh = batch.filter((e) => !have.has(e.id));
    if (fresh.length) putEvents([...eventsNow.current, ...fresh]);
  }, [ports]);
  const lobby = useLobby({ store: ports.store, round, meLocal: "p1", events, receive: receiveRelay, demo: () => tourNow.current !== null });

  const cards = useMemo(() => scorecard(events), [events]);
  const models = useMemo(() => bagModels(settings.stated, data.shots), [settings.stated, data.shots]);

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
    toast.set(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => toast.set(""), Math.max(2800, t.length * 55));
  }, []);

  const raise = useCallback((a: Alert, speakText?: string, facts: number[] = []) => {
    setAlert(a);
    if (speakText) outbox.send({ type: "safety_alert", text: speakText, facts }, outCtx());
    bump();
  }, [outCtx]);

  const update = useCallback(async (patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => {
    const now = settingsNow.current;
    const next = readSettings({ ...now, ...(typeof patch === "function" ? patch(now) : patch) });
    putSettings(next);
    // NHR: a simulated position turns the round into a demo for good, so it can never count, and nobody can switch it on to open the simulator in a real round
    const r = roundNow.current;
    if (next.demoGps && !now.demoGps && r && !r.ended && !r.demo) await saveRound({ ...r, demo: true });
    await ports.store.set("settings", next);
  }, [ports]);

  const saveRound = async (r: Round) => {
    putRound(r);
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
    const settings = settingsNow.current;
    const others = o.others.filter(Boolean).length || o.demo ? o.others.filter(Boolean) : settings.demoData ? [...DEMO_PLAYERS] : [];
    const players: Player[] = [{ id: "p1", name: shownName(settings), me: true }, ...others.slice(0, 3).map((name, i) => ({ id: `p${i + 2}`, name, me: false }))];
    const r: Round = { id: o.demo ? `demo-${randomUUID()}` : randomUUID(), courseId: course.pack.id, tee: o.tee, holes: o.holes, start: o.start, format: o.format, handicapRound: o.handicapRound, startedAt: ports.clock.now(), teeTime: o.teeTime, players, current: o.start, ended: false, ...(o.demo || settings.demoGps ? { demo: true as const } : {}) };
    // NHR: a group left over from the round before is not this round's group
    if (roundNow.current?.ended && lobby.state.phase !== "idle" && sameRound(lobby.state, roundNow.current)) await lobby.leave();
    putEvents([]);
    outbox.transcript = [];
    outbox.tally = newTally(r.id);
    await saveRound(r);
    if (settings.alerts.wildlife && !o.demo) send({ type: "pace", text: PHRASES[settings.lang].wildlife, facts: [] });
    arrive(r.current, r);
  }, [settings, course, ports, send, arrive, lobby]);

  const missed = useMissed({ store: ports.store, calls: ports.calls, roundId: round && !round.ended ? round.id : null, on: settings.notices });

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
    const round = roundNow.current;
    if (!round) return;
    const r = { ...round, current: n };
    void saveRound(r);
    arrive(n, r);
  }, [round, arrive]);

  // NHR: every score is one stored event before the screen changes (survives a kill)
  const score = useCallback(async (playerId: string, hole: number, strokes: number | null, extra: { putts?: number | null; penalties?: number | null; pickup?: boolean; source?: StoredEvent["source"] } = {}) => {
    const round = roundNow.current;
    if (!round) return;
    const cards = scorecard(eventsNow.current);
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
    putEvents([...eventsNow.current, ...added]);
    ports.haptic.tick();
    const tee = dataNow.current.shots.find((s) => s.ts >= round.startedAt && s.tee && s.hole === hole);
    if (playerId === "p1" && strokes != null && tee && !cards.get(cellKey(playerId, hole))) {
      const par = course.cards.find((c) => c.hole === hole)?.par ?? 4;
      await saveData((d) => ({ ...d, arms: { ...d.arms, [String(hole)]: recordTee(d.arms[String(hole)] ?? {}, tee.club, strokes, par) } }));
    }
  }, [round, cards, ports, data, course, saveData, settings.demoData]);

  const resolve = useCallback(async (playerId: string, hole: number, keepId: string) => {
    const round = roundNow.current;
    if (!round) return;
    const cell = scorecard(eventsNow.current).get(cellKey(playerId, hole));
    if (!cell) return;
    const e = resolveEvent(round, cell, keepId, randomUUID(), ports.clock.now());
    await ports.store.append(e);
    putEvents([...eventsNow.current, e]);
  }, [round, cards, ports]);

  const endRound = useCallback(async () => {
    const round = roundNow.current;
    if (!round) return;
    const cards = scorecard(eventsNow.current);
    // NHR: a demo round leaves no trace in the golfer's own history
    if (round.demo && dataKey.current === "data") {
      if (!round.ended) await saveRound({ ...round, ended: true, endedAt: ports.clock.now() });
      return;
    }
    const mine = playOrder(round.holes, round.start).map((n) => cards.get(cellKey("p1", n))?.strokes).filter((x): x is number => x != null);
    if (mine.length === round.holes) await saveData((d) => ({ ...d, rounds: [...d.rounds, { ts: ports.clock.now(), gross: mine.reduce((a, b) => a + b, 0), holes: round.holes }].slice(-20) }));
    // NHR: a round with at least one score is kept whole, with everyone's card; ending it twice keeps one copy
    const order = playOrder(round.holes, round.start);
    if (!round.ended && [...cards.values()].some((c) => c.strokes != null)) {
      const now = ports.clock.now();
      const tee = new Map(dataNow.current.shots.filter((x) => x.tee && x.hole && x.ts >= round.startedAt).map((x) => [x.hole!, Math.abs(x.side) < 6]));
      const p = toPast(round, course.pack.name, order, cards, tee, now);
      await saveData((d) => ({ ...d, past: [...d.past.filter((x) => x.id !== p.id), p].slice(-PAST_KEPT), checkins: attach(d.checkins, p.id, now) }));
    }
    if (!round.ended) await saveRound({ ...round, ended: true, endedAt: ports.clock.now() });
  }, [round, cards, data, ports, saveData, course]);

  const amendPast = useCallback(async (roundId: string, playerId: string, hole: number, strokes: number | null) => {
    const r = dataNow.current.past.find((x) => x.id === roundId);
    if (!r) return;
    const here = roundNow.current?.id === roundId;
    const all = here ? eventsNow.current : await ports.store.events(roundId);
    const e = scoreEvent({ round: { id: roundId } as Round, playerId, hole, strokes, source: "tap" }, scorecard(all).get(cellKey(playerId, hole)), randomUUID(), ports.clock.now());
    await ports.store.append(e);
    if (here) putEvents([...eventsNow.current, e]);
    await saveData((d) => {
      const x = amend(d.past, d.rounds, roundId, playerId, hole, strokes);
      return { ...d, past: x.past, rounds: x.full };
    });
    ports.haptic.tick();
  }, [ports, saveData]);
  const board = useCallback(() => readBoard(ports.net, course.pack.id), [ports, course]);

  // NHR: a check-in is kept only while the golfer has agreed to it; editing puts the new one in its place
  const saveCheckIn = useCallback(async (c: CheckIn) => {
    if (!settingsNow.current.checkins && !dataNow.current.checkins.some((x) => x.id === c.id)) return;
    await saveData((d) => ({ ...d, checkins: (d.checkins.some((x) => x.id === c.id) ? d.checkins.map((x) => (x.id === c.id ? c : x)) : [...d.checkins, c]).slice(-CHECKINS_KEPT) }));
  }, [saveData]);
  const dropCheckIn = useCallback(async (id: string) => saveData((d) => ({ ...d, checkins: d.checkins.filter((x) => x.id !== id) })), [saveData]);

  const logShot = useCallback(async (s: Shot, teeMiss?: Visit) => {
    // NHR: without a real position there is nothing true to learn from
    if (assumedNow.current === "lost") return flash("No GPS yet, so this shot is not measured.");
    await saveData((d) => {
      const visits = { ...d.visits };
      if (teeMiss && s.hole) visits[String(s.hole)] = [...(visits[String(s.hole)] ?? []), teeMiss].slice(-12);
      return { ...d, shots: [...d.shots, s].slice(-2000), visits };
    });
  }, [saveData]);

  const forgetHole = useCallback(async (hole: number) => {
    await saveData((d) => {
      const visits = { ...d.visits };
      delete visits[String(hole)];
      const arms = { ...d.arms };
      delete arms[String(hole)];
      return { ...d, visits, arms };
    });
  }, [saveData]);

  const logPractice = useCallback(async (drill: string, hits: number) => {
    await saveData((d) => ({ ...d, practice: [{ ts: ports.clock.now(), drill, hits }, ...d.practice].slice(0, 200) }));
  }, [ports, saveData]);

  const answerRecall = useCallback(async (id: string, choice: number) => {
    const c = dataNow.current.recall.find((x) => x.id === id);
    if (!c) return false;
    const next = review(c, choice, ports.clock.now());
    await saveData((d) => ({ ...d, recall: d.recall.map((x) => (x.id === id ? next : x)) }));
    return choice === c.answer;
  }, [ports, saveData]);

  const answerFlight = useCallback(async (cause: Cause, right: boolean) => {
    await saveData((d) => ({ ...d, reading: learnCause(d.reading ?? {}, cause, right, ports.clock.now()) }));
  }, [ports, saveData]);

  // NHR: seed the first recall cards once, from the golfer's own setup
  useEffect(() => {
    if (!ready || data.recall.length) return;
    const now = ports.clock.now() - 86400000;
    void saveData((d) => ({ ...d, recall: [newCard("storm", "Thunder follows a flash within 30 seconds. What do you do?", ["Finish the hole", "Stop and go to the clubhouse", "Shelter under a tree"], 1, now), newCard("nr", "A hole you did not finish is recorded as:", ["Zero", "Not recorded", "Par"], 1, now)] }));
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
    const ph0 = PHRASES[settings.lang];
    // NHR: thunder that can be heard is close enough to stop for, with or without a flash
    if (x.flashAt === null) {
      setStorm({ ...x, lastThunder: ports.clock.now() });
      raise({ title: "Thunder heard", text: ph0.lightning }, ph0.lightning);
      return ph0.lightning;
    }
    const secs = (ports.clock.now() - x.flashAt) / 1000;
    const l = lightning(secs, null, x.siren);
    const ph = ph0;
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

  const allClear = useCallback(() => {
    setStorm({ flashAt: null, lastThunder: null, siren: false });
    clearWatch.current();
  }, []);

  const clearWatch = useRef<() => void>(() => {});
  const heardSky = useRef<ReturnType<typeof useWatch>["heard"]>(() => {});
  const setHeat = useCallback((temp: number, rh: number) => setHeatState({ temp, rh }), []);

  // NHR: classroom scenes; each says plainly that it is simulated, and none changes the golfer's records
  const demoScene = useCallback((kind: "storm" | "heat" | "sunset" | "battery" | "thunder" | "siren" | "rain") => {
    const ph = PHRASES[settings.lang];
    if (kind === "rain") {
      const f = sampleForecast(ports.clock.now());
      lastForecast.current = f;
      weather.set(f);
      const w = warnNow(outlook(f), {}, f.at, settings.lang)!;
      raise({ title: settings.lang === "ms" ? "Cuaca (simulasi)" : "Weather ahead (simulated)", text: w.text }, w.text, w.facts);
    } else if (kind === "thunder" || kind === "siren") heardSky.current({ kind, sure: 1 }, true);
    else if (kind === "storm") {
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
      raise({ title: "Battery low (simulated 15%)", text: `${ph.battery}` }, ph.battery);
    }
  }, [settings, round, ports, sawFlash, heardThunder, raise, flash, update]);

  // NHR: a spoken reply in a conversation; with speech off it is only written, and done runs at once
  const speak = useCallback((text: string, done?: () => void) => {
    // NHR: the settings of this moment, so a change of language or speed counts at once
    const now = settingsNow.current;
    if (!now.speak || !text) {
      done?.();
      return;
    }
    voice.rate = now.voice.rate;
    voice.say(text, now.lang, done);
  }, [voice]);

  // NHR: safety and other messages that speak by themselves use the same voice and speed
  useEffect(() => {
    ports.speaker.rate = settings.voice.rate;
    if (!settings.speak) return;
    // NHR: the voice file is made ready after the first screen is up, not while it is being drawn
    const id = setTimeout(() => ports.speaker.prepare?.(settings.lang), 3000);
    return () => clearTimeout(id);
  }, [settings.speak, settings.voice.rate, settings.lang, ports]);

  const stopSpeaking = useCallback(() => voice.stop(), [voice]);
  const like = useCallback((text: string) => voice.like?.(text, settingsNow.current.lang) ?? null, [voice]);

  // NHR: switch between the golfer's own history and the sample golfer; the other record is never touched
  const setDemoData = useCallback(async (on: boolean, fresh = false) => {
    if (on) {
      let d = fresh ? null : await ports.store.get<Persisted>("demo-data");
      if (!d) {
        d = demoHistory(settings.stated, ports.clock.now());
        await ports.store.set("demo-data", d);
      }
      dataKey.current = "demo-data";
      putData({ ...EMPTY, ...d });
    } else {
      dataKey.current = "data";
      putData({ ...EMPTY, ...((await ports.store.get<Persisted>("data")) ?? {}) });
    }
    await update({ demoData: on });
  }, [ports, settings, update]);

  const exportAll = useCallback(async () => {
    const allEvents = (await ports.store.allEvents()).filter((e) => !e.roundId.startsWith("demo-"));
    const voices = (await voiceId.load()).profiles;
    await ports.share.json("mycaddy-export.json", { version: 1, exportedAt: new Date(ports.clock.now()).toISOString(), demo: settings.demoData, settings: { ...settings, identity: { ...settings.identity } }, round, events: allEvents, clubStats: Object.fromEntries(models.map((m) => [m.club, { mean: Math.round(m.mean), sd: Math.round(m.sd), count: m.count }])), data, memory: learned.get(), voiceId: voices });
  }, [round, ports, settings, models, data]);

  const wipe = useCallback(async () => {
    await lobby.leave();
    await ports.store.wipe();
    voiceId.forget();
    ports.recognizer?.unteach?.();
    putSettings(readSettings({}));
    putRound(null);
    putEvents([]);
    putData(EMPTY);
    dataKey.current = "data";
    outbox.transcript = [];
    outbox.log = [];
    outbox.tally = null;
    if (memoryTimer.current) clearTimeout(memoryTimer.current);
    learned.set(emptyMemory());
    missed.forget();
    lastForecast.current = null;
    weather.set(null);
    setTourAt((tourNow.current = null));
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
    const old = learned.get();
    const next = change(old);
    if (next === old) return;
    learned.set(next);
    const save = () => {
      memoryTimer.current = null;
      void ports.store.set("memory", learned.get()).catch(() => flash("That could not be saved"));
    };
    if (memoryTimer.current) clearTimeout(memoryTimer.current);
    // NHR: what the golfer asked to keep is saved at once; the running conversation waits a moment and is saved in one go
    if (next.notes !== old.notes || next.facts !== old.facts || next.words !== old.words || next.asked !== old.asked || next.taught !== old.taught || next.phrases !== old.phrases) save();
    else memoryTimer.current = setTimeout(save, 4000);
  }, [ports, flash]);

  // NHR: one forecast for the course is kept for a short while, so asking again costs nothing
  const asking = useRef<Promise<Forecast | null> | null>(null);
  const forecast = useCallback(async () => {
    const now = ports.clock.now();
    if (tourNow.current !== null) {
      if (!lastForecast.current || now - lastForecast.current.at > FORECAST_MS) lastForecast.current = sampleForecast(now);
      weather.set(lastForecast.current);
      return lastForecast.current;
    }
    if (!(settings.online.answers || settings.online.weather) || !ports.net) return null;
    const net = ports.net;
    if (lastForecast.current && now - lastForecast.current.at < FORECAST_MS) return lastForecast.current;
    const g = course.pack.holes[0]!.green[0]!;
    // NHR: questions close together share one request, and one failed try is repeated once
    asking.current ??= (async () => (await fetchForecast(net, g, now)) ?? (await fetchForecast(net, g, now)))().finally(() => (asking.current = null));
    const f = await asking.current;
    if (f) weather.set((lastForecast.current = f));
    return f;
  }, [ports, settings.online.answers, settings.online.weather, course]);

  const watch = useWatch({
    roundId: round && !round.ended && tour === null ? round.id : null, lang: settings.lang, rain: settings.alerts.rain, sky: settings.alerts.sky, water: settings.alerts.water, quiet, course: course.pack.name, mic: ports.recognizer ?? null, now: ports.clock.now,
    storm: stormRef, setStorm, heat, forecast, known: lastForecast, talking: voice.talking, show: setAlert, flash,
    tell: (text, facts) => void outbox.send({ type: "safety_alert", text, facts }, outCtx()),
  });
  clearWatch.current = watch.clear;
  heardSky.current = watch.heard;

  // NHR: names that must never go online: the golfer's own and everyone in the round
  const privateNames = () => [settings.identity.real, settings.identity.alias, ...learned.get().facts.filter((f) => f.kind === "name").map((f) => f.value), ...(round?.players.map((p) => p.name) ?? [])].filter(Boolean);
  const rulesMode = () => (round?.handicapRound || lockedMode(lobby.state) === "competition" ? ("competition" as const) : settings.mode);
  const search = useCallback(async (q: string) => (settings.online.answers && ports.net && rulesMode() !== "competition" ? lookUp(ports.net, q, settings.lang, privateNames()) : null), [ports, settings, round, lobby.state]);
  const chat = useCallback(async (text: string, history: { who: "me" | "caddy"; text: string }[], about: string[]) => {
    if (!settings.online.answers || !PROXY_READY || !ports.net) return { ok: false as const, why: "off" as const };
    return askOnline(ports.net, { url: ENDPOINTS.proxy.replace(/\/word$/, "/chat"), mode: rulesMode(), lang: settings.lang, text, history, about: settings.online.about ? about : [], names: privateNames() });
  }, [ports, settings, round, lobby.state]);

  // NHR: the guided demo. Everything the golfer had is put away first: settings, round and history come back when it ends, also after the app was closed
  const setTour = useCallback((step: number) => {
    setTourAt((tourNow.current = step));
    void ports.store.get<Kept>("demo-kept").then((k) => k && ports.store.set("demo-kept", { ...k, step }));
  }, [ports]);
  const startTour = useCallback(async () => {
    if (tourNow.current !== null) return setTour(0);
    const s = settingsNow.current;
    if (lobby.state.phase !== "idle") await lobby.leave();
    await ports.store.set<Kept>("demo-kept", { settings: s, round: roundNow.current, step: 0 });
    setTourAt((tourNow.current = 0));
    setAlert(null);
    setQuietState(false);
    setStorm({ flashAt: null, lastThunder: null, siren: false });
    lastForecast.current = sampleForecast(ports.clock.now());
    weather.set(lastForecast.current);
    await setDemoData(true, true);
    await update({ demoGps: true, walk: "steps", walkSpace: 12, mode: "learn", distanceAllowed: true, talk: "full", routine: false, saver: false, consent: { ...s.consent, lobby: true }, voice: { ...s.voice, handsFree: true, wakeAsked: true }, ...(shownName(s) === "You" ? { identity: { ...s.identity, alias: "Alex", useAlias: true } } : {}) });
    field.auto = field.trees = walk.trees = false;
    await startRound({ tee: s.tee, holes: 18, start: 10, format: "stroke", handicapRound: false, teeTime: "07:30", others: ["Aina"], demo: true });
    const r = roundNow.current!;
    // NHR: the back nine is already played, so the card, the leaders and the expected score have something to show on the first tee
    const made: StoredEvent[] = [];
    for (const [i, h] of playOrder(18, 10).slice(0, 9).entries()) {
      const par = course.cards.find((c) => c.hole === h)?.par ?? 4;
      for (const [k, pl] of r.players.entries()) made.push({ ...scoreEvent({ round: r, playerId: pl.id, hole: h, strokes: partnerScore(par, k + 7, h), source: "tap", putts: pl.me ? 1 + (h % 2) : null }, undefined, randomUUID(), r.startedAt + i * 1000 + k), editor: "demo" });
    }
    for (const e of made) await ports.store.append(e);
    putEvents(made);
    await saveRound({ ...r, current: 1 });
  }, [ports, setTour, setDemoData, update, startRound, lobby, course]);
  const endTour = useCallback(async () => {
    const k = await ports.store.get<Kept>("demo-kept");
    if (stormTimer.current) clearTimeout(stormTimer.current);
    voice.stop();
    if (lobby.state.phase !== "idle") await lobby.leave();
    setTourAt((tourNow.current = null));
    setAlert(null);
    setStorm({ flashAt: null, lastThunder: null, siren: false });
    setHeatState({ temp: 0, rh: 0 });
    lastForecast.current = null;
    weather.set(null);
    field.auto = field.trees = walk.trees = false;
    putRound(k?.round ?? null);
    putEvents(k?.round ? await ports.store.events(k.round.id) : []);
    await ports.store.set("round", k?.round ?? null);
    outbox.transcript = [];
    outbox.held = [];
    if (k) {
      const now = settingsNow.current;
      await setDemoData(k.settings.demoData);
      // NHR: a look, a language or a voice chosen during the demo stays
      const back = readSettings({ ...k.settings, theme: now.theme, lang: now.lang, voice: { ...now.voice, handsFree: k.settings.voice.handsFree, wakeAsked: k.settings.voice.wakeAsked }, textScale: now.textScale });
      putSettings(back);
      await ports.store.set("settings", back);
    }
    await ports.store.set("demo-kept", null);
    bump();
  }, [ports, lobby, voice, setDemoData]);

  const api: Api = {
    pinpoint, pinning, weather, tour, startTour, setTour, endTour, simLocked: simLocked(round, rulesMode()),
    missed, remind: ports.remind, get memory() { return learned.get(); }, learned, lines, learn, forecast, lookUp: search, chat, chatReady: PROXY_READY,
    wordOnline, proxyReady: PROXY_READY, guide, setGuide,
    attention: attentionNow, noteIgnored,
    ready, settings, course, round, cards, data, models, outbox, live, gps, retryGps, poke, quiet, warm, demo: { assumed, on: settings.demoGps || !!ports.simulated || assumed !== "no", simulated: !!ports.simulated, gps: walk, field, source: settings.walk }, mic: ports.recognizer ?? null, lobby, fixes, pin, alert, toast,
    setPin, update, startRound, goHole, score, resolve, amendPast, board, camera: ports.camera, endRound, logShot, forgetHole, logPractice, answerRecall, answerFlight, send, setQuiet, raise,
    dismiss: () => setAlert(null), flash, outCtx, exportAll, saveCheckIn, dropCheckIn, setDemoData, speak, stopSpeaking, holdSpeaking: voice.hold, carryOn: voice.carryOn, like, haptic: () => ports.haptic.tick(), talking: voice.talking, saying: voice.line, voiceId, storm, heat, setHeat, sawFlash, heardThunder, sirenSounded, allClear, demoScene, watch, wipe, shareText: (t: string) => ports.share.text(t), dropSound: (u: string) => ports.audio?.remove(u),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
