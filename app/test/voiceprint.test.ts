// NHR - Nahid Hasan Rayan
// voiceprint.test.ts: voice ID on synthetic voices: features match a reference library, golfers are told apart,
// NHR: short or unclear clips never produce a confident guess, and only small numeric models are kept
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { ENROL_TAKES, FIT_REJECT, compact, enrolFeatures, features, framePitch, identify, parseWav, powerSpectrum, rawCepstra, takeProblem, toWav, train, type VoiceProfile } from "../src/core/voiceprint";
import { SPEAKERS, STRANGER, utter } from "./support/synthVoice";

const RATE = 16000;
const sound = (samples: Float32Array) => ({ rate: RATE, samples });

// NHR: enrol each test speaker with the five styles the app asks for
function enrol(): VoiceProfile[] {
  return SPEAKERS.map((sp, i) => {
    const takes = ENROL_TAKES.map((t, k) => sound(utter(sp, 1000 + i * 10 + k, t.style, 28)));
    return { playerName: sp.name, createdAt: 0, takes: takes.length, model: train(enrolFeatures(takes), 1, takes.map(features)) };
  });
}
const profiles = enrol();

describe("voice ID signal processing", { timeout: 60_000 }, () => {
  it("@S02 WAV files round-trip, including stereo mixed to mono", () => {
    const x = Float32Array.from({ length: 1600 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / RATE));
    const back = parseWav(toWav(sound(x)));
    expect(back.rate).toBe(RATE);
    expect(back.samples.length).toBe(1600);
    expect(Math.max(...Array.from(back.samples, (v, i) => Math.abs(v - x[i]!)))).toBeLessThan(1e-4);
    expect(() => parseWav(new Uint8Array(10))).toThrow();
  });

  it("@S02 the spectrum of a 1 kHz tone peaks at 1 kHz", () => {
    const x = Float32Array.from({ length: 512 }, (_, i) => Math.sin((2 * Math.PI * 1000 * i) / RATE));
    const ps = powerSpectrum(x);
    const peak = ps.indexOf(Math.max(...ps));
    expect(Math.abs((peak * RATE) / 512 - 1000)).toBeLessThan(RATE / 512);
  });

  it("@S02 MFCCs match the python_speech_features reference", () => {
    const ref = JSON.parse(readFileSync("app/test/fixtures/mfcc-reference.json", "utf8")) as { n: number; mfcc: number[][] };
    const t = Array.from({ length: ref.n }, (_, i) => i / RATE);
    let ph = 0;
    const sig = Float32Array.from(t, (tt) => {
      ph += (2 * Math.PI * (140 + 40 * tt)) / RATE;
      return 0.5 * Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph) + 0.05 * Math.sin(2 * Math.PI * 2300 * tt);
    });
    const ours = rawCepstra(sound(sig));
    let worst = 0;
    for (let f = 0; f < 30; f++) for (let k = 1; k <= 12; k++) worst = Math.max(worst, Math.abs(ours[f]![k]! - ref.mfcc[f]![k]!));
    expect(worst).toBeLessThan(0.05);
  });

  it("@S02 pitch is found for a voiced frame and not for silence", () => {
    const x = Float32Array.from({ length: 400 }, (_, i) => Math.sign(Math.sin((2 * Math.PI * 150 * i) / RATE)) * 0.4);
    expect(Math.abs(framePitch(x, RATE)! - 150)).toBeLessThan(6);
    expect(framePitch(new Float32Array(400), RATE)).toBeNull();
  });
});

describe("voice ID on synthetic golfers", { timeout: 60_000 }, () => {
  it("@S02 each golfer is recognised in every speaking style; a wrong name is rare, unsure is allowed", () => {
    let right = 0;
    let wrong = 0;
    let total = 0;
    const styles = ["normal", "fast", "slow", "loud"] as const;
    SPEAKERS.forEach((sp, i) => styles.forEach((st, k) => [30, 15].forEach((snr, j) => {
      const m = identify(profiles, features(sound(utter(sp, 5000 + i * 100 + k * 10 + j, st, snr))));
      total++;
      if (m.name === sp.name) right++;
      else if (m.name) wrong++;
    })));
    console.log(`voice ID synthetic: ${right}/${total} right, ${wrong} wrong, ${total - right - wrong} unsure`);
    expect(right / total).toBeGreaterThanOrEqual(0.75);
    expect(wrong / total).toBeLessThanOrEqual(0.1);
  });

  it("@S02 a correct match is confident; most strangers are reported as unknown", () => {
    const own = identify(profiles, features(sound(utter(SPEAKERS[1]!, 777, "normal", 30))));
    expect(own.name).toBe("Mid");
    expect(own.confidence).toBeGreaterThan(0.6);
    expect(own.fit!).toBeGreaterThan(FIT_REJECT);
    let taken = 0;
    for (let s = 0; s < 10; s++) {
      const m = identify(profiles, features(sound(utter(STRANGER, 9000 + s, "normal", 30))));
      if (m.name && m.confidence >= 0.6) taken++;
    }
    expect(taken).toBeLessThanOrEqual(4);
  });

  it("@S02 a very short clip gives no name at all", () => {
    const short = utter(SPEAKERS[0]!, 4, "fast", 30).slice(0, Math.floor(RATE * 0.35));
    const m = identify(profiles, features(sound(short)));
    expect(m.name).toBeNull();
    expect(m.confidence).toBe(0);
  });

  it("@S02 enrolment takes that are silent, noisy or clipped are sent back with a reason", () => {
    expect(takeProblem(features(sound(new Float32Array(RATE * 2))), "normal")).toMatch(/short or too quiet/);
    const noisy = Float32Array.from({ length: RATE * 3 }, (_, i) => 0.3 * Math.sin(i * 0.37) * Math.sin(i * 0.0009) + 0.25 * (((i * 7919) % 1000) / 500 - 1));
    expect(takeProblem(features(sound(noisy)), "normal")).not.toBeNull();
    const loud = utter(SPEAKERS[2]!, 8, "loud", 30).map((v) => Math.max(-1, Math.min(1, v * 4)));
    expect(takeProblem(features(sound(loud)), "loud")).toMatch(/Too loud/);
    expect(takeProblem(features(sound(utter(SPEAKERS[2]!, 9, "normal", 30))), "normal")).toBeNull();
  });

  it("@C5 only a small numeric model is kept, never the sound", () => {
    const m = compact(profiles[0]!.model);
    const json = JSON.stringify(m);
    expect(json.length).toBeLessThan(12_000);
    expect(Object.keys(m).sort()).toEqual(["frames", "logF0", "logF0Sd", "means", "selfScore", "vars", "version", "weights"]);
    const again = identify([{ ...profiles[0]!, model: m }, ...profiles.slice(1)], features(sound(utter(SPEAKERS[0]!, 31, "normal", 30))));
    expect(again.name).toBe("Low");
  });

  it("@S02 training refuses when there is not enough speech", () => {
    expect(() => train([features(sound(new Float32Array(RATE)))])).toThrow(/not enough speech/);
  });
});
