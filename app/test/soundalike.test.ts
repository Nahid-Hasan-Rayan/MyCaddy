// NHR - Nahid Hasan Rayan
// soundalike.test.ts: half-caught requests are found by their sound, asked about when unsure, and ordinary talk is not turned into requests
import { describe, expect, it } from "vitest";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { emptyMemory } from "../src/core/memory";
import { distance, soundsLike, soundsOf } from "../src/core/soundalike";

const c: DialogContext = { players: [{ id: "p1", name: "You", me: true }], clubs: ["Driver", "7-iron"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, speaker: null, memory: emptyMemory(), online: false, now: 0, pars: {}, requests: [], shares: false };
const say = (t: string, s = fresh()) => turn(s, t, c);

describe("requests by their sound", () => {
  it("@S02 real mishearings of accented speech are put right", () => {
    for (const [heard, meant] of [["work club should I hit", "what club should I hit"], ["How far does it", "how far is it"], ["What so what are like", "what is the weather like"], ["Part around", "start a round"], ["start around.", "start a round"], ["How do I stop swaysing", "how do I stop slicing"], ["I hear my seven iron.", "I hit my seven iron"], ["Why that cup?", "why that club"]]) expect(soundsLike(heard!), heard).toEqual({ text: meant, sure: true });
  });
  it("@S02 a near match is asked about first, and nothing is done until yes", () => {
    const a = say("Mango, Obama bag");
    expect([a.command, a.say]).toEqual([undefined, "Did you say, open my bag?"]);
    expect(turn(a.state, "yes", c).command).toMatchObject({ do: "go", view: "bag" });
    const no = turn(a.state, "no", c);
    expect([no.command, no.state.pending]).toEqual([undefined, null]);
  });
  it("@M03 a score found by its sound is still read back before it is saved", () => {
    const a = say("I got a fife");
    expect(a.command).toBeUndefined();
    expect(a.state.pending?.kind === "confirm_score" || a.state.pending?.kind === "sounded_like").toBe(true);
  });
  it("@S02 ordinary talk and real questions are left alone", () => {
    for (const x of ["my sister is getting married next month", "we had noodles for lunch", "what is the capital of Japan", "that was a lovely day", "he works in a bank", "see you on Sunday", "the traffic was terrible"]) expect(soundsLike(x)?.sure ?? false, x).toBe(false);
  });
  it("@S02 sounds and distances behave", () => {
    expect(soundsOf("which 7")).toBe(soundsOf("which seven"));
    expect(distance(soundsOf("club"), soundsOf("club"))).toBe(0);
    expect(distance(soundsOf("club"), soundsOf("clap"))).toBeLessThan(distance(soundsOf("club"), soundsOf("water")));
  });
});
