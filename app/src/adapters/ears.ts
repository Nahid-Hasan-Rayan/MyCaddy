// NHR - Nahid Hasan Rayan
// ears.ts: the app's own speech engine on Android; absent on iPhone, where Apple's own on-device speech is used
import { requireOptionalNativeModule } from "expo";
import type { EarEvent, Ears } from "../core/ownEars";

interface Native {
  load(): Promise<number>;
  restart(): Promise<number>;
  isReady(): boolean;
  start(id: number, once: boolean, record: boolean, how: string): void;
  stop(): void;
  addListener(name: "ear", f: (e: EarEvent) => void): { remove(): void };
}
const native = requireOptionalNativeModule<Native>("NhrEars");

// NHR: ears
export const ears: (Ears & { load(): Promise<number>; restart(): Promise<number>; isReady(): boolean }) | null = native
  ? { load: () => native.load(), restart: () => native.restart(), isReady: () => native.isReady(), start: (id, once, record, how) => native.start(id, once, record, how), stop: () => native.stop(), on: (f) => native.addListener("ear", f) }
  : null;
