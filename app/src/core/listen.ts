// NHR - Nahid Hasan Rayan
// listen.ts: the microphone port and how a spoken score is chosen from the recogniser's guesses
import type { SkyHeard } from "./sky";
import { parseScore, type Parsed } from "./voice";
import type { Player } from "./round";

// NHR: what the recogniser heard; alternatives are its other guesses, best first
export interface Heard {
  alternatives: string[];
  final: boolean;
}

// NHR: why listening cannot start, in words the golfer can act on
export type Unavailable = "no_permission" | "no_offline_pack" | "no_service";

// NHR: after a restart: sound comes in, only silence comes in, or another app has the microphone
export type Heartbeat = "sound" | "silent" | "taken";

// NHR: listening options: record keeps a short sound file on the phone for voice ID, deleted after use
export interface ListenOptions {
  record?: boolean;
  // NHR: keep one listening session open through silence; no start and stop sound, and less battery than restarting
  continuous?: boolean;
  // NHR: use the long session even when it has given no words before, for the voice check
  sure?: boolean;
  // NHR: "wait" only listens for the caddy's name, "guard" also for "stop" while the caddy is speaking; needs knowsName
  // NHR: "teach" records the name once, for learning how this golfer says it
  how?: "wait" | "guard" | "teach";
  // NHR: words the caddy is saying itself at this moment, which must not count
  deafTo?: ("name" | "stop")[];
  // NHR: use the phone's microphone for calls, because the caddy's own sound is stretched and cannot be taken out
  call?: boolean;
  // NHR: how much the line being said sounds like "stop" and like the name, from 0 to 99
  own?: [number, number] | null;
}

// NHR: aside gives the words written down before the name was known by its sound: talk between players, the caddy's own voice, or the name and "stop" as words
// NHR: the bar at the bottom is for a copy with a microphone; while the caddy talks it is there anyway, so it can be stopped
export function barShows(mic: boolean, talking: boolean): boolean {
  return mic || talking;
}

// NHR: recognizer port; speech is turned into text on the phone only, never sent to a server
export interface Recognizer {
  ready(lang: "en" | "ms"): Promise<{ ok: true } | { ok: false; why: Unavailable }>;
  listen(lang: "en" | "ms", hints: string[], on: { heard(h: Heard): void; ended(): void; failed(why: string): void; audio?(uri: string): void; open?(): void; level?(db: number): void; name?(sure?: number): void; stop?(sure?: number): void; alone?(ways?: string[]): void; aside?(h: Heard): void }, opts?: ListenOptions): () => void;
  // NHR: ask the phone to download offline speech; false when the phone cannot offer it
  getPack?(lang: "en" | "ms"): Promise<boolean>;
  // NHR: load the speech engine ahead of the first use
  warm?(lang: "en" | "ms"): Promise<void>;
  // NHR: another microphone at once, and with full a freshly loaded speech engine too; tells whether sound is really coming in
  restart?(lang: "en" | "ms", full?: boolean): Promise<Heartbeat>;
  // NHR: learn how this golfer says the name from a few recordings; gives how well each one fits, or an empty list when nothing was learned
  teach?(uris: string[]): Promise<number[]>;
  taught?(): boolean;
  unteach?(): void;
  // NHR: true when the caddy's name and "stop" are known by their sound, so they need not be read from the written words
  knowsName?(): boolean;
  // NHR: true when Malay is chosen but only English can be heard on this phone
  mixed?(): boolean;
  // NHR: listen for thunder and sirens in the same sound, whenever the microphone is open; null switches it off
  sky?(on: ((h: SkyHeard) => void) | null): void;
  // NHR: whether this phone can keep the sound for voice ID (Android 13 and later)
  canRecord?(): boolean;
  // NHR: facts about this phone's speech service, for the voice check the golfer can share
  about?(): Promise<string[]>;
}

// NHR: names and number words help the recogniser pick "Ayham four" over "I am for"
export function hints(players: Player[], lang: "en" | "ms"): string[] {
  const numbers = lang === "ms" ? ["satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan", "sepuluh"] : ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  return [...players.map((p) => p.name), ...numbers, lang === "ms" ? "saya" : "me"];
}

// NHR: try each guess in order; the top guess is trusted most, a lower guess is always read back as unsure
export function bestParse(h: Heard, players: Player[]): Parsed {
  const tries = h.alternatives.filter((a) => a.trim()).slice(0, 5);
  if (!tries.length) return { ok: false, reason: "no_number", heard: "" };
  let firstFail: Parsed | null = null;
  for (let i = 0; i < tries.length; i++) {
    const p = parseScore(tries[i]!, players);
    if (p.ok) return i === 0 ? p : { ...p, confidence: "low" };
    firstFail ??= p;
  }
  return firstFail!;
}

// NHR: plain words for each problem; typing always remains possible
export function whyText(why: Unavailable | string): string {
  if (why === "no_permission") return "Microphone permission is off. You can still type the score.";
  if (why === "no_offline_pack") return "Offline speech is not installed for this language. Install it in the phone's speech settings, or type the score.";
  if (why === "no_service") return "This phone has no speech service. Type the score instead.";
  if (why === "keeps_stopping") return "The microphone keeps stopping. Another app may be using it. Tap the microphone to try again, or type.";
  return "Did not catch that. Try again or type the score.";
}
