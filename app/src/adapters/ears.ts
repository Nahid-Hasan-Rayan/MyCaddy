// NHR - Nahid Hasan Rayan
// ears.ts: the app's own speech engine on Android; absent on iPhone, where Apple's own on-device speech is used
import { requireOptionalNativeModule } from "expo";
import type { Heartbeat } from "../core/listen";
import type { SkyHeard } from "../core/sky";
import type { EarEvent, Ears } from "../core/ownEars";

interface Native {
  load(): Promise<number>;
  restart(full: boolean): Promise<Heartbeat>;
  mic(): string;
  teach(files: string[]): Promise<number[]>;
  taught(): boolean;
  unteach(): void;
  isReady(): boolean;
  start(id: number, once: boolean, record: boolean, how: string): void;
  stop(): void;
  sky(on: boolean): void;
  playing?(file: string): void;
  warmth?(): number;
  ease?(on: boolean): void;
  addListener(name: "sky", f: (e: SkyHeard) => void): { remove(): void };
  addListener(name: "ear", f: (e: EarEvent) => void): { remove(): void };
}
const native = requireOptionalNativeModule<Native>("NhrEars");

// NHR: ears
export const ears: (Ears & Pick<Native, "load" | "restart" | "isReady" | "mic" | "teach" | "taught" | "unteach">) | null = native
  ? { load: () => native.load(), restart: (full) => native.restart(full), isReady: () => native.isReady(), mic: () => native.mic(), teach: (files) => native.teach(files), taught: () => native.taught(), unteach: () => native.unteach(), start: (id, once, record, how) => native.start(id, once, record, how), stop: () => native.stop(), on: (f) => native.addListener("ear", f) }
  : null;

// NHR: thunder and sirens, from the same microphone; the last listener wins
let skySub: { remove(): void } | null = null;
// NHR: switch the listening for thunder and sirens on or off
export function listenSky(on: ((h: SkyHeard) => void) | null): void {
  skySub?.remove();
  skySub = on && native ? native.addListener("sky", on) : null;
  native?.sky(!!on);
}

// NHR: tells the ears which sound file the caddy is speaking from, or nothing when it is silent
export const playingNow = (file: string): void => native?.playing?.(file);
// NHR: how warm the phone says it is; 0 is cool, 2 and more is warm, and -1 means that it cannot say
export const warmth = (): number => native?.warmth?.() ?? -1;
// NHR: a warm phone looks for thunder less often
export const easeEars = (on: boolean): void => native?.ease?.(on);
