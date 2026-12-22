// NHR - Nahid Hasan Rayan
// fake.ts: stand-ins for demo mode and tests; same ports as the real adapters
import type { Fix, Gps, Speaker, Store, StoredEvent } from "../ports";
import { fromMeters, haversine, type LatLng } from "../engine";

// NHR: in-memory store, used by tests
export class MemoryStore implements Store {
  private ev = new Map<string, StoredEvent>();
  private kv = new Map<string, string>();
  async open() {}
  async append(e: StoredEvent) {
    if (!this.ev.has(e.id)) this.ev.set(e.id, e);
  }
  async events(roundId: string) {
    return [...this.ev.values()].filter((e) => e.roundId === roundId).sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
  }
  async allEvents() {
    return [...this.ev.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
  }
  async get<T>(key: string) {
    const v = this.kv.get(key);
    return v === undefined ? null : (JSON.parse(v) as T);
  }
  async set<T>(key: string, value: T) {
    this.kv.set(key, JSON.stringify(value));
  }
  async wipe() {
    this.ev.clear();
    this.kv.clear();
  }
}

// NHR: simulated walk along a hole's centre line; "under trees" widens the error
export class WalkGps implements Gps {
  private line: LatLng[] = [];
  private t = 0;
  private emit: (() => void) | null = null;
  trees = false;
  progress = 0;
  // NHR: report the position now, so a control answers at once and not at the next second
  poke() {
    this.emit?.();
  }
  setLine(line: LatLng[]) {
    this.line = line;
    this.progress = 0;
  }
  async permission() {
    return true;
  }
  private at(): LatLng {
    const L = this.line;
    if (L.length < 2) return L[0] ?? { lat: 3.0559, lng: 101.6817 };
    const seg = L.slice(1).map((p, i) => haversine(L[i]!, p));
    let want = this.progress * seg.reduce((a, b) => a + b, 0);
    for (let i = 0; i < seg.length; i++) {
      if (want <= seg[i]! || i === seg.length - 1) {
        const k = Math.min(1, want / (seg[i]! || 1));
        return { lat: L[i]!.lat + (L[i + 1]!.lat - L[i]!.lat) * k, lng: L[i]!.lng + (L[i + 1]!.lng - L[i]!.lng) * k };
      }
      want -= seg[i]!;
    }
    return L[L.length - 1]!;
  }
  watch(onFix: (f: Fix) => void) {
    this.emit = () => {
      this.t++;
      const r = this.trees ? 12 : 4;
      const p = fromMeters(this.at(), Math.sin(this.t * 1.7) * r * 0.4, Math.cos(this.t * 1.3) * r * 0.4);
      onFix({ ...p, radius68: r, ts: Date.now() });
    };
    const id = setInterval(this.emit, 1000);
    this.emit();
    return () => {
      clearInterval(id);
      this.emit = null;
    };
  }
}

// NHR: silent speaker
export const silentSpeaker: Speaker & { said: string[] } = {
  said: [],
  say(text) {
    this.said.push(text);
  },
  stop() {},
};
