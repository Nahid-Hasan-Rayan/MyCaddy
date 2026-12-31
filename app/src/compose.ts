// NHR - Nahid Hasan Rayan
// compose.ts: the only place adapters are chosen and wired
import type { Ports } from "./ports";
import { clock, gps, haptic, share, speaker, SqliteStore } from "./adapters/real";
import { steps } from "./adapters/steps";
import { compass } from "./adapters/compass";
import { audio } from "./adapters/audio";
import { recognizer } from "./adapters/recognizer";
import { net } from "./adapters/net";
import { camera } from "./adapters/camera";
import { calls } from "./adapters/calls";
import { remind } from "./adapters/remind";
import { easeEars, warmth } from "./adapters/ears";

// NHR: compose ports
export function composePorts(): Ports {
  return { clock, gps, store: new SqliteStore(), speaker, haptic, share, steps, compass, audio, recognizer, net, calls, remind, camera, warmth, ease: easeEars };
}
