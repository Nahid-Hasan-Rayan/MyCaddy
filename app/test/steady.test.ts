// NHR - Nahid Hasan Rayan
// steady.test.ts: the demo by voice, the screen by voice, and a simulated position that never waits for a sensor
import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldGps } from "../src/adapters/fieldGps";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { emptyMemory } from "../src/core/memory";
import { sceneAsk } from "../src/core/sceneAsk";
import { fromMeters, haversine } from "../src/engine";
import type { Fix, Gps } from "../src/ports";

const ctx = (tour: boolean): DialogContext => ({ players: [{ id: "p1", name: "You", me: true }], clubs: ["driver", "7i"], par: 5, hole: 3, lang: "en", caddyName: "Mango", inRound: true, now: 1e9, memory: emptyMemory(), tour });
const ask = (x: string, tour = true) => turn(fresh(), x, ctx(tour)).command;

describe("the demo by voice", () => {
  it("@M10 a bare next, back or end moves the demo, with or without the name, also as the phone mishears it", () => {
    for (const x of ["next", "Next.", "Mango next", "Hey Mango, next", "go next", "next one", "next page", "next scene", "next seen", "Mango, next scene please", "move on", "forward", "go to the next one"]) expect(ask(x), x).toEqual({ do: "scene", to: "next" });
    for (const x of ["previous", "back", "go back", "Mango go back", "previous scene", "previous one", "last scene"]) expect(ask(x), x).toEqual({ do: "scene", to: "back" });
    for (const x of ["end the demo", "Mango end the demo", "end demo", "stop the demo", "finish the demo", "close demo mode", "exit the demo", "and the demo", "end the presentation"]) expect(ask(x), x).toEqual({ do: "scene", to: "end" });
    expect(ask("scene five")).toEqual({ do: "scene", to: 4 });
    expect(ask("go to scene 12")).toEqual({ do: "scene", to: 11 });
    expect(sceneAsk("scene 40", true)).toBeNull();
  });

  it("@M10 a question is still a question in the demo, and the next hole is a hole", () => {
    for (const x of ["next hole", "what is next", "how far is it back to the tee", "go back to hole two", "what club", "end the round", "stop"]) expect(ask(x)?.do, x).not.toBe("scene");
  });

  it("@M10 outside the demo a bare next or back is not taken for a scene", () => {
    for (const x of ["next", "back", "go back", "previous", "move on"]) expect(ask(x, false)?.do, x).not.toBe("scene");
  });
});

describe("the pages and the simulator by voice", () => {
  it("@S02 short names open their page, and the simulated shot is hit again when asked", () => {
    for (const x of ["play", "home", "go home", "open the course map"]) expect(ask(x), x).toEqual({ do: "go", tab: "play", view: "hole" });
    expect(ask("open my rounds")).toEqual({ do: "go", tab: "improve", view: "rounds" });
    expect(ask("go to mango")).toEqual({ do: "go", tab: "caddy" });
    for (const x of ["hit it again", "replay", "hit the shot", "play it again"]) expect(ask(x), x).toEqual({ do: "shot" });
    for (const x of ["start the demo", "run the demo", "Mango start the demo please"]) expect(ask(x, false), x).toEqual({ do: "scene", to: "start" });
    for (const x of ["play music", "I hit it again into the water", "what club should I hit"]) expect(ask(x)?.do, x).not.toBe("shot");
  });
});

describe("the screen by voice", () => {
  it("@S02 the dark screen comes back, and goes, when asked", () => {
    for (const x of ["turn on the screen", "Mango turn on the screen", "turn the screen on", "screen on", "wake up the screen", "turn on the scream", "Hey Mango, can you turn on the screen please", "switch on the display", "hidupkan skrin"]) for (const t of [true, false]) expect(ask(x, t), x).toEqual({ do: "screen", on: true });
    for (const x of ["turn off the screen", "screen off", "go dark", "matikan skrin"]) expect(ask(x, false), x).toEqual({ do: "screen", on: false });
    for (const x of ["turn on the light", "turn on competition mode"]) expect(ask(x, false)?.do, x).not.toBe("screen");
  });
});

describe("a position that never waits", () => {
  afterEach(() => vi.useRealTimers());
  const line = [{ lat: 3.0559, lng: 101.6817 }, fromMeters({ lat: 3.0559, lng: 101.6817 }, 0, 380)];
  const real: Gps = { permission: async () => false, watch: () => () => {} };

  it("@M05 there is a position at once, although the phone never answers about its sensors", async () => {
    const f = new FieldGps(real, { available: () => new Promise(() => {}), watch: () => () => {} }, { available: () => new Promise(() => {}), watch: () => () => {} });
    f.setHole(line);
    const got: Fix[] = [];
    expect(await f.permission()).toBe(true);
    const stop = f.watch((x) => got.push(x));
    expect(got).toHaveLength(1);
    expect(haversine(got[0]!, line[0]!)).toBeLessThan(5);
    stop();
  });

  it("@M05 the steps join in when they are ready, and a watch that has ended is not joined", async () => {
    let step: ((n: number) => void) | null = null, answer: (v: boolean) => void = () => {};
    const steps = { available: () => new Promise<boolean>((r) => (answer = r)), watch: (on: (n: number) => void) => ((step = on), () => (step = null)) };
    const f = new FieldGps(real, steps);
    f.setHole(line);
    const got: Fix[] = [];
    const stop = f.watch((x) => got.push(x));
    await vi.waitFor(() => { answer(true); expect(step).not.toBeNull(); });
    const before = haversine(f.walk.position("steps"), line[0]!);
    step!(0);
    step!(40);
    expect(haversine(f.walk.position("steps"), line[0]!)).toBeGreaterThan(before + 10);
    stop();
    expect(step).toBeNull();
    const g = new FieldGps(real, steps);
    g.setHole(line);
    g.watch(() => {})();
    await new Promise((r) => setTimeout(r, 5));
    answer(true);
    await new Promise((r) => setTimeout(r, 5));
    expect(step).toBeNull();
  });
});
