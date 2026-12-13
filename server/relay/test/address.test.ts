// NHR - Nahid Hasan Rayan
// address.test.ts: a client cannot pick its own rate-limit address
import { describe, it, expect } from "vitest";
import { addressOf } from "../src/server";

const req = (xff: string | string[] | undefined, remote = "10.0.0.9") => ({ headers: xff === undefined ? {} : { "x-forwarded-for": xff }, socket: { remoteAddress: remote } }) as never;

describe("client address", () => {
  it("@R1 a spoofed left-hand entry is ignored", () => expect(addressOf(req("1.1.1.1, 203.0.113.7"))).toBe("203.0.113.7"));
  it("@R1 a single proxy entry is used", () => expect(addressOf(req("203.0.113.7"))).toBe("203.0.113.7"));
  it("@R1 repeated headers are joined in order", () => expect(addressOf(req(["1.1.1.1", "203.0.113.7"]))).toBe("203.0.113.7"));
  it("@R1 no header falls back to the socket", () => expect(addressOf(req(undefined))).toBe("10.0.0.9"));
  it("@R1 zero trusted hops ignores the header", () => expect(addressOf(req("1.1.1.1"), 0)).toBe("10.0.0.9"));
});
