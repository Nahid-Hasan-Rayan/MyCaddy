// NHR - Nahid Hasan Rayan
// recognizer.ts: on-device speech recognition; refuses to fall back to a network recogniser
import { ExpoSpeechRecognitionModule as Mic } from "expo-speech-recognition";
import { Platform } from "react-native";
import type { Recognizer } from "../core/listen";

const LOCALE = { en: "en-GB", ms: "ms-MY" } as const;
const prefix = (l: string) => l.toLowerCase().split(/[-_]/)[0];

// NHR: the offline pack counts if the exact locale or the same language is installed
async function installed(lang: "en" | "ms"): Promise<boolean> {
  try {
    const { installedLocales } = await Mic.getSupportedLocales({});
    return installedLocales.some((l) => l.toLowerCase() === LOCALE[lang].toLowerCase() || prefix(l) === lang);
  } catch {
    return false;
  }
}

// NHR: recognizer
export const recognizer: Recognizer = {
  async ready(lang) {
    if (!Mic.isRecognitionAvailable()) return { ok: false, why: "no_service" };
    const perm = await Mic.requestMicrophonePermissionsAsync();
    if (!perm.granted) return { ok: false, why: "no_permission" };
    if (!Mic.supportsOnDeviceRecognition() || !(await installed(lang))) return { ok: false, why: "no_offline_pack" };
    return { ok: true };
  },

  canRecord() {
    try {
      return Mic.supportsRecording();
    } catch {
      return false;
    }
  },

  listen(lang, hints, on, opts) {
    const record = !!opts?.record && recognizer.canRecord!();
    const subs = [
      Mic.addListener("result", (e) => on.heard({ final: e.isFinal, alternatives: e.results.map((r) => r.transcript) })),
      Mic.addListener("error", (e) => (e.error === "aborted" ? on.ended() : on.failed(e.error))),
      Mic.addListener("audioend", (e) => {
        if (record && e.uri) on.audio?.(e.uri);
      }),
      Mic.addListener("end", () => on.ended()),
    ];
    Mic.start({
      lang: LOCALE[lang],
      interimResults: true,
      maxAlternatives: 5,
      // NHR: open-ended listening needs Android 13; older phones listen one phrase at a time
      continuous: !record && !!opts?.continuous && (Platform.OS !== "android" || Number(Platform.Version) >= 33),
      requiresOnDeviceRecognition: true,
      addsPunctuation: false,
      contextualStrings: hints.slice(0, 40),
      ...(record ? { recordingOptions: { persist: true, outputSampleRate: 16000, outputEncoding: "pcmFormatInt16" as const } } : {}),
    });
    return () => {
      Mic.abort();
      for (const s of subs) s.remove();
    };
  },
};
