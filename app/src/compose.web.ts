// NHR - Nahid Hasan Rayan
// compose.web.ts: browser preview wiring; simulated GPS, memory store, browser speech
import type { Ports, Speaker } from "./ports";
import { camera } from "./adapters/camera";
import { MemoryStore, WalkGps } from "./adapters/fake";

const webSpeaker: Speaker = {
  say(text, lang, done) {
    try {
      const s = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
      if (!s) return done?.();
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "ms" ? "ms-MY" : "en-GB";
      u.onend = () => done?.();
      u.onerror = () => done?.();
      s.speak(u);
    } catch {
      done?.();
    }
  },
  stop() {},
};

// NHR: compose ports
export function composePorts(): Ports {
  return {
    simulated: true,
    camera,
    clock: { now: () => Date.now() },
    gps: new WalkGps(),
    store: new MemoryStore(),
    speaker: webSpeaker,
    haptic: { tick() {} },
    share: { async text(m) { try { await navigator.clipboard.writeText(m); } catch {} }, async json() {} },
  };
}
