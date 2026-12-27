// NHR - Nahid Hasan Rayan
// compose.web.ts: browser preview wiring; simulated GPS, memory store, words on the screen
import type { Ports, Speaker } from "./ports";
import { camera } from "./adapters/camera";
import { MemoryStore, WalkGps } from "./adapters/fake";

// NHR: the caddy has one recorded voice, and it is only in the phone app; here the words are shown for as long as they would take to say
let ending: ReturnType<typeof setTimeout> | undefined;
let finish: (() => void) | undefined;
const end = () => {
  clearTimeout(ending);
  const f = finish;
  finish = undefined;
  f?.();
};
const webSpeaker: Speaker = {
  say(text, _lang, done) {
    end();
    finish = done;
    ending = setTimeout(end, Math.max(1200, text.length * 55));
  },
  stop: end,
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
