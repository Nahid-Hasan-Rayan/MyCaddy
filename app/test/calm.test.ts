// NHR - Nahid Hasan Rayan
// calm.test.ts: what the phone wrote in the recording of 27 December 2026, 20:10, and what it should have done; and the demo that runs by itself
import { describe, expect, it } from "vitest";
import { hearClub, joinWhom, onlyClub } from "../src/core/hearClub";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { emptyMemory } from "../src/core/memory";
import { sceneAsk } from "../src/core/sceneAsk";
import { sampleBoard } from "../src/core/demoData";
import { SCENES } from "../src/core/tour";

const HOSTS = sampleBoard(0).open.map((e) => e.host);
const ctx = (tour: boolean): DialogContext => ({ players: [{ id: "p1", name: "Alex", me: true }, { id: "p2", name: "Aina" }], clubs: ["Driver", "3-wood", "Hybrid", "5-iron", "6-iron", "7-iron", "8-iron", "9-iron"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, now: 1e9, memory: emptyMemory(), tour, hosts: tour ? HOSTS : undefined });
const ask = (x: string, tour = true) => turn(fresh(), x, ctx(tour));

describe("clubs as the phone writes them", () => {
  it("@S02 a 7 iron is found in item, iran and heat, and is never a score", () => {
    for (const x of ["Mango, how far do I heat my 7 iron", "how far do I hit my seven item", "how far do I hit my 7 iran", "how far do I hit my 7 on", "7 item", "seven iron", "my 7 iron"]) expect(ask(x).command, x).toEqual({ do: "myClub", club: "7-iron" });
    expect(hearClub("I made a 7 on hole 3")).toBe("I made a 7 on hole 3");
    expect(hearClub("the heat is bad today")).toBe("the heat is bad today");
    expect(onlyClub("7 on hole one")).toBe(false);
  });

  it("@S01 a group looking for a player is found in grouped and grew", () => {
    for (const x of ["is any grouped looking for a player", "is any grew looking for a player", "is any group looking for a player"]) expect(ask(x).command, x).toEqual({ do: "group", act: "find" });
    expect(ask("rehears this hole").command).toEqual({ do: "go", tab: "improve", view: "plan" });
  });

  it("@S02 a score is still a score", () => {
    expect(ask("I made a four").command?.do ?? ask("I made a four").state.pending?.kind).toMatch(/score/);
  });
});

describe("whose group", () => {
  it("@S01 the host is found by sound, and an unknown name is not guessed", () => {
    for (const x of ["join farid", "joy and farid", "joy and fariad", "join in farid", "join farid s group"]) expect(joinWhom(x, HOSTS), x).toBe("Farid");
    for (const x of ["join me lean", "join mei ling", "join may ling", "joy mailing"]) expect(joinWhom(x, HOSTS), x).toBe("Mei Ling");
    for (const x of ["join in the lobby", "join the group", "join code ab12", "join bartholomew", "who is winning"]) expect(joinWhom(x, HOSTS), x).toBeNull();
    expect(ask("Joy and Farid").command).toEqual({ do: "group", act: "ask", name: "Farid", agreed: true });
    // NHR: outside the demo sharing a name always needs a yes
    expect(ask("join Farid", false).command).toBeUndefined();
  });
});

describe("the demo", () => {
  it("@M10 ending the round in the demo ends the demo, and only there", () => {
    for (const x of ["end the round", "in the round", "Mango, end the round", "finish", "the end", "I'm done", "that's it"]) expect(ask(x).command, x).toEqual({ do: "scene", to: "end" });
    expect(ask("end the round", false).command).toBeUndefined();
    expect(ask("end the round", false).state.pending?.kind).toBe("confirm_end");
    expect(ask("the round is ending badly").command?.do).not.toBe("scene");
  });

  it("@M10 it runs by itself when asked, and can be held", () => {
    for (const x of ["auto play", "play the demo by itself", "run the whole demo automatically"]) expect(sceneAsk(x, true), x).toBe("auto");
    expect(sceneAsk("play it by itself", false)).toBeNull();
    for (const x of ["pause", "pause the demo", "wait here"]) expect(sceneAsk(x, true), x).toBe("hold");
    expect(sceneAsk("pause", false)).toBeNull();
    expect(SCENES[0]!.part).toBeDefined();
    expect(SCENES.filter((s) => s.part)).toHaveLength(6);
  });
});
