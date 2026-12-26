// NHR - Nahid Hasan Rayan
// Conversation.tsx: talk with the caddy from any screen; one tap keeps the microphone on until it is switched off
import React, { useEffect, useRef, useState } from "react";
import { AppState, Linking, Pressable, TextInput, View } from "react-native";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useApp } from "../state";
import { Button, H2, IconButton, Row, Sheet, Small, T, Toggle, useField, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { numbersIn, type MessageType } from "../engine";
import { shortDay } from "../core/dates";
import { cellKey } from "../core/round";
import { whyText, type Heartbeat } from "../core/listen";
import { controlIn, cutIn } from "../core/control";
import { fresh, SPEAKER_TRUST, turn, voiceHelp, type DialogContext, type SpeakerGuess } from "../core/dialog";
import { turns } from "../core/oneVoice";
import { attend, calledFirst, FOLLOW_UP_MS, isEcho, isRepeat, isScrap, isSilence, ownWords, MAX_FAULTS, micFresh, micStep, named, restMs } from "../core/session";
import { bestWay } from "../core/bothWays";
import { askScore } from "../core/callText";
import { calledIn, nameHeard } from "../core/mishear";
import { everHeard } from "../core/voiceLog";
import { beKeen, sick } from "../core/revive";
import { notMine, TAIL_MS, type Said } from "../core/echo";
import { deafNow, Keeper } from "../core/keeper";
import { FIRST_MS, GO_ON_MS, LAST_MS, waitForName } from "../core/wake";
import { sayMissed } from "../core/missed";
import { aboutMe, searchLog, addFact, addNote, addTurn, countHabit, factText, forget, learnPair, recall, shareable, teach, TEACHABLE } from "../core/memory";
import { keepQuestion, learnAnswer, learnPhrase, unlearnPhrase } from "../brain/learn";
import { warm } from "../brain/think";
import { forecastText } from "../core/online";
import { shownName } from "../core/settings";
import { useSignal } from "../live";
import { Orb } from "../ui/motion";
import { smooth } from "../core/smooth";
import { RETRY, useVoiceHandlers, useVoiceHub, useVoiceStatus } from "../voiceHub";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
// NHR: with "stay on" switched off, the caddy stops listening after two silent turns in a row
const MAX_MISSES = 2;
// NHR: commands that show something, so the sheet moves out of the way
const SHOWS = ["log", "go", "open", "hole", "holeN", "startRound", "scroll", "close", "endRound"];
const AWAKE = "mycaddy-voice";
// NHR: an answer that takes longer than this is given up, so the microphone can never stay shut
const GIVE_UP_MS = 20_000;
// NHR: a microphone that has heard nothing for this long is started afresh, in case the phone quietly stopped listening
const DEAF_MS = 90_000;
const within = <V,>(work: Promise<V>): Promise<V> => {
  let id: ReturnType<typeof setTimeout>;
  return Promise.race([work, new Promise<V>((_, no) => (id = setTimeout(() => no(new Error("too long")), GIVE_UP_MS)))]).finally(() => clearTimeout(id));
};

// NHR: the conversation: the microphone session, the sheet, and hands-free listening for the caddy's name
export function Conversation({ openLog }: { openLog: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { p } = useLook();
  const field = useField();
  const s = app.settings;
  const lang = s.lang;
  const ms = lang === "ms";
  const [heard, setHeard] = useState("");
  const [why, setWhy] = useState("");
  const [typed, setTyped] = useState("");
  const [speaker, setSpeaker] = useState<SpeakerGuess | null>(null);
  const [help, setHelp] = useState(false);
  const dialog = useRef(fresh());
  const stopMic = useRef<(() => void) | null>(null);
  const live = useRef(false);
  const session = useRef(0);
  const misses = useRef(0);
  const lastSpeaker = useRef<SpeakerGuess | null>(null);
  const speaking = useRef(false);
  // NHR: one microphone and one answer at a time: a newer listen or question makes the older one harmless
  const ears = useRef(turns()).current;
  const asks = useRef(turns()).current;
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHeard = useRef<{ text: string; ts: number } | null>(null);
  const readyAt = useRef(0);
  const usedSeed = useRef(0);
  const lastTalk = useRef(0);
  const saidLately = useRef<{ text: string; ts: number }[]>([]);
  const unknown = useRef<{ text: string; ts: number } | null>(null);
  const hinted = useRef(false);
  const { phase } = useVoiceStatus();
  useSignal(app.lines);
  const setPhase = (x: typeof phase, line = hub.status.get().line) => hub.setStatus({ phase: x, line });
  const health = useRef(micFresh());
  // NHR: while the caddy speaks a second pair of ears listens for "stop" and for the name; taken is true from the name until the sentence after it has ended
  const guard = useRef<(() => void) | null>(null);
  const taken = useRef(false);
  const endGuard = useRef<(() => void) | null>(null);
  const [cannotWhy, setCannotWhy] = useState("");

  const players = app.round && !app.round.ended ? app.round.players : [{ id: "p1", name: shownName(s), me: true }];
  const group = players.length > 1;
  const holeNo = app.round && !app.round.ended ? app.round.current : 1;
  const competition = !!app.round?.handicapRound || s.mode === "competition";
  const ctx = (): DialogContext => ({
    players,
    clubs: app.models.map((m) => m.club),
    par: app.course.cards.find((c) => c.hole === holeNo)?.par ?? 4,
    hole: holeNo,
    lang,
    caddyName: s.caddyName,
    inRound: !!app.round && !app.round.ended,
    speaker: lastSpeaker.current,
    memory: s.memory ? app.memory : null,
    tees: app.course.tees,
    online: s.online.answers && !competition,
    now: Date.now(),
    pars: Object.fromEntries(app.course.cards.map((x) => [x.hole, x.par])),
    requests: app.lobby.state.role === "organiser" ? app.lobby.state.requests : [],
    shares: s.consent.lobby,
    // NHR: a card that counts is read back before anything is stored
    saveAtOnce: !competition,
    sky: app.watch.open(),
    onCard: (playerId, h) => app.cards.get(cellKey(playerId, h))?.strokes ?? null,
  });
  // NHR: "okay" and "take your time" are not what a golfer wants repeated
  const asides = useRef(new Set<string>());
  const strictAt = useRef(0);
  const wasStrict = useRef(competition);
  if (competition && !wasStrict.current) strictAt.current = Date.now();
  wasStrict.current = competition;
  // NHR: another golfer's words, known by voice ID, are never added to this golfer's memory
  const mine = () => {
    const g = lastSpeaker.current;
    return !g || g.confidence < SPEAKER_TRUST || players.some((x) => x.me && (x.id === g.playerId || x.name === g.name));
  };

  // NHR: private things are told only to the owner; with voice ID set up, the voice must be recognised, not merely unknown
  const owner = () => {
    if (!s.voice.voiceId || !app.voiceId.profiles.length || typedTurn.current) return true;
    const g = lastSpeaker.current;
    return !!g && g.confidence >= SPEAKER_TRUST && players.some((x) => x.me && (x.id === g.playerId || x.name === g.name));
  };
  const typedTurn = useRef(false);
  const ownerOnly = ms ? "Itu hanya untuk pemilik telefon ini. Cuba sekali lagi, atau taip." : "That's only for this phone's owner. Say it once more, or type it.";
  const PRIVATE = ["missed", "clearMissed", "log", "recall", "aboutMe", "forget", "group", "online", "export"];

  // NHR: words that help the recogniser: the caddy's name, players, clubs, numbers and the common requests
  const hints = () => [s.caddyName, `Hey ${s.caddyName}`, "stop", "say that again", ...players.map((x) => x.name), "how far", "what club", "hazards", "why", "lay up", "next hole", "scorecard", "weather", "remember", "scroll down", "close", "mic off", "par", "birdie", "bogey", "four", "five", "six", "three", "yes", "no", "thanks", "thunder", "flash", ...app.models.map((m) => m.club)];

  // NHR: of the recogniser's guesses, the first that means something to the caddy
  const means = (a: string) => {
    const t = turn(dialog.current, a, ctx());
    // NHR: a half-understood remark between players is not enough for the caddy to join in
    const open = t.state.pending && t.state.pending.kind !== "did_you_mean" && t.state.pending.kind !== "teach";
    // NHR: "what?" on its own is for the caddy only just after it spoke
    if (t.control) return !!controlIn(a, Date.now() - lastTalk.current <= FOLLOW_UP_MS);
    // NHR: sums, facts, jokes and other answers that are not golf count too, unless other golfers are here to talk to
    return !!t.command || !!t.gate || !!open || !!t.end || (!group && !!t.say && !t.open);
  };
  // NHR: a number said to "what did you score", whether it is stored at once or read back first
  const isScore = (a: string) => {
    const t = turn(dialog.current, a, ctx());
    return t.command?.do === "score" || t.state.pending?.kind === "confirm_score" || t.state.pending?.kind === "confirm_scores";
  };
  // NHR: words that only sound like a request wait behind another way of writing the sentence that is one
  const sure = (a: string) => {
    if (!a || !means(a)) return false;
    const t = turn(dialog.current, a, ctx());
    return t.state.pending?.kind !== "sounded_like" && t.command?.do !== "lookup";
  };
  const pick = (alts: string[]) => bestWay(alts, sure, (a) => !!a && means(a));

  // NHR: map a voice match to a player in this round; outside a round only the name is used
  const toGuess = (name: string | null, confidence: number): SpeakerGuess | null => {
    if (!name) return null;
    const pl = players.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return { playerId: pl?.id ?? "", name, confidence };
  };

  const stopListening = () => {
    ears.next();
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    stopMic.current?.();
    stopMic.current = null;
  };

  // NHR: the app's own ears open almost at once, so the golfer can answer straight away; the phone's service needs a rest first
  const gap = (ms: number) => (app.mic?.knowsName?.() ? 80 : ms);
  // NHR: after the caddy has spoken, the loudspeaker and the room need a moment to go quiet
  const tail = () => Math.max(TAIL_MS, gap(400));
  // NHR: everything the caddy said a moment ago, and what it is saying now
  const spoken = (): Said[] => [...saidLately.current.map((x) => ({ text: x.text, until: x.ts })), ...(app.talking.get() ? [{ text: app.saying(), until: Date.now() }] : [])];

  // NHR: one waiting start at most; a second request to listen replaces the first
  const later = (ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void now.current.listen(), ms);
  };

  // NHR: send a reply through the outbox and rules gate, and return what may be said
  const gated = (type: MessageType, text: string, facts = numbersIn(text)): string => {
    const r = app.send({ type, text, facts, asked: true });
    if (r === "guarded") return ms ? "Saya tidak dapat menyemak nombor itu, jadi saya tidak akan sebut." : "I could not check every number in that, so I will not say it.";
    if (r === "blocked") return type === "distance" || type === "club_advice" ? app.outbox.transcript[app.outbox.transcript.length - 1]?.text ?? "" : ms ? "Dalam Pertandingan saya hanya bercakap tentang skor, jarak dan Peraturan." : "In Competition I stick to your score, distances and the Rules. Ask me again after the round.";
    return text;
  };

  // NHR: the first time only, a mention that the internet could help; after that just the plain "not learned yet"
  const offline = (plain = "") => {
    const first = !hinted.current;
    hinted.current = true;
    if (plain) return plain;
    if (!first) return ms ? "Saya tiada jawapan untuk itu di sini." : "I don't have an answer for that on my own.";
    return ms ? 'Saya tak tahu itu tanpa internet. Kata "hidupkan jawapan dalam talian" jika mahu.' : 'I can\'t answer that without the internet. Say "turn on online answers" if you\'d like me to.';
  };

  // NHR: the last few exchanges, so an online answer can follow the thread
  const history = () => app.outbox.transcript.filter((l) => l.who !== "system").slice(-7, -1).map((l) => ({ who: l.who === "me" ? ("me" as const) : ("caddy" as const), text: l.text }));

  // NHR: words the phone cannot answer alone; found says whether an answer was given, so a miss can be learned from
  const openAnswer = async (text: string, fallback: string): Promise<{ text: string; found: boolean }> => {
    if (competition) return { text: fallback, found: false };
    if (!s.online.answers) return { text: offline(fallback), found: false };
    if (app.chatReady) {
      const r = await app.chat(text, history(), s.memory ? shareable(app.memory) : []);
      if (r.ok) return { text: gated("open_chat", r.text), found: true };
      if (r.why === "budget") return { text: ms ? "Perbualan dalam talian hari ini sudah habis. Cuba lagi esok." : "I've used up today's online conversation. Ask me about your game, or try again tomorrow.", found: true };
      if (r.why === "refused") return { text: ms ? 'Untuk pukulan, tanya "berapa jauh" atau "kayu apa", supaya saya guna nombor yang disemak.' : 'For a shot, ask "how far" or "what club", so I use numbers I can check.', found: true };
      return { text: ms ? "Saya tak dapat sambung ke internet sekarang." : "I can't reach the internet right now.", found: true };
    }
    if (/^(who|when|where|which|what|siapa|bila|mana|apa)\b/i.test(text)) {
      const w = await app.lookUp(text);
      if (w) return { text: gated("open_chat", `${w.text} ${ms ? "Dari" : "From"} Wikipedia.`), found: true };
    }
    return { text: fallback, found: false };
  };

  // NHR: one turn: words go through the dialog, a command goes to whichever screen owns it, and the reply is spoken
  const respond = async (heardText: string, typed = false) => {
    const text = nameHeard(heardText, s.caddyName);
    typedTurn.current = typed;
    // NHR: "repeat" also covers what was said without being asked, such as a warning or a button's answer
    // NHR: advice given before Competition began is not said again in it
    const lastLine = [...app.outbox.transcript].reverse().find((l) => l.who === "caddy" && !asides.current.has(l.text));
    dialog.current = { ...dialog.current, lastSaid: lastLine && lastLine.ts >= strictAt.current ? lastLine.text : "" };
    const run = session.current;
    const mine1 = asks.next();
    stopListening();
    busy.current = true;
    speaking.current = false;
    app.stopSpeaking();
    setPhase("thinking", text);
    setHeard("");
    hub.words.set("");
    app.outbox.say("me", text, "request");
    const t = turn(dialog.current, text, ctx());
    dialog.current = t.state;
    let reply = t.say ?? "";
    const before = app.outbox.transcript.length;
    app.outbox.mute = true;
    try {
      if (t.micOff && s.voice.handsFree) reply = ms ? "Baik. Panggil saya bila perlu." : "Okay. Call me when you need me.";
      if (t.gate) reply = gated(t.gate, reply);
      if (t.open) {
        const a = await within(openAnswer(t.open, reply));
        reply = a.text;
        // NHR: an online answer settles the question, so nobody is asked to teach it
        if (a.found) dialog.current = { ...dialog.current, pending: null };
        else if (t.asked && s.memory && mine()) app.learn((m) => keepQuestion(m, t.asked!, Date.now()));
        unknown.current = a.found ? null : { text: t.open, ts: Date.now() };
      } else if (t.command && PRIVATE.includes(t.command.do) && !owner()) {
        reply = ownerOnly;
      } else if (t.command) {
        smooth.note(`asking: ${t.command.do}`);
        let r = await within(hub.run(t.command));
        for (let k = 0; r.text === RETRY && k < 2; k++) {
          await wait(500);
          r = await within(hub.run(t.command));
        }
        if (r.text === RETRY) r = { text: ms ? "Buka skrin itu dan tanya semula." : "Open that screen and ask again.", handled: true };
        reply = r.handled ? r.text ?? "" : ms ? "Saya belum boleh buat itu di sini." : "I can't do that from here yet.";
      }
      if (t.first || t.after) reply = [t.first, reply, t.after].filter(Boolean).join(" ");
    } catch {
      reply = ms ? "Itu tidak berjaya. Cuba lagi." : "That didn't work. Please try again.";
    } finally {
      if (asks.is(mine1)) {
        app.outbox.mute = false;
        busy.current = false;
      }
    }
    // NHR: a newer question arrived while this one was being looked up, so this answer is not given
    if (!asks.is(mine1)) return;
    const last = app.outbox.transcript[app.outbox.transcript.length - 1];
    const recorded = app.outbox.transcript.length > before && last?.text === reply;
    if (t.control && ["stop", "wait", "louder"].includes(t.control)) asides.current.add(reply);
    if (!t.control) dialog.current = { ...dialog.current, lastSaid: reply || dialog.current.lastSaid };
    if (reply && !recorded) app.outbox.say("caddy", reply, "scoring");
    // NHR: the hole just left has no score yet, so the caddy asks for it in the same breath
    const due = hub.tail.current;
    hub.tail.current = null;
    if (due && !dialog.current.pending) {
      const q = askScore(due, lang, players.filter((x) => !x.id.startsWith("lobby-")).length > 1);
      app.outbox.say("caddy", q, "scoring");
      reply = `${reply} ${q}`.trim();
      dialog.current = { ...dialog.current, pending: { kind: "hole_score", hole: due }, lastSaid: q };
    }
    if (s.memory && mine() && (t.learned || t.unlearn)) app.learn((m) => (t.learned ? learnPhrase(m, t.learned.text, t.learned.id) : unlearnPhrase(m, t.unlearn!)));
    // NHR: learn from the turn: what is asked for most, words that turned out to mean a request, and what was said
    if (s.memory && mine() && !t.control && t.command?.do !== "forget" && t.command?.do !== "wipe") {
      const c = t.command;
      const u = unknown.current;
      app.learn((m) => {
        let x = c && TEACHABLE.includes(c.do) ? countHabit(m, c.do) : m;
        if (c && u && TEACHABLE.includes(c.do) && Date.now() - u.ts < 20_000) x = learnPair(x, u.text, text);
        // NHR: the question about calls is written down; other people's names are not copied into the log
        return addTurn(x, text, c?.do === "missed" || c?.do === "log" ? "" : reply, Date.now(), calledFirst(text, s.caddyName));
      });
      if (c) unknown.current = null;
    }
    if (s.voice.stayOn && t.command && SHOWS.includes(t.command.do)) hub.setOpen(false);
    const stays = !t.micOff && live.current && (s.voice.stayOn || (s.voice.conversation && !t.end));
    if (!stays) live.current = false;
    setPhase(reply ? "speaking" : "idle", reply || text);
    speaking.current = true;
    app.speak(reply, () => {
      if (!asks.is(mine1)) return;
      speaking.current = false;
      lastTalk.current = Date.now();
      if (reply) saidLately.current = [...saidLately.current, { text: reply, ts: Date.now() }].slice(-4);
      if (run !== session.current) return;
      if (stays && live.current) {
        later(tail());
        // NHR: an old answer does not stay on the bar as if it had just been said
        setTimeout(() => {
          const st = hub.status.get();
          if (st.phase === "listening" && st.line === reply) hub.setStatus({ phase: "listening", line: "" });
        }, 8000);
      } else {
        setPhase("idle", "");
        hub.setLive(false);
        if (t.end) setTimeout(() => hub.setOpen(false), 900);
      }
    });
  };

  // NHR: listen once, or through one long session on newer phones; what is not meant for the caddy is dropped at once
  const listen = async () => {
    const run = session.current;
    // NHR: never while an answer is being worked out or spoken; listening starts again by itself afterwards
    if (!live.current || taken.current || hub.hold || busy.current || speaking.current || app.talking.get() || AppState.currentState !== "active") return;
    stopListening();
    const ear = ears.next();
    setWhy("");
    const cannot = (code: string) => {
      const text = whyText(code);
      live.current = false;
      readyAt.current = 0;
      setCannotWhy(code);
      setWhy(text);
      setPhase("unavailable", text);
      hub.setLive(false);
      hub.setOpen(true);
    };
    if (!app.mic) return cannot("no_service");
    if (Date.now() - readyAt.current > 60_000) {
      const r = await app.mic.ready(lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
      if (!ears.is(ear)) return;
      if (!r.ok) return cannot(r.why);
      readyAt.current = Date.now();
    }
    await app.voiceId.load();
    if (!ears.is(ear) || run !== session.current || !live.current) return;
    const record = s.voice.voiceId && app.voiceId.profiles.length > 0 && !!app.mic.canRecord?.();
    setPhase("listening");
    setHeard("");
    let finalText: string | null = null;
    let uri: string | null = null;
    let done = false;
    let fault: string | null = null;
    // NHR: the name was known by its sound; the words that follow are the whole sentence, without the name
    let called = false;
    // NHR: when the first word arrived, which tells an echo from an answer
    let first = 0;
    const began = Date.now();
    const again = later;
    let deaf: ReturnType<typeof setTimeout> | undefined;
    // NHR: any sign of words puts the clock back
    const awake = () => {
      clearTimeout(deaf);
      deaf = setTimeout(() => {
        if (!ears.is(ear) || !live.current) return;
        stopListening();
        later(300);
      }, everHeard() ? DEAF_MS : FIRST_MS);
    };
    awake();
    const finish = async () => {
      if (done || !ears.is(ear)) return;
      done = true;
      clearTimeout(deaf);
      stopListening();
      if (run !== session.current || !live.current) {
        if (uri) app.voiceId.whoSaid(uri).catch(() => {});
        return;
      }
      const all = finalText?.trim() ?? "";
      const words = notMine(all, spoken(), first || Date.now());
      // NHR: only the caddy's own words came back, so nobody spoke, and nobody called either
      if (all && !words) {
        if (uri) app.voiceId.whoSaid(uri).catch(() => {});
        setHeard("");
        hub.words.set("");
        return again(gap(250));
      }
      const text = called ? (words ? `Hey ${s.caddyName}, ${words}` : `Hey ${s.caddyName}`) : words;
      health.current = micStep(health.current, { error: fault, heard: !!text, lasted: Date.now() - began });
      if (fault === "language-not-supported") return cannot("no_offline_pack");
      if (fault === "not-allowed") return cannot("no_permission");
      // NHR: the app's own ears never give up; the keeper goes on trying
      if (health.current.hard >= MAX_FAULTS && !app.mic?.knowsName?.()) return cannot("keeps_stopping");
      if (!text) {
        misses.current++;
        if (uri) app.voiceId.whoSaid(uri).catch(() => {});
        if (!s.voice.stayOn && misses.current >= MAX_MISSES) {
          live.current = false;
          setPhase("idle");
          hub.setLive(false);
          setWhy(ms ? "Saya berhenti mendengar. Ketik mikrofon untuk bercakap lagi." : "I stopped listening. Tap the microphone to talk again.");
          return;
        }
        again(health.current.hard ? 1200 : restMs(misses.current));
        return;
      }
      misses.current = 0;
      if (record && uri) {
        const m = await app.voiceId.whoSaid(uri).catch(() => null);
        const g = m ? toGuess(m.name, m.confidence) : null;
        lastSpeaker.current = g;
        setSpeaker(g);
      }
      // NHR: the same sentence reported twice is one question
      const twice = isRepeat(text, lastHeard.current, Date.now());
      lastHeard.current = { text, ts: Date.now() };
      const forMe = !twice && attend({ group, counting: dialog.current.pending?.kind === "hole_score" && isScore(text), teaching: dialog.current.pending?.kind === "teach", text, caddyName: s.caddyName, stayOn: s.voice.stayOn, understood: means(text), waiting: !!dialog.current.pending && dialog.current.pending.kind !== "teach", sinceLast: Date.now() - lastTalk.current });
      if (!forMe || (isEcho(text, [...saidLately.current, ...app.outbox.transcript.slice(-5).filter((l) => l.who === "caddy")], Date.now()) && !named(text, s.caddyName))) {
        setHeard("");
        // NHR: words were heard but not taken as meant for the caddy; the bar says so, and what to do about it
        const bit = text.length > 26 ? `${text.slice(0, 24).trim()}...` : text;
        if (!forMe && !twice && !isScrap(text)) hub.setStatus({ phase: "listening", line: ms ? `Dengar "${bit}". Kata "Hey ${s.caddyName}" dahulu jika untuk saya.` : `Heard "${bit}". Say "Hey ${s.caddyName}" first if it is for me.` });
        again(gap(250));
        return;
      }
      await now.current.respond(text);
    };
    stopMic.current = app.mic.listen(lang, hints(), {
      heard: (h) => {
        awake();
        first ||= Date.now();
        const words = notMine(h.alternatives[0] ?? "", spoken(), first);
        if (!h.final) hub.words.set(called ? `Hey ${s.caddyName}, ${words}` : words);
        if (sheetOpen.current) setHeard(words);
        if (!h.final) return;
        finalText = pick(h.alternatives);
        // NHR: a long session does not end by itself, so the answer starts as soon as a phrase is complete
        if (!record && s.voice.stayOn && finalText.trim()) void finish();
      },
      name: () => {
        awake();
        called = true;
        finalText = null;
        app.haptic();
        setHeard("");
        hub.setStatus({ phase: "listening", line: ms ? "Ya, saya dengar." : "Yes, I'm listening." });
      },
      alone: (ways) => {
        if (!called) return;
        finalText = ways?.length ? pick(["", ...ways]) : finalText;
        void finish();
      },
      audio: (u) => {
        uri = u;
      },
      ended: () => void finish(),
      failed: (w) => {
        fault = w;
        if (!isSilence(w)) setWhy(whyText(w));
        void finish();
      },
    }, { record, continuous: s.voice.stayOn && !health.current.single });
  };

  // NHR: the model is made ready in small steps soon after start, so the first question is not kept waiting
  useEffect(() => {
    const id = setTimeout(() => void warm(), 1500);
    // NHR: the speech engine loads on a thread of its own, once the first screen has settled
    const ear = setTimeout(() => void app.mic?.warm?.(lang), 2500);
    return () => (clearTimeout(id), clearTimeout(ear));
  }, [lang]);

  // NHR: someone asks to join: the caddy says who, and a plain yes or no answers it; without the microphone a message shows
  const told = useRef(new Set<string>());
  const waiting = app.lobby.state.role === "organiser" ? app.lobby.state.requests : [];
  useEffect(() => {
    const ids = new Set(waiting.map((r) => r.playerId));
    for (const id of [...told.current]) if (!ids.has(id)) told.current.delete(id);
    const r = waiting.find((x) => !told.current.has(x.playerId));
    if (!r) return;
    let tries = 0;
    let id: ReturnType<typeof setTimeout>;
    const announce = () => {
      if (live.current && (busy.current || speaking.current || app.talking.get()) && tries++ < 30) return void (id = setTimeout(announce, 1000));
      told.current.add(r.playerId);
      app.flash(ms ? `${r.name} mahu sertai kumpulan` : `${r.name} asks to join your group`);
      if (!live.current) return;
      const q = ms ? `${r.name} mahu sertai kumpulan anda. Benarkan?` : `${r.name} asks to join your group. Let them in?`;
      dialog.current = { ...dialog.current, pending: { kind: "let_in", playerId: r.playerId, name: r.name }, lastSaid: q };
      app.outbox.say("caddy", q, "scoring");
      stopListening();
      setPhase("speaking", q);
      app.speak(q, () => {
        lastTalk.current = Date.now();
        saidLately.current = [...saidLately.current, { text: q, ts: Date.now() }].slice(-4);
        if (live.current) later(tail());
      });
    };
    announce();
    return () => clearTimeout(id);
  }, [waiting.map((r) => r.playerId).join(",")]);

  // NHR: the golfer has walked to the next tee and the last hole has no score: asked aloud only when the microphone is in use
  useEffect(() => hub.due.subscribe(() => {
    const hole = hub.due.get();
    if (!hole) return;
    hub.due.set(null);
    if (app.quiet || !app.mic || hub.hold || busy.current || speaking.current || app.talking.get() || dialog.current.pending || !(live.current || s.voice.handsFree)) return;
    const q = askScore(hole, lang, players.filter((x) => !x.id.startsWith("lobby-")).length > 1);
    dialog.current = { ...dialog.current, pending: { kind: "hole_score", hole }, lastSaid: q };
    app.outbox.say("caddy", q, "scoring");
    if (live.current) stopListening();
    setPhase("speaking", q);
    app.speak(q, () => {
      lastTalk.current = Date.now();
      saidLately.current = [...saidLately.current, { text: q, ts: Date.now() }].slice(-4);
      if (live.current) later(tail());
      else setTimeout(() => hub.setLive(true), tail());
    });
  }), [app.quiet, hub.hold, lang, s.voice.handsFree]);

  // NHR: "I think I heard thunder" comes before anything else that is being said, and then the microphone waits for "all good"
  useEffect(() => app.watch.ask.subscribe(() => {
    const q = app.watch.ask.get();
    if (!q || !app.mic || hub.hold || busy.current || !s.speak || !(live.current || s.voice.handsFree)) return;
    q.taken = true;
    app.haptic();
    app.stopSpeaking();
    app.outbox.say("caddy", q.text, "safety_alert");
    dialog.current = { ...dialog.current, pending: null, lastSaid: q.text };
    if (live.current) stopListening();
    setPhase("speaking", q.text);
    app.speak(q.text, () => {
      lastTalk.current = Date.now();
      saidLately.current = [...saidLately.current, { text: q.text, ts: Date.now() }].slice(-4);
      if (live.current) later(tail());
      else setTimeout(() => hub.setLive(true), tail());
    });
  }), [hub.hold, s.speak, s.voice.handsFree]);

  // NHR: the caddy also talks when a button is tapped or a storm is near; the microphone rests until it has finished
  useEffect(() => app.talking.subscribe(() => {
    now.current.over();
    if (!live.current || speaking.current || busy.current) return;
    if (app.talking.get()) return stopListening();
    // NHR: a warning or a button's answer is the caddy's own voice too
    saidLately.current = [...saidLately.current, { text: app.saying(), ts: Date.now() }].slice(-4);
    later(tail());
  }), []);

  const sheetOpen = useRef(hub.open);
  sheetOpen.current = hub.open;

  // NHR: the session outlives many renders, so it always uses the newest state: the hole, the score and the settings of this moment
  // NHR: called when the caddy starts or stops talking: the golfer can cut in with "stop", or with the name and a new question
  const over = () => {
    if (!app.talking.get()) {
      // NHR: a sentence that has begun after the name keeps its microphone
      if (!taken.current) guard.current = (guard.current?.(), null);
      return;
    }
    if (guard.current || !app.mic?.knowsName?.() || hub.hold || AppState.currentState !== "active" || !(live.current || s.voice.handsFree)) return;
    let ended = false;
    let rest: ReturnType<typeof setTimeout> | undefined;
    const end = (then?: () => void) => {
      if (ended) return;
      ended = true;
      clearTimeout(limit);
      clearTimeout(rest);
      taken.current = false;
      const close = guard.current;
      guard.current = null;
      close?.();
      then?.();
    };
    let limit: ReturnType<typeof setTimeout> | undefined;
    // NHR: nobody called after all, so the caddy goes on from where it was held, and keeps an ear open
    let held = false;
    let byWords = false;
    let first = 0;
    const carryOn = () => end(() => {
      app.carryOn();
      setHeard("");
      hub.words.set("");
      setPhase("speaking", line);
      setTimeout(() => app.talking.get() && now.current.over(), 100);
    });
    // NHR: nothing usable came after the name: the usual listening goes on
    const goOn = () => (held ? carryOn() : live.current ? later(200) : hub.nudge.set(hub.nudge.get() + 1));
    const hand = (all: string) => {
      const words = notMine(all, [{ text: line, until: Date.now() }], first || Date.now());
      // NHR: the caddy's own voice sounded like its name, or nothing followed a name known only by its sound
      if (held && !words && (all || !byWords)) return carryOn();
      end(() => {
      const text = words ? `Hey ${s.caddyName}, ${words}` : `Hey ${s.caddyName}`;
      app.stopSpeaking();
      if (live.current) void now.current.respond(text);
      else hub.wake(text);
      });
    };
    const quiet = (k: "stop" | "wait") => {
      app.haptic();
      end();
      app.stopSpeaking();
      hub.setStatus({ phase: live.current ? "listening" : "idle", line: k === "wait" ? (ms ? 'Baik. Kata "teruskan" bila sedia.' : 'Paused. Say "go on" when you are ready.') : ms ? "Baik, saya berhenti." : "Okay, I stopped." });
    };
    const line = app.saying();
    const called = () => {
      if (taken.current) return;
      taken.current = true;
      app.haptic();
      // NHR: held and not ended, because it may have been the caddy's own voice
      held = app.holdSpeaking();
      if (!held) app.stopSpeaking();
      hub.setStatus({ phase: "listening", line: ms ? "Ya, saya dengar." : "Yes, I'm listening." });
    };
    endGuard.current = end;
    guard.current = app.mic.listen(lang, hints(), {
      stop: () => quiet("stop"),
      maybe: () => app.hush(1800),
      // NHR: the same, read from the written words, which are a second pair of ears
      aside: (h) => {
        const words = (h.alternatives[0] ?? "").trim();
        if (!taken.current) {
          const k = cutIn(words, line);
          if (k) return quiet(k);
        }
        const from = ownWords(line, s.caddyName).includes("name") || /\b(caddy|caddies|caddie|kedi)\b/i.test(line) ? null : calledIn(words, s.caddyName);
        if (!from && !taken.current) return;
        first ||= Date.now();
        if (from) byWords = true;
        called();
        if (lang !== "en") return hand("");
        const after = from ? from.slice(s.caddyName.length).replace(/^[^\p{L}\p{N}]+/u, "") : words;
        // NHR: "Mango, stop" is only "stop"
        const k = controlIn(after, true);
        if (k === "stop" || k === "wait") return quiet(k);
        setHeard(after);
        clearTimeout(rest);
        clearTimeout(limit);
        if (h.final && after) return hand(after);
        rest = setTimeout(() => hand(after), h.final ? GO_ON_MS : LAST_MS);
      },
      name: () => {
        clearTimeout(rest);
        called();
        if (lang !== "en") return hand("");
        limit = setTimeout(() => (held ? carryOn() : end(goOn)), 8000);
      },
      alone: (ways) => hand(ways?.length ? pick(["", ...ways]) : ""),
      heard: (h) => {
        if (!taken.current) return;
        first ||= Date.now();
        const words = (h.final ? pick(h.alternatives) : h.alternatives[0] ?? "").trim();
        setHeard(notMine(words, [{ text: line, until: Date.now() }], first));
        hub.words.set(h.final ? "" : words);
        if (h.final) hand(words);
      },
      ended: () => (held ? carryOn() : end(taken.current ? goOn : undefined)),
      failed: () => (held ? carryOn() : end(taken.current ? goOn : undefined)),
    }, { continuous: true, how: "guard", deafTo: ownWords(line, s.caddyName), own: lang === "en" ? app.like(line) : null });
  };

  const refreshed = () => {
    readyAt.current = Date.now();
    misses.current = 0;
    health.current = micFresh();
    lastHeard.current = null;
    unknown.current = null;
    beKeen();
  };
  // NHR: the microphone was open but nothing got through: the ears restart by themselves, and the bar says so
  useEffect(() => sick.subscribe(() => {
    if (hub.hold || busy.current || speaking.current || taken.current || app.talking.get() || AppState.currentState !== "active" || !app.mic?.restart) return;
    smooth.note(`restarting: ${sick.get().why}`);
    if (live.current) stopListening();
    void within(app.mic.restart(lang, true)).catch(() => {}).then(() => {
      refreshed();
      if (!live.current) return hub.nudge.set(hub.nudge.get() + 1);
      if (busy.current || speaking.current) return;
      hub.setStatus({ phase: "listening", line: ms ? "Saya tak dengar dengan jelas, jadi saya mula semula. Cuba lagi." : "I wasn't hearing you, so I restarted. Try again." });
      later(100);
    });
  }), [hub.hold, lang]);

  // NHR: once a second: is sound really coming in? The app's own idea of what it is doing is not trusted here
  const keeper = useRef<Keeper | null>(null);
  const put = (line: string) => hub.setStatus({ phase: live.current ? "listening" : "idle", line });
  const letGo = () => {
    endGuard.current?.();
    taken.current = false;
    busy.current = false;
    speaking.current = false;
    app.outbox.mute = false;
  };
  const look = () => {
    const mic = app.mic;
    const mine = !!mic?.knowsName?.() && (lang === "en" || !live.current);
    const should = mine && AppState.currentState === "active" && !hub.hold && s.onboarded && (live.current || s.voice.handsFree) && hub.status.get().phase !== "unavailable";
    keeper.current ??= new Keeper({
      free: () => now.current.free(),
      reopen: () => now.current.revive(false),
      restart: () => now.current.revive(true),
    });
    keeper.current.look(Date.now(), { should, talking: app.talking.get() || taken.current, busy: busy.current, ready: !reviving.current });
  };
  // NHR: what the golfer can do about it, by what the phone says is wrong
  const troubleLine = (h: Heartbeat) => (h === "taken"
    ? ms ? "Aplikasi lain sedang menggunakan mikrofon. Saya sambung bila ia selesai." : "Another app is using the microphone. I'll carry on as soon as it lets go."
    : ms ? "Mikrofon senyap. Semak Mic access di tetapan pantas telefon." : "The phone gives me only silence. Check Mic access in the quick settings.");
  // NHR: another microphone at once; when that did not help before, the engine is loaded afresh too, and the bar says what is wrong
  const reviving = useRef(false);
  const revive = (full: boolean) => {
    reviving.current = true;
    smooth.note(`keeper: no sound, ${full ? "restarting the ears" : "opening the microphone again"}`);
    letGo();
    if (live.current) stopListening();
    void within(app.mic!.restart!(lang, full)).catch(() => "silent" as const).then((h) => {
      reviving.current = false;
      refreshed();
      if (h !== "sound" && deafNow.get()) put(troubleLine(h));
      if (live.current) later(100);
      else hub.nudge.set(hub.nudge.get() + 1);
    });
  };
  const free = () => {
    smooth.note("keeper: an answer took too long");
    asks.next();
    letGo();
    put(ms ? "Itu terlalu lama. Cuba lagi." : "That took too long. Please ask again.");
    if (live.current) later(100);
  };
  useEffect(() => {
    const id = setInterval(() => now.current.look(), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => deafNow.subscribe(() => {
    if (!deafNow.get() && live.current) put(ms ? "Saya dengar semula." : "I can hear again.");
  }), []);

  const now = useRef({ listen, respond, over, look, revive, free });
  now.current = { listen, respond, over, look, revive, free };

  // NHR: the session starts and ends with hub.live; a new session makes every callback of the old one harmless
  useEffect(() => {
    session.current++;
    live.current = hub.live;
    if (!hub.live) {
      stopListening();
      app.stopSpeaking();
      app.outbox.mute = false;
      // NHR: with no microphone the golfer types, so an open question such as "save it?" is kept
      if (hub.status.get().phase !== "unavailable") {
        asks.next();
        busy.current = false;
        speaking.current = false;
        dialog.current = { ...fresh(), saved: dialog.current.saved };
        setPhase("idle", "");
      }
      return;
    }
    misses.current = 0;
    health.current = micFresh();
    setCannotWhy("");
    lastTalk.current = Date.now();
    void activateKeepAwakeAsync(AWAKE).catch(() => {});
    if (!hub.seed || hub.seed.n === usedSeed.current) void now.current.listen();
    return () => void deactivateKeepAwake(AWAKE).catch(() => {});
  }, [hub.live]);

  // NHR: typed words, and words heard hands-free, join the session already answered
  useEffect(() => {
    const sd = hub.seed;
    if (!sd || sd.n === usedSeed.current) return;
    usedSeed.current = sd.n;
    stopListening();
    live.current = true;
    void now.current.respond(sd.text, sd.typed);
  }, [hub.seed?.n]);

  // NHR: opening the sheet starts a session; closing it ends the session only when "stay on" is off
  useEffect(() => {
    if (hub.open) hub.setLive(true);
    else {
      if (!s.voice.stayOn) hub.setLive(false);
      if (!live.current) dialog.current = { ...fresh(), saved: dialog.current.saved };
    }
  }, [hub.open]);

  // NHR: rest while another screen uses the microphone or the app is not on screen, then carry on
  useEffect(() => {
    if (hub.hold) endGuard.current?.();
    if (hub.hold) stopListening();
    else if (live.current && !speaking.current) void now.current.listen();
  }, [hub.hold]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st !== "active") {
        endGuard.current?.();
        stopListening();
      }
      else if (live.current && !speaking.current && !stopMic.current) void now.current.listen();
    });
    return () => sub.remove();
  }, []);

  const when = (ts: number) => shortDay(ts, ms);
  const memoryOff = ms ? 'Ingatan dimatikan. Kata "hidupkan ingatan" dahulu.' : 'My memory is off. Say "turn on memory" first.';

  // NHR: commands only the conversation can answer
  useVoiceHandlers({
    whoami: () => {
      if (!s.voice.voiceId || !app.voiceId.profiles.length) return ms ? 'ID suara dimatikan. Kata "belajar suara saya" untuk menyediakannya.' : 'Voice ID is off. Say "learn my voice" to set it up.';
      const g = lastSpeaker.current;
      if (!g) return ms ? "Saya tidak pasti suara siapa itu." : "I could not tell whose voice that was.";
      return ms ? `Saya rasa anda ${g.name}, ${Math.round(g.confidence * 100)} peratus pasti.` : `I think you are ${g.name}, ${Math.round(g.confidence * 100)} percent sure.`;
    },
    help: () => {
      setHelp(true);
      hub.setOpen(true);
      const l = voiceHelp(lang, s.caddyName);
      return `${ms ? "Anda boleh kata" : "You can say"} ${l.slice(0, 4).join(", ")}. ${ms ? "Senarai penuh ada di skrin." : "The full list is on the screen."}`;
    },
    note: (c) => {
      if (!s.memory) return memoryOff;
      if (!mine()) return ms ? "Saya hanya simpan nota pemilik telefon ini." : "I only keep notes for this phone's owner.";
      app.learn((m) => addNote(m, c.text, Date.now(), app.round && !app.round.ended ? holeNo : undefined));
      return ms ? "Baik, saya ingat." : "Got it. I'll remember that.";
    },
    fact: (c) => {
      if (!s.memory || !mine()) return ms ? "Seronok dengar." : "Nice to know.";
      app.learn((m) => addFact(m, c.fact, Date.now()));
      if (c.fact.kind === "name") return ms ? `Baik, ${c.fact.value}.` : `Good to meet you, ${c.fact.value}.`;
      return ms ? "Baik, saya ingat itu." : `I'll remember that ${factText({ ...c.fact, ts: 0 }, "en")}.`;
    },
    recall: (c) => {
      if (!s.memory) return memoryOff;
      const found = recall(app.memory, c.q, 3);
      if (!found.length) {
        // NHR: not kept as a note, but perhaps said before
        const said = c.q ? searchLog(app.memory, { words: c.q })[0] : undefined;
        if (said) return gated("golf_note", ms ? `Pada ${when(said.ts)} anda kata: "${said.me}".` : `On ${when(said.ts)} you said: "${said.me}".`);
        return ms ? "Saya tiada nota tentang itu." : "I don't have a note about that.";
      }
      const say = found.map((n) => `${ms ? "Pada" : "On"} ${when(n.ts)}${n.hole ? (ms ? `, lubang ${n.hole}` : `, hole ${n.hole}`) : ""}: ${n.text}.`).join(" ");
      return gated(found.some((n) => n.topic === "golf") ? "golf_note" : "small_talk", say);
    },
    teachAnswer: (c) => {
      if (!s.memory) return memoryOff;
      if (!mine()) return ms ? "Saya hanya belajar daripada pemilik telefon ini." : "I only learn from this phone's owner.";
      app.learn((m) => learnAnswer(m, c.q, c.a, Date.now()));
      return ms ? "Terima kasih. Sekarang saya tahu." : "Thank you. Now I know.";
    },
    toLearn: () => {
      if (!s.memory) return memoryOff;
      const l = app.memory.asked;
      if (!l.length) return ms ? "Tiada soalan yang tertinggal. Tanya saya sesuatu yang susah." : "Nothing on the list. Ask me something hard.";
      return `${ms ? `Ada ${l.length} soalan yang belum saya tahu. Yang terakhir` : `There ${l.length === 1 ? "is 1 question" : `are ${l.length} questions`} I don't know yet. The last one`}: "${l[l.length - 1]!.q}". ${ms ? 'Kata "saya tahu jawapannya" untuk ajar saya.' : 'Say "I found the answer" to teach me.'}`;
    },
    missed: (c) => {
      const items = app.missed.refresh();
      if (!app.missed.available) return ms ? "Salinan aplikasi ini tidak boleh melihat panggilan atau mesej." : "This copy of the app can't see calls or messages.";
      if (!s.notices) return ms ? 'Nota panggilan dimatikan. Kata "hidupkan nota panggilan".' : 'I\'m not noting calls yet. Say "turn on call notes".';
      if (!app.missed.granted()) return ms ? "Telefon belum benarkan saya. Buka Saya, kemudian Amaran." : "Your phone hasn't allowed that yet. Open the Me tab, then Alerts.";
      return sayMissed(items, c.kind, ms);
    },
    clearMissed: () => (app.missed.clear(), ms ? "Sudah dipadam." : "Cleared."),
    log: (c) => {
      if (!s.memory) return memoryOff;
      if (c.how === "open") return (openLog(), ms ? "Ini semua yang kita cakap." : "Here is everything we said.");
      const l = searchLog(app.memory, { day: Date.now() }).slice(0, 3).reverse();
      if (!l.length) return ms ? "Belum ada apa-apa hari ini." : "Nothing written down today yet.";
      return gated("golf_note", `${ms ? "Hari ini anda kata" : "Today you said"}: ${l.map((x) => `"${x.me}"`).join(", ")}.`);
    },
    aboutMe: () => (s.memory ? aboutMe(app.memory, lang) : memoryOff),
    forget: (c) => {
      const r = forget(app.memory, c.what, c.q);
      app.learn(() => r.memory);
      if (c.what === "all") app.outbox.transcript = [];
      return r.gone || c.what === "all" ? (ms ? "Sudah dilupakan." : "Forgotten.") : ms ? "Tiada apa-apa tentang itu untuk dilupakan." : "I had nothing about that to forget.";
    },
    teach: (c) => {
      if (!s.memory) return memoryOff;
      const t = turn(fresh(), c.means, { ...ctx(), memory: null });
      if (!t.command || !TEACHABLE.includes(t.command.do)) return ms ? "Saya hanya boleh belajar perkataan untuk permintaan yang saya tahu, seperti jarak atau kayu." : "I can learn words for requests I know, like the distance, a club or a screen.";
      app.learn((m) => teach(m, c.say, c.means));
      return ms ? `Baik. "${c.say}" bermaksud "${c.means}".` : `Okay. "${c.say}" means "${c.means}".`;
    },
    weather: async (c) => {
      if (!s.online.answers) return ms ? 'Ramalan perlukan internet. Kata "hidupkan jawapan dalam talian". Kalau nampak kilat atau dengar guruh, terus masuk.' : 'The forecast needs the internet. Say "turn on online answers", and I\'ll check it. If you see or hear a storm, don\'t wait for me: go inside.';
      const f = await app.forecast();
      if (!f) return ms ? "Saya tak dapat ramalan sekarang. Perhatikan langit dan dengar siren kelab." : "I can't reach the forecast right now. Watch the sky and listen for the club siren.";
      const w = forecastText(f, c.when, lang, c.about);
      return gated("weather", w.text, w.facts);
    },
    lookup: async (c) => {
      if (competition) return gated("open_chat", ".");
      if (!s.online.answers) return offline();
      const w = await app.lookUp(c.q);
      if (w) return gated("open_chat", `${w.text} ${ms ? "Dari" : "From"} Wikipedia.`);
      return (await openAnswer(c.q, ms ? "Saya tak jumpa apa-apa tentang itu." : "I couldn't find anything on that.")).text;
    },
    // NHR: everything about listening starts afresh: the microphone, the engine, and what was half heard
    restart: async () => {
      if (!app.mic) return whyText("no_service");
      hub.setStatus({ phase: "thinking", line: ms ? "Memulakan semula" : "Restarting" });
      const h = (await app.mic.restart?.(lang)) ?? "sound";
      refreshed();
      if (h !== "sound") {
        const r = await app.mic.ready(lang).catch(() => ({ ok: true as const }));
        return r.ok ? troubleLine(h) : whyText(r.why);
      }
      return ms ? "Saya kembali, dan saya mendengar." : "I'm back, and I'm listening.";
    },
    online: (c) => {
      void app.update({ online: { ...s.online, answers: c.on } });
      return c.on ? (ms ? "Jawapan dalam talian dihidupkan. Tanya saya apa sahaja." : "Online answers are on. Ask me anything.") : ms ? "Kembali luar talian." : "Back offline. Nothing leaves this phone.";
    },
  }, 2);

  // NHR: hands-free: wait for the caddy's name while no session is running and the app is on screen
  useEffect(() => {
    if (hub.live || hub.hold || !s.voice.handsFree || !app.mic || !s.onboarded) return;
    const w = waitForName({
      mic: app.mic, lang, name: s.caddyName,
      free: () => AppState.currentState === "active" && !speaking.current && !taken.current && !app.talking.get(),
      called: () => app.haptic(),
      pick,
      hear: (w) => hub.words.set(w),
      said: () => saidLately.current,
      notMine: (words, began) => notMine(words, spoken(), began),
      show: hub.waiting.set,
      wake: (text) => {
        app.haptic();
        hub.wake(text);
      },
    });
    const sub = AppState.addEventListener("change", w.nudge);
    const hush = app.talking.subscribe(w.nudge);
    const poke = hub.nudge.subscribe(w.nudge);
    return () => {
      poke();
      sub.remove();
      hush();
      w.stop();
    };
  }, [hub.live, hub.hold, s.voice.handsFree, s.caddyName, lang, s.onboarded]);

  const send = () => {
    const t = typed.trim();
    setTyped("");
    if (t) hub.openWith(t, true);
  };

  const lines = app.outbox.transcript.slice(-6);
  const title = phase === "listening" ? (ms ? "Mendengar" : "Listening") : phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : phase === "speaking" ? (ms ? "Bercakap" : "Speaking") : phase === "unavailable" ? (ms ? "Taip sahaja" : "Type instead") : s.caddyName;

  if (!hub.open) return null;
  return (
    <Sheet page open={hub.open} onClose={() => hub.setOpen(false)}>
      <Row gap={14}>
        <Pressable accessibilityRole="button" accessibilityLabel={phase === "listening" ? title : "Listen again"} onPress={() => { app.stopSpeaking(); misses.current = 0; if (hub.live) { live.current = true; later(200); } else hub.setLive(true); }} style={{ width: 84, height: 84, alignItems: "center", justifyContent: "center" }}>
          <Orb phase={phase} size={60} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H2>{title}</H2>
          <Small>{why || (phase === "listening" ? (ms ? 'Cuba "berapa jauh" atau "saya dapat empat"' : 'Try "how far?" or "I scored four on this hole"') : ms ? "Suara diproses di telefon ini sahaja." : "Your voice is turned into text on this phone.")}</Small>
        </View>
      </Row>
      {phase === "speaking"
        ? <Button style={{ marginTop: 12, minHeight: 64 }} title={ms ? "Berhenti bercakap" : "Stop talking"} onPress={() => (app.haptic(), app.stopSpeaking())} />
        : <Button kind="alt" style={{ marginTop: 12 }} title={ms ? `${s.caddyName} tak dengar? Mula semula` : `${s.caddyName} not hearing you? Restart`} onPress={() => hub.wake("Restart")} />}
      {phase === "unavailable" && cannotWhy === "no_offline_pack" && app.mic?.getPack ? (
        <Button style={{ marginTop: 12 }} title={ms ? "Muat turun pertuturan luar talian" : "Download offline speech"} onPress={() => void app.mic!.getPack!(lang).then((ok) => app.flash(ok ? (ms ? "Ikut arahan telefon, kemudian ketik mikrofon semula." : "Follow the phone's download message, then tap the microphone again.") : ms ? "Telefon ini tidak boleh memuat turunnya dari sini." : "This phone cannot download it from here. Look for offline speech in the phone's settings."))} />
      ) : null}
      {phase === "unavailable" && cannotWhy === "no_permission" ? <Button style={{ marginTop: 12 }} title={ms ? "Buka tetapan telefon" : "Open phone settings"} onPress={() => void Linking.openSettings()} /> : null}
      {speaker ? (
        <View accessibilityLabel={`Voice match ${speaker.name}, ${Math.round(speaker.confidence * 100)} percent`} style={{ marginTop: 10, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: p.surface }}>
          <T size={15} weight="600">{`${ms ? "Suara" : "Voice"}: ${speaker.name}, ${Math.round(speaker.confidence * 100)}%`}</T>
        </View>
      ) : null}
      <View style={{ marginTop: 12, gap: 8 }}>
        {lines.map((l, i) => {
          const me = l.who === "me";
          return (
            <View key={`${l.ts}-${i}`} style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "88%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: me ? p.accent : p.surface }}>
              <T size={17} color={me ? p.onAccent : undefined}>{l.text}</T>
            </View>
          );
        })}
        {heard ? <View style={{ alignSelf: "flex-end", maxWidth: "88%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1.5, borderColor: p.accent }}><T size={17}>{heard}</T></View> : null}
      </View>
      {help ? <View style={{ marginTop: 12 }}>{voiceHelp(lang, s.caddyName).map((h, i) => <Small key={i}>{h}</Small>)}</View> : null}
      <Row style={{ marginTop: 14 }}>
        <TextInput accessibilityLabel="Type to the caddy" placeholder={ms ? "berapa jauh, kayu apa, saya lima" : "how far, what club, I got a four"} placeholderTextColor={field.placeholderTextColor} value={typed} onChangeText={setTyped} onSubmitEditing={send} style={[field.style, { flex: 1 }]} />
        <IconButton tone="filled" name="send" label="Send" disabled={!typed.trim()} onPress={send} />
      </Row>
      <Toggle label={ms ? "Mikrofon kekal hidup" : "Microphone stays on"} hint={ms ? 'Pada semua skrin, sehingga anda kata "matikan mikrofon".' : 'On every screen, until you say "mic off" or tap Off.'} value={s.voice.stayOn} onChange={(v) => void app.update({ voice: { ...s.voice, stayOn: v } })} />
      <Row style={{ marginTop: 6 }}>
        <Button flex={1} kind="alt" title={ms ? "Apa boleh saya kata?" : "What can I say?"} onPress={() => setHelp((x) => !x)} />
        <Button flex={1} kind="alt" title={ms ? "Kecilkan" : "Hide"} label="Hide the conversation" onPress={() => hub.setOpen(false)} />
        {hub.live ? <Button flex={1} kind="alt" title={ms ? "Mik mati" : "Mic off"} label="Turn the microphone off" onPress={() => { hub.setLive(false); hub.setOpen(false); }} /> : null}
      </Row>
    </Sheet>
  );
}
