// NHR - Nahid Hasan Rayan
// recognizer.ts: on-device speech recognition; refuses to fall back to a network recogniser
import { ExpoSpeechRecognitionModule as Mic } from "expo-speech-recognition";
import { Platform } from "react-native";
import type { Recognizer } from "../core/listen";
import { oneSession, packFor } from "../core/micEvents";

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

  listen(lang, hints, on, opts) {
    closeLast?.();
    const record = !!opts?.record && recognizer.canRecord!();
    const one = oneSession(on);
    const subs = [
      Mic.addListener("audiostart", () => one.start()),
      Mic.addListener("start", () => one.start()),
      Mic.addListener("result", (e) => one.heard({ final: e.isFinal, alternatives: e.results.map((r) => r.transcript) })),
      Mic.addListener("error", (e) => one.error(e.error)),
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
      continuous: !record && !!opts?.continuous && (Platform.OS !== "android" || Number(Platform.Version) >= 33),
      requiresOnDeviceRecognition: true,
      addsPunctuation: false,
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
