// NHR - Nahid Hasan Rayan
// voiceId.ts: enrolled voices, kept as small numeric models in the encrypted store; recordings are deleted at once
import type { AudioFiles, Store } from "./ports";
import { compact, enrolFeatures, features, identify, parseWav, takeProblem, train, type Match, type Sound, type VoiceFeatures, type VoiceProfile } from "./core/voiceprint";

const KEY = "voice-profiles";

// NHR: what is stored: who agreed and when, and one model per enrolled golfer
export interface VoiceRecord {
  profiles: (VoiceProfile & { consentAt: number })[];
}

// NHR: the most golfers one phone keeps voices for, the same as a group's size
export const MAX_VOICES = 4;

// NHR: voice ID service; every method works on the phone only
export class VoiceId {
  private rec: VoiceRecord = { profiles: [] };
  private loaded = false;

  constructor(private store: Store, private files?: AudioFiles) {}

  get available() {
    return !!this.files;
  }

  async load(): Promise<VoiceRecord> {
    if (!this.loaded) {
      this.rec = (await this.store.get<VoiceRecord>(KEY)) ?? { profiles: [] };
      this.loaded = true;
    }
    return this.rec;
  }

  get profiles() {
    return this.rec.profiles;
  }

  // NHR: read a saved recording into sound, and delete the file whatever happens
  async take(uri: string): Promise<Sound> {
    if (!this.files) throw new Error("voice ID is not available on this phone");
    try {
      return parseWav(await this.files.read(uri));
    } finally {
      this.files.remove(uri);
    }
  }

  // NHR: check one enrolment take; returns the features, or a plain reason to record it again
  check(s: Sound, style: "normal" | "fast" | "slow" | "loud" | "free"): { ok: true; f: VoiceFeatures } | { ok: false; why: string } {
    const f = features(s);
    const why = takeProblem(f, style);
    return why ? { ok: false, why } : { ok: true, f };
  }

  // NHR: learn a golfer's voice from their accepted takes; replaces an older model with the same name
  async enrol(name: string, takes: Sound[], now: number): Promise<VoiceProfile> {
    await this.load();
    const model = compact(train(enrolFeatures(takes), 1, takes.map(features)));
    const others = this.rec.profiles.filter((p) => p.playerName.toLowerCase() !== name.toLowerCase());
    if (others.length >= MAX_VOICES) throw new Error(`This phone keeps up to ${MAX_VOICES} voices. Delete one first.`);
    const p = { playerName: name, createdAt: now, takes: takes.length, model, consentAt: now };
    this.rec = { profiles: [...others, p] };
    await this.store.set(KEY, this.rec);
    return p;
  }

  async remove(name: string) {
    await this.load();
    this.rec = { profiles: this.rec.profiles.filter((p) => p.playerName !== name) };
    await this.store.set(KEY, this.rec);
  }

  // NHR: after the whole store is wiped, forget the copy in memory too, without writing anything back
  forget() {
    this.rec = { profiles: [] };
    this.loaded = true;
  }

  async removeAll() {
    this.rec = { profiles: [] };
    await this.store.set(KEY, this.rec);
  }

  // NHR: who spoke in a saved recording; the file is deleted before the answer is returned
  async whoSaid(uri: string): Promise<Match | null> {
    await this.load();
    if (!this.rec.profiles.length) {
      this.files?.remove(uri);
      return null;
    }
    const s = await this.take(uri);
    return identify(this.rec.profiles, features(s));
  }
}
