// NHR - Nahid Hasan Rayan
// voiceId.test.ts: enrolled voices live as numbers in the store; every recording is deleted once measured
import { describe, it, expect } from "vitest";
import { MemoryStore } from "../src/adapters/fake";
import { MAX_VOICES, VoiceId } from "../src/voiceId";
import { ENROL_TAKES, toWav } from "../src/core/voiceprint";
import type { AudioFiles } from "../src/ports";
import { SPEAKERS, utter } from "./support/synthVoice";

// NHR: a fake folder of recordings that remembers what was deleted
class Files implements AudioFiles {
  files = new Map<string, Uint8Array>();
  deleted: string[] = [];
  n = 0;
  put(x: Float32Array) {
    const uri = `file:///cache/rec-${++this.n}.wav`;
    this.files.set(uri, toWav({ rate: 16000, samples: x }));
    return uri;
  }
  async read(uri: string) {
    const b = this.files.get(uri);
    if (!b) throw new Error("missing");
    return b;
  }
  remove(uri: string) {
    this.files.delete(uri);
    this.deleted.push(uri);
  }
}

async function enrolAll(v: VoiceId, files: Files, count = 2) {
  for (let i = 0; i < count; i++) {
    const sp = SPEAKERS[i]!;
    const sounds = [];
    for (const [k, t] of ENROL_TAKES.entries()) sounds.push(await v.take(files.put(utter(sp, 300 + i * 10 + k, t.style, 28))));
    await v.enrol(sp.name, sounds, 1000 + i);
  }
}

describe("voice ID service", { timeout: 60_000 }, () => {
  it("@C5 enrolment keeps only models, and every recording file is deleted", async () => {
    const store = new MemoryStore();
    const files = new Files();
    const v = new VoiceId(store, files);
    await enrolAll(v, files);
    expect(files.files.size).toBe(0);
    expect(files.deleted.length).toBe(ENROL_TAKES.length * 2);
    const saved = JSON.stringify(await store.get("voice-profiles"));
    expect(saved).not.toMatch(/RIFF|samples/);
    expect(saved.length).toBeLessThan(30_000);
  });

  it("@S02 a spoken request is matched to the right golfer, and the clip is deleted", async () => {
    const files = new Files();
    const v = new VoiceId(new MemoryStore(), files);
    await enrolAll(v, files);
    const uri = files.put(utter(SPEAKERS[1]!, 4242, "normal", 25));
    const m = await v.whoSaid(uri);
    expect(m?.name).toBe(SPEAKERS[1]!.name);
    expect(files.files.has(uri)).toBe(false);
  });

  it("@S02 with no voices enrolled nothing is measured and the clip is still deleted", async () => {
    const files = new Files();
    const v = new VoiceId(new MemoryStore(), files);
    const uri = files.put(utter(SPEAKERS[0]!, 1, "normal", 25));
    expect(await v.whoSaid(uri)).toBeNull();
    expect(files.files.has(uri)).toBe(false);
  });

  it("@C5 voices persist, can be deleted one by one, and a phone keeps at most four", async () => {
    const store = new MemoryStore();
    const files = new Files();
    const v = new VoiceId(store, files);
    await enrolAll(v, files, 2);
    const again = new VoiceId(store, files);
    expect((await again.load()).profiles.map((p) => p.playerName)).toEqual([SPEAKERS[0]!.name, SPEAKERS[1]!.name]);
    await again.remove(SPEAKERS[0]!.name);
    expect(again.profiles.map((p) => p.playerName)).toEqual([SPEAKERS[1]!.name]);
    expect(MAX_VOICES).toBe(4);
  });

  it("@C5 re-enrolling a name replaces the old voice rather than adding a second", async () => {
    const files = new Files();
    const v = new VoiceId(new MemoryStore(), files);
    await enrolAll(v, files, 1);
    await enrolAll(v, files, 1);
    expect(v.profiles.length).toBe(1);
  });

  it("@S02 without a way to read recordings, voice ID says it is unavailable", async () => {
    const v = new VoiceId(new MemoryStore());
    expect(v.available).toBe(false);
    await expect(v.take("file:///x.wav")).rejects.toThrow(/not available/);
  });
});
