// NHR - Nahid Hasan Rayan
// ears.ts: the app's own speech engine on Android; absent on iPhone, where Apple's own on-device speech is used
import { requireOptionalNativeModule } from "expo";
import type { Heartbeat } from "../core/listen";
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
  addListener(name: "ear", f: (e: EarEvent) => void): { remove(): void };
}
const native = requireOptionalNativeModule<Native>("NhrEars");

// NHR: ears
export const ears: (Ears & Pick<Native, "load" | "restart" | "isReady" | "mic" | "teach" | "taught" | "unteach">) | null = native
  ? { load: () => native.load(), restart: (full) => native.restart(full), isReady: () => native.isReady(), mic: () => native.mic(), teach: (files) => native.teach(files), taught: () => native.taught(), unteach: () => native.unteach(), start: (id, once, record, how) => native.start(id, once, record, how), stop: () => native.stop(), on: (f) => native.addListener("ear", f) }
  : null;
