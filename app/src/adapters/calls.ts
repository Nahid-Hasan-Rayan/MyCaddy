// NHR - Nahid Hasan Rayan
// calls.ts: the phone's side of noting calls and messages; absent on phones or builds without it
import { requireOptionalNativeModule } from "expo";
import type { Calls } from "../ports";

interface Native {
  granted(): boolean;
  openSettings(): void;
  watch(untilMs: number): void;
  take(): unknown[];
}
const native = requireOptionalNativeModule<Native>("NhrCalls");

// NHR: calls
export const calls: Calls | undefined = native
  ? { granted: () => native.granted(), openSettings: () => native.openSettings(), watch: (until) => native.watch(until), take: () => native.take() }
  : undefined;
