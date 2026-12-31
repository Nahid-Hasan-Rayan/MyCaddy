// NHR - Nahid Hasan Rayan
// ports.ts: small interfaces between the app and the phone; real and fake adapters both implement them
import type { Recognizer } from "./core/listen";
import type { Net } from "./core/wording";

// NHR: time source, so tests and the demo can control the clock
export interface Clock {
  now(): number;
}

// NHR: one location fix; radius68 is the phone's 68% accuracy radius in metres
export interface Fix {
  lat: number;
  lng: number;
  radius68: number;
  ts: number;
}
// NHR: gps type
export interface Gps {
  permission(): Promise<boolean>;
  // NHR: whether a position could be given now; never shows a dialog
  ready?(): Promise<boolean>;
  // NHR: failed is called when the phone cannot give a position at all, such as location switched off
  watch(onFix: (f: Fix) => void, failed?: () => void): () => void;
}

// NHR: append-only score events plus small key-value records, all on the phone
export interface StoredEvent {
  id: string;
  roundId: string;
  playerId: string;
  hole: number;
  strokes: number | null;
  ts: number;
  kind: "score" | "correction" | "not_recorded" | "pickup";
  supersedes?: string;
  resolves?: string[];
  putts?: number | null;
  penalties?: number | null;
  source: "tap" | "voice" | "photo" | "pickup" | "relay";
  editor: string;
}
// NHR: store type
export interface Store {
  open(): Promise<void>;
  append(e: StoredEvent): Promise<void>;
  events(roundId: string): Promise<StoredEvent[]>;
  // NHR: every score ever stored, for export
  allEvents(): Promise<StoredEvent[]>;
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  wipe(): Promise<void>;
}

// NHR: speech out; done runs when the phone has finished speaking, so the microphone never hears the caddy
export interface Speaker {
  say(text: string, lang: "en" | "ms", done?: () => void): void;
  stop(): void;
  rate?: number;
  prepare?(lang: "en" | "ms"): void;
  // NHR: how much the recordings for this text sound like "stop" and like the name
  like?(text: string, lang: "en" | "ms"): [number, number] | null;
  // NHR: hold the sentence and go on with it later; pause gives false when nothing is being played
  pause?(): boolean;
  resume?(): void;
}

// NHR: short haptic tick on save
export interface Haptic {
  tick(): void;
}

// NHR: hand text or a file to the phone's share sheet; MyCaddy never reads contacts
export interface Share {
  text(message: string): Promise<void>;
  json(name: string, value: unknown): Promise<void>;
}

// NHR: phone step counter; total counts steps since watching started
export interface Steps {
  available(): Promise<boolean>;
  watch(onTotal: (total: number) => void): () => void;
}

// NHR: phone compass; degrees from north, clockwise; accuracy 0 (poor) to 3 (good) where the phone reports it
export interface Compass {
  available(): Promise<boolean>;
  watch(onHeading: (deg: number, accuracy: number) => void): () => void;
}

// NHR: short sound files the recogniser saved for voice ID; read once, then deleted
export interface AudioFiles {
  read(uri: string): Promise<Uint8Array>;
  remove(uri: string): void;
}

// NHR: calls and messages that arrive during a round: who, which app and when, never what they say
export interface Calls {
  granted(): boolean;
  // NHR: the phone's own screen, the only place access can be given
  openSettings(): void;
  // NHR: note arrivals until this time; 0 stops and clears
  watch(until: number): void;
  take(): unknown[];
}

// NHR: reminders the phone shows by itself when the app is closed or the screen is off
export interface RemindPort {
  // NHR: exactly these are to come; anything set before and not in the list is taken away
  sync(list: { id: string; at: number; title: string; text: string }[]): void;
  allowed(): boolean;
  // NHR: asks once for the phone's permission to show them; false when it was refused
  ask(): Promise<boolean>;
}

// NHR: one photo of a paper scorecard, already turned the right way up and made small enough to read; the file is deleted by done()
export interface Photo {
  uri: string;
  width: number;
  height: number;
  // NHR: one part of it, as a JPEG file's bytes; it may come back smaller, but with the same shape
  jpeg(part: { originX: number; originY: number; width: number; height: number }): Promise<Uint8Array>;
  done(): void;
}
// NHR: the camera and the photo picker; null when the golfer goes back, "denied" when the camera is not allowed
export interface Camera {
  take(): Promise<Photo | "denied" | null>;
  pick(): Promise<Photo | "denied" | null>;
}

// NHR: ports type
export interface Ports {
  camera?: Camera;
  clock: Clock;
  gps: Gps;
  store: Store;
  speaker: Speaker;
  haptic: Haptic;
  share: Share;
  steps?: Steps;
  compass?: Compass;
  audio?: AudioFiles;
  recognizer?: Recognizer;
  net?: Net;
  calls?: Calls;
  remind?: RemindPort;
  // NHR: how warm the phone says it is, and a way to ask the ears for less work
  warmth?(): number;
  ease?(on: boolean): void;
  simulated?: boolean;
}
