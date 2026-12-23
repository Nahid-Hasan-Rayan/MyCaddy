// NHR - Nahid Hasan Rayan
// recognizer.ts: on-device speech recognition; refuses to fall back to a network recogniser
import { ExpoSpeechRecognitionModule as Mic } from "expo-speech-recognition";
import { Platform } from "react-native";
import type { Recognizer } from "../core/listen";
import { oneSession, packFor } from "../core/micEvents";
import { longIsDeaf, newListen } from "../core/voiceLog";

const LOCALE = { en: "en-GB", ms: "ms-MY" } as const;
// NHR: the region actually installed, so a phone with only US English still understands
const use: { en: string; ms: string } = { ...LOCALE };

// NHR: whether the offline pack is there; a phone that gives no list is tried anyway, since the recogniser is on-device only
async function installed(lang: "en" | "ms"): Promise<boolean> {
  try {
    const { installedLocales, locales } = await Mic.getSupportedLocales({});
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

// NHR: recognizer
export const recognizer: Recognizer = {
  async ready(lang) {
    if (!Mic.isRecognitionAvailable()) return { ok: false, why: "no_service" };
    const perm = await Mic.requestMicrophonePermissionsAsync();
    if (!perm.granted) return { ok: false, why: "no_permission" };
    if (!Mic.supportsOnDeviceRecognition() || !(await installed(lang))) return { ok: false, why: "no_offline_pack" };
    return { ok: true };
  },

  async getPack(lang) {
    try {
      await Mic.androidTriggerOfflineModelDownload({ locale: LOCALE[lang] });
      return true;
    } catch {
      return false;
    }
  },

  canRecord() {
    try {
      return Mic.supportsRecording();
    } catch {
      return false;
    }
  },

  async about() {
    const packs = await Mic.getSupportedLocales({}).then((x) => x.installedLocales.join(" ") || "none told", () => "not told");
    const services = (() => { try { return Mic.getSpeechRecognitionServices().join(" ") || "none"; } catch { return "not told"; } })();
    const allowed = await Mic.getMicrophonePermissionsAsync().then((x) => x.granted, () => false);
    return [`Android ${Platform.Version}, microphone ${allowed ? "allowed" : "not allowed"}`, `Offline packs: ${packs}`, `Using ${use.en}`, `Services: ${services}`];
  },

  listen(lang, hints, on, opts) {
    closeLast?.();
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
