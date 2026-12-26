// NHR - Nahid Hasan Rayan
// real.ts: phone adapters; the only files that touch native modules
import * as SQLite from "expo-sqlite";
import * as SecureStore from "expo-secure-store";
import * as Location from "expo-location";
import * as Speech from "expo-speech";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { getRandomBytes } from "expo-crypto";
import { File, Paths } from "expo-file-system";
import { Share as RNShare } from "react-native";
import { clearest, spokenText } from "../core/voicePack";
import { CalmVoice } from "./calmVoice";
import { FAST_MS, GpsPace, SLOW_MS } from "../core/gpsPace";
import type { Clock, Fix, Gps, Haptic, Share, Speaker, Store, StoredEvent } from "../ports";

// NHR: clock
export const clock: Clock = { now: () => Date.now() };

const KEY_NAME = "mycaddy-db-key";
const DB_NAME = "mycaddy.db";
const SCHEMA = 1;
// NHR: files and keystore entries that delete-all must also remove
const EXPORTS = ["mycaddy-export.json"];
const KEYSTORE_EXTRA = ["mycaddy-lobby-token", "mycaddy-device-id"];

// NHR: database key lives in the keystore; created once, never leaves the phone
async function dbKey(): Promise<string> {
  const have = await SecureStore.getItemAsync(KEY_NAME);
  if (have) return have;
  const hex = Array.from(getRandomBytes(32), (b) => b.toString(16).padStart(2, "0")).join("");
  await SecureStore.setItemAsync(KEY_NAME, hex, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  return hex;
}

type Row = { id: string; round_id: string; player_id: string; hole: number; strokes: number | null; ts: number; kind: StoredEvent["kind"]; supersedes: string | null; resolves: string | null; putts: number | null; penalties: number | null; source: StoredEvent["source"]; editor: string };

// NHR: encrypted SQLite; the key is applied before any other statement
export class SqliteStore implements Store {
  private db: SQLite.SQLiteDatabase | null = null;

  private get conn(): SQLite.SQLiteDatabase {
    if (!this.db) throw new Error("store not open");
    return this.db;
  }

  async open(): Promise<void> {
    if (this.db) return;
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    await db.execAsync(`PRAGMA key = "x'${await dbKey()}'";`);
    await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    const v = (await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version ?? 0;
    if (v < 1) {
      await db.withExclusiveTransactionAsync(async (tx) => {
        await tx.execAsync(`
          CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, round_id TEXT NOT NULL, player_id TEXT NOT NULL, hole INTEGER NOT NULL,
            strokes INTEGER, ts INTEGER NOT NULL, kind TEXT NOT NULL, supersedes TEXT, resolves TEXT, putts INTEGER, penalties INTEGER,
            source TEXT NOT NULL, editor TEXT NOT NULL);
          CREATE INDEX IF NOT EXISTS events_round ON events(round_id);
          CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
          PRAGMA user_version = ${SCHEMA};`);
      });
    }
    this.db = db;
  }

  // NHR: one insert is one transaction; INSERT OR IGNORE makes a replayed event harmless
  async append(e: StoredEvent): Promise<void> {
    await this.conn.runAsync(
      "INSERT OR IGNORE INTO events (id, round_id, player_id, hole, strokes, ts, kind, supersedes, resolves, putts, penalties, source, editor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [e.id, e.roundId, e.playerId, e.hole, e.strokes, e.ts, e.kind, e.supersedes ?? null, e.resolves ? JSON.stringify(e.resolves) : null, e.putts ?? null, e.penalties ?? null, e.source, e.editor]
    );
  }

  async events(roundId: string): Promise<StoredEvent[]> {
    return this.shape(await this.conn.getAllAsync<Row>("SELECT * FROM events WHERE round_id = ? ORDER BY ts, id", [roundId]));
  }

  async allEvents(): Promise<StoredEvent[]> {
    return this.shape(await this.conn.getAllAsync<Row>("SELECT * FROM events ORDER BY ts, id"));
  }

  private shape(rows: Row[]): StoredEvent[] {
    return rows.map((r) => ({
      id: r.id, roundId: r.round_id, playerId: r.player_id, hole: r.hole, strokes: r.strokes, ts: r.ts, kind: r.kind,
      ...(r.supersedes ? { supersedes: r.supersedes } : {}), ...(r.resolves ? { resolves: JSON.parse(r.resolves) as string[] } : {}),
      putts: r.putts, penalties: r.penalties, source: r.source, editor: r.editor,
    }));
  }

  async get<T>(key: string): Promise<T | null> {
    const row = await this.conn.getFirstAsync<{ value: string }>("SELECT value FROM kv WHERE key = ?", [key]);
    if (!row) return null;
    try {
      return JSON.parse(row.value) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.conn.runAsync("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, JSON.stringify(value)]);
  }

  // NHR: delete everything, including the key, so old data cannot be opened again
  async wipe(): Promise<void> {
    if (this.db) await this.db.closeAsync();
    this.db = null;
    await SQLite.deleteDatabaseAsync(DB_NAME);
    await SecureStore.deleteItemAsync(KEY_NAME);
    // NHR: an earlier export is plain text in the cache; delete it too, along with lobby secrets
    for (const name of EXPORTS) {
      const f = new File(Paths.cache, name);
      if (f.exists) f.delete();
    }
    for (const k of KEYSTORE_EXTRA) await SecureStore.deleteItemAsync(k);
    await this.open();
  }
}

// NHR: foreground GPS only, one fix a second on the move and one in four seconds standing still; nothing is stored
export const gps: Gps = {
  async permission() {
    const r = await Location.requestForegroundPermissionsAsync();
    return r.granted;
  },
  async ready() {
    return (await Location.getForegroundPermissionsAsync()).granted && (await Location.hasServicesEnabledAsync());
  },
  watch(onFix: (f: Fix) => void, failed?: () => void) {
    let sub: Location.LocationSubscription | null = null;
    let stopped = false;
    let turn = 0;
    const pace = new GpsPace();
    // NHR: the new watch starts before the old one ends, so no position is missed in between
    const start = () => {
      const mine = ++turn;
      Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: pace.slow ? SLOW_MS : FAST_MS, distanceInterval: 0 }, (p) => {
        if (stopped || mine !== turn) return;
        const f: Fix = { lat: p.coords.latitude, lng: p.coords.longitude, radius68: p.coords.accuracy ?? 30, ts: p.timestamp };
        onFix(f);
        if (pace.next(f)) start();
      }).then((s) => {
        if (stopped || mine !== turn) return s.remove();
        sub?.remove();
        sub = s;
      }).catch(() => {
        if (!stopped && mine === turn && !sub) failed?.();
      });
    };
    start();
    return () => {
      stopped = true;
      sub?.remove();
    };
  },
};

let said = 0;
// NHR: ends the reply being spoken, so whoever waits for it is told at once when it is cut short
let finish: (() => void) | null = null;
const calm = new CalmVoice();
const chosen: Record<string, string | undefined> = {};
// NHR: look once for the clearest voice that is kept on the phone
async function phoneVoice(locale: string): Promise<string | undefined> {
  if (!(locale in chosen)) chosen[locale] = clearest(await Speech.getAvailableVoicesAsync().catch(() => []), locale);
  return chosen[locale];
}

// NHR: speaker: the caddy's own voice when every word was recorded, otherwise the clearest voice on the phone, a little slower than its default
export const speaker: Speaker = {
  rate: 1,
  calm: true,
  say(text, lang, done) {
    this.stop();
    let once = false;
    const end = () => {
      if (once) return;
      once = true;
      if (finish === end) finish = null;
      done?.();
    };
    finish = end;
    const mine = ++said;
    const phone = async () => {
      const locale = lang === "ms" ? "ms-MY" : "en-GB";
      const voice = await phoneVoice(locale);
      if (mine !== said) return end();
      Speech.speak(spokenText(text), { language: locale, voice, rate: (this.rate ?? 1) * 0.92, onDone: end, onStopped: end, onError: end });
    };
    if (this.calm && lang === "en" && calm.knows(text)) void calm.say(text, this.rate ?? 1, end, () => void phone());
    else void phone();
  },
  like(text: string): [number, number] | null {
    return this.calm ? calm.like(text) : null;
  },
  hush(ms: number): void {
    calm.hush(ms);
  },
  pause: () => calm.pause(),
  resume: () => calm.resume(),
  stop() {
    said++;
    calm.stop();
    void Speech.stop();
    finish?.();
  },
  prepare() {
    calm.prepare();
  },
};

// NHR: haptic
export const haptic: Haptic = { tick: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) };

// NHR: share
export const share: Share = {
  async text(message) {
    await RNShare.share({ message });
  },
  async json(name, value) {
    const f = new File(Paths.cache, name);
    if (f.exists) f.delete();
    f.create();
    f.write(JSON.stringify(value, null, 2));
    await Sharing.shareAsync(f.uri, { mimeType: "application/json", dialogTitle: "Export MyCaddy data" });
  },
};
