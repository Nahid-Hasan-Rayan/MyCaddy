// NHR - Nahid Hasan Rayan
// recognizer.ts: speech to text on the phone only: the app's own engine for English, the phone's on-device service for the rest; never a network recogniser
import { ExpoSpeechRecognitionModule as Mic } from "expo-speech-recognition";
import { Platform } from "react-native";
import type { Heartbeat, Recognizer } from "../core/listen";
import { oneSession, packFor } from "../core/micEvents";
import { ownListen } from "../core/ownEars";
import { ears, listenSky } from "./ears";
import { longIsDeaf, newListen } from "../core/voiceLog";

const LOCALE = { en: "en-GB", ms: "ms-MY" } as const;
// NHR: the region actually installed, so a phone with only US English still understands
const use: { en: string; ms: string } = { ...LOCALE };

// NHR: the phone may never answer; after this long the caddy goes on without the answer
const ANSWER_MS = 2500;
const soon = <T, U>(p: Promise<T>, late: U): Promise<T | U> => {
  let id: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([p, new Promise<U>((r) => (id = setTimeout(() => r(late), ANSWER_MS)))]).finally(() => clearTimeout(id));
};

// NHR: whether the offline pack is there; a phone that gives no list is tried anyway, since the recogniser is on-device only
async function installed(lang: "en" | "ms"): Promise<boolean> {
  try {
    const { installedLocales, locales } = await soon(Mic.getSupportedLocales({}), { installedLocales: ["none"], locales: [] });
    if (!installedLocales.length && !locales.length) return true;
    const found = packFor(lang, LOCALE[lang], installedLocales);
    if (found) use[lang] = found.replace("_", "-");
    return !!found;
  } catch {
    return true;
  }
}

// NHR: the phone has one microphone, and every listener hears every event, so a new session always closes the last
let closeLast: (() => void) | null = null;

// NHR: the app's own engine knows English; if it cannot load on this phone, the phone's service is used instead
let loading: Promise<boolean> | null = null;
let trouble = "";
const own = (lang: "en" | "ms"): Promise<boolean> => {
  if (!ears) return Promise.resolve(false);
  // NHR: the name is the same in every language, so the engine is loaded for Malay too, without making anyone wait
  if (lang !== "en") {
    void own("en");
    return Promise.resolve(false);
  }
  return (loading ??= ears.load().then(() => true, (e: unknown) => {
    trouble = String(e).slice(0, 120);
    return false;
  }));
};

// NHR: Malay is chosen but the phone has no offline Malay: the app's own ears go on in English, and the answers come in Malay
let mixed = false;

// NHR: a restart takes about a second; after this the golfer is told the truth instead of waiting on
const RESTART_MS = 4000;

// NHR: recognizer
export const recognizer: Recognizer = {
  async ready(lang) {
    // NHR: asking Android again for what it already gave can lose the answer, and then nothing is ever heard; so it is asked only when it is missing
    const perm = (await soon(Mic.getMicrophonePermissionsAsync(), null))?.granted ? { granted: true } : await Mic.requestMicrophonePermissionsAsync();
    if (!perm.granted) return { ok: false, why: "no_permission" };
    mixed = false;
    if (await own(lang)) return { ok: true };
    const why = !Mic.isRecognitionAvailable() ? "no_service" : !Mic.supportsOnDeviceRecognition() || !(await installed(lang)) ? "no_offline_pack" : null;
    if (!why) return { ok: true };
    mixed = lang !== "en" && (await own("en"));
    return mixed ? { ok: true } : { ok: false, why };
  },

  async warm(lang) {
    await own(lang);
  },

  // NHR: the engine in use stays in use while a fresh one loads, so no other speech service steps in; never waits longer than a few seconds
  async restart(_lang, full = false) {
    closeLast?.();
    if (!ears) return (Mic.abort(), "sound");
    if (!ears.isReady()) loading = null;
    void own("en");
    let id: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<Heartbeat>((r) => (id = setTimeout(() => r("silent"), RESTART_MS)));
    return Promise.race([ears.restart(full).catch(() => "silent" as const), late]).finally(() => clearTimeout(id));
  },

  mixed: () => mixed,

  knowsName: () => !!ears && ears.isReady(),
  ...(ears ? { teach: ears.teach, taught: ears.taught, unteach: ears.unteach, sky: listenSky } : {}),

  async getPack(lang) {
    try {
      await Mic.androidTriggerOfflineModelDownload({ locale: LOCALE[lang] });
      return true;
    } catch {
      return false;
    }
  },

  canRecord() {
    if (ears) return true;
    try {
      return Mic.supportsRecording();
    } catch {
      return false;
    }
  },

  async about() {
    const packs = await Mic.getSupportedLocales({}).then((x) => x.installedLocales.join(" ") || "none told", () => "not told");
    const allowed = await Mic.getMicrophonePermissionsAsync().then((x) => x.granted, () => false);
    return [`Own engine: ${!ears ? "not in this build" : ears.isReady() ? "ready" : trouble || "not loaded"}`, `${Platform.OS} ${Platform.Version}, microphone ${allowed ? "allowed" : "not allowed"}`, ...(ears ? [`Microphone: ${ears.mic()}`, `Own voice taught: ${ears.taught() ? "yes" : "no"}`] : [`Offline packs: ${packs}`, `Using ${use.en}`])];
  },

  listen(lang, hints, on, opts) {
    closeLast?.();
    if (ears && ears.isReady() && (lang === "en" || mixed || opts?.how)) {
      const stop = ownListen(ears, on, opts);
      const end = () => {
        if (closeLast !== end) return;
        closeLast = null;
        stop();
      };
      return (closeLast = end);
    }
    const record = !!opts?.record && recognizer.canRecord!();
    const one = oneSession(on);
    const long = !record && !!opts?.continuous && (opts.sure || !longIsDeaf()) && (Platform.OS !== "android" || Number(Platform.Version) >= 33);
    const began = Date.now();
    const log = newListen(record ? "recorded" : long ? "long" : "phrase", began);
    const subs = [
      Mic.addListener("audiostart", () => one.start()),
      Mic.addListener("start", () => {
        log.openMs ??= Date.now() - began;
        one.start();
        one.ready();
      }),
      Mic.addListener("volumechange", (e) => {
        log.loudest = Math.max(log.loudest ?? -9, e.value);
        one.level(e.value);
      }),
      // NHR: nothing certain was made of a phrase; what was heard on the way is better than nothing
      Mic.addListener("nomatch", () => {
        log.blanks++;
        one.heard({ final: true, alternatives: [] });
      }),
      Mic.addListener("result", (e) => {
        const alternatives = e.results.map((r) => r.transcript);
        log.openMs ??= Date.now() - began;
        if (alternatives.some((a) => a.trim())) log.results++;
        else log.blanks++;
        one.heard({ final: e.isFinal, alternatives });
      }),
      Mic.addListener("error", (e) => {
        if (e.error !== "aborted") log.error = e.error;
        one.error(e.error);
      }),
      Mic.addListener("audioend", (e) => {
        if (record && e.uri) one.audio(e.uri);
      }),
      Mic.addListener("end", () => one.end()),
    ];
    Mic.start({
      lang: use[lang],
      interimResults: true,
      maxAlternatives: 3,
      // NHR: open-ended listening needs Android 13; older phones listen one phrase at a time
      continuous: long,
      requiresOnDeviceRecognition: true,
      addsPunctuation: false,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 200 },
      contextualStrings: hints.slice(0, 40),
      ...(record ? { recordingOptions: { persist: true, outputSampleRate: 16000, outputEncoding: "pcmFormatInt16" as const } } : {}),
    });
    const close = () => {
      if (closeLast !== close) return;
      closeLast = null;
      one.drop();
      Mic.abort();
      for (const s of subs) s.remove();
    };
    closeLast = close;
    return close;
  },
};
