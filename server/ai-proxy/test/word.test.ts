// NHR - Nahid Hasan Rayan
// word.test.ts: the wording service never invents numbers, refuses Competition and stays within budget
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { WordService, allowedNumbers, fixed, prompt } from "../src/word";
import { POST } from "../api/word";

const fixture = (n: string) => JSON.parse(readFileSync(new URL(`../../../contracts/fixtures/${n}`, import.meta.url), "utf8"));
const req = fixture("proxy-request.json");

function model(reply: string | (() => Promise<Response>), seen: unknown[] = []) {
  const call = (async (_url: string, init: RequestInit) => {
    seen.push(JSON.parse(String(init.body)));
    if (typeof reply !== "string") return reply();
    return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  return call;
}
const svc = (call: typeof fetch, over: Partial<ConstructorParameters<typeof WordService>[0]> = {}) =>
  new WordService({ apiKey: "k", model: "m", call, now: () => Date.UTC(2026, 11, 21), ...over });

describe("wording service", () => {
  it("@S09 uses the model's sentence when every number comes from the facts", async () => {
    const a = await svc(model("About 142 metres, give or take 6, so the 7i fits.")).handle(req);
    expect(a.body).toEqual({ text: "About 142 metres, give or take 6, so the 7i fits.", source: "model" });
  });

  it("@A53 an invented number falls back to fixed wording", async () => {
    const a = await svc(model("About 150 metres, take one more club.")).handle(req);
    expect(a.body).toMatchObject({ source: "fixed" });
    expect((a.body as { text: string }).text).toBe("142 metres, give or take 6. Try the 7i.");
  });

  it("@C6 a Competition request is refused before any model call", async () => {
    const seen: unknown[] = [];
    const a = await svc(model("x", seen)).handle(fixture("invalid/proxy-competition.json"));
    expect(a.status).toBe(400);
    expect(seen).toHaveLength(0);
  });

  it("@C5 only the allowlisted facts reach the model, and providers are asked not to keep them", async () => {
    const seen: Record<string, unknown>[] = [];
    await svc(model("142 metres.", seen as unknown[])).handle({ ...req, name: "Nahid", lat: 3.05 });
    expect(seen[0]!.provider).toEqual({ data_collection: "deny" });
    expect(JSON.stringify(seen[0])).not.toMatch(/Nahid|3\.05/);
  });

  it("@S09 the daily budget is kept and then fixed wording is used", async () => {
    const seen: unknown[] = [];
    const s = svc(model("142 metres.", seen), { dailyBudget: 2 });
    for (const d of [100, 101, 102, 103]) await s.handle({ ...req, facts: { ...req.facts, distance: d, plusMinus: undefined } });
    expect(seen).toHaveLength(2);
  });

  it("@S09 a repeat is answered from the cache", async () => {
    const seen: unknown[] = [];
    const s = svc(model("142 metres, give or take 6.", seen));
    await s.handle(req);
    expect((await s.handle(req)).body).toMatchObject({ source: "cache" });
    expect(seen).toHaveLength(1);
  });

  it("@S09 no key, a failed call or a slow model all give fixed wording", async () => {
    expect((await svc(model("x"), { apiKey: undefined }).handle(req)).body).toMatchObject({ source: "fixed" });
    expect((await svc(model(async () => new Response("no", { status: 429 }))).handle(req)).body).toMatchObject({ source: "fixed" });
    expect((await svc(model(async () => { throw new Error("timeout"); })).handle(req)).body).toMatchObject({ source: "fixed" });
    expect((await svc(model("x".repeat(300))).handle(req)).body).toMatchObject({ source: "fixed" });
  });

  it("@S05 fixed wording exists in Malay for every kind", () => {
    const f = { kind: "hazard_warning" as const, distance: 90, plusMinus: 5, poorGps: true };
    expect(fixed(f, "ms")).toBe("Awas bahaya. 90 meter, lebih kurang 5. Isyarat GPS lemah.");
    expect(fixed({ kind: "tee_insight", club: "Driver" }, "en")).toBe("Your most proven club here: Driver.");
    expect(allowedNumbers({ kind: "club_advice", club: "7i", distance: 142 })).toEqual([142, 7]);
    expect(prompt({ ...req, lang: "ms" }).system).toMatch(/Malay/);
  });
});

describe("wording endpoint", () => {
  it("@S09 rejects oversized and malformed bodies", async () => {
    expect((await POST(new Request("http://x/api/word", { method: "POST", body: "x".repeat(3000) }))).status).toBe(413);
    expect((await POST(new Request("http://x/api/word", { method: "POST", body: "{" }))).status).toBe(400);
  });

  it("@S09 without a key it still answers, with fixed wording", async () => {
    const r = await POST(new Request("http://x/api/word", { method: "POST", body: JSON.stringify(req) }));
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ source: "fixed" });
  });
});
