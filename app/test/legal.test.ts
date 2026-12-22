// NHR - Nahid Hasan Rayan
// legal.test.ts: terms, privacy notice, versioned acceptance and the rules receipt
import { describe, it, expect } from "vitest";
import { acceptNow, legalDoc, legalText, needsAcceptance, PRIVACY_VERSION, TERMS_VERSION } from "../src/core/legal";
import { readSettings } from "../src/core/settings";
import { receiptCounts, rulesReceipt } from "../src/core/receipt";
import type { LogLine } from "../src/core/outbox";

describe("terms and privacy notice", () => {
  it("@C5 a new golfer has accepted nothing and must accept", () => {
    const s = readSettings({});
    expect(s.legal).toEqual({ terms: null, privacy: null, at: null });
    expect(needsAcceptance(s.legal)).toBe(true);
  });
  it("@C5 accepting records both versions and the time", () => {
    const a = acceptNow(1000);
    expect(a).toEqual({ terms: TERMS_VERSION, privacy: PRIVACY_VERSION, at: 1000 });
    expect(needsAcceptance(a)).toBe(false);
  });
  it("@C5 an older accepted version asks again", () => {
    expect(needsAcceptance({ terms: "2020-01-01", privacy: PRIVACY_VERSION, at: 1 })).toBe(true);
    expect(needsAcceptance({ terms: TERMS_VERSION, privacy: "2020-01-01", at: 1 })).toBe(true);
  });
  it("@C5 an older stored settings record without the field still loads", () => {
    const s = readSettings({ onboarded: true, caddyName: "Bayu" });
    expect(s.onboarded).toBe(true);
    expect(needsAcceptance(s.legal)).toBe(true);
  });
  it("@C5 both documents exist in English and Malay with the same sections", () => {
    for (const k of ["terms", "privacy"] as const) {
      const en = legalDoc(k, "en");
      const ms = legalDoc(k, "ms");
      expect(en.sections.length).toBe(ms.sections.length);
      expect(en.version).toBe(ms.version);
      en.sections.forEach((x, i) => expect(ms.sections[i]!.p.length).toBe(x.p.length));
    }
  });
  it("@C5 the privacy notice names the law, sensitive data, children, transfers, rights and contact", () => {
    const t = legalText("privacy", "en");
    for (const w of ["section 7", "biometric", "under 18", "outside Malaysia", "72 hours", "Export my data", "Commissioner", "github.com"]) expect(t).toContain(w);
    const m = legalText("privacy", "ms");
    for (const w of ["seksyen 7", "biometrik", "18 tahun", "luar Malaysia", "72 jam"]) expect(m).toContain(w);
  });
  it("@C5 the terms keep consumer rights and Malaysian law, and defer to the siren", () => {
    const t = legalText("terms", "en");
    for (const w of ["Consumer Protection Act 1999", "laws of Malaysia", "Tribunal for Consumer Claims", "MetMalaysia", "Rule 4.3a", "death or personal injury"]) expect(t).toContain(w);
  });
  it("@C5 the maker is named and no tool or model is named anywhere", () => {
    const all = (["terms", "privacy"] as const).flatMap((k) => (["en", "ms"] as const).map((l) => legalText(k, l))).join("\n");
    expect(all).toContain("Nahid Hasan Rayan (NHR)");
    expect(all).not.toMatch(/claude|anthropic|chatgpt|openai|gemini|copilot/i);
  });
});

describe("rules receipt", () => {
  const log: LogLine[] = [
    { ts: 50, type: "club_advice", mode: "play", result: "sent", why: "" },
    { ts: 200, type: "distance", mode: "competition", result: "sent", why: "" },
    { ts: 210, type: "club_advice", mode: "competition", result: "blocked", why: "" },
    { ts: 220, type: "hazard_warning", mode: "competition", result: "blocked", why: "" },
    { ts: 230, type: "tee_insight", mode: "competition", result: "blocked", why: "" },
    { ts: 240, type: "pace", mode: "competition", result: "held", why: "" },
  ];
  it("@C6 counts only decisions made since the round started", () => {
    const c = receiptCounts(log, 100);
    expect(c).toEqual({ sent: 1, blocked: 3, held: 1, guarded: 0, blockedTypes: ["club_advice", "hazard_warning", "tee_insight"], modes: ["competition"] });
  });
  it("@C6 the receipt states the setting, the counts and its own limits", () => {
    const r = rulesReceipt(log, { course: "Bukit Jalil", startedAt: 100, mode: "competition", distanceAllowed: true, version: "0.11.0", now: 86_400_000 });
    expect(r).toContain("Competition: distance only (Rule 4.3a)");
    expect(r).toContain("Held back by the rules gate: 3 (club_advice, hazard_warning, tee_insight)");
    expect(r).toContain("not a certification");
    expect(r).toContain("Nahid Hasan Rayan (NHR)");
  });
  it("@C6 devices banned is reported as scoring only", () => {
    const r = rulesReceipt([], { course: "X", startedAt: 0, mode: "competition", distanceAllowed: false, version: "0.11.0", now: 0 });
    expect(r).toContain("scoring only");
    expect(r).toContain("Messages given: 0");
  });
});
