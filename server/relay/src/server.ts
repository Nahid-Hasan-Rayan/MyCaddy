// NHR - Nahid Hasan Rayan
// server.ts: http and websocket wrapper around the relay
import { createServer, type IncomingMessage } from "node:http";
import { randomBytes } from "node:crypto";
import { WebSocketServer, type WebSocket } from "ws";
import { parseClient } from "../../../contracts/src";
import { Relay } from "./relay";

// NHR: start options type
export interface StartOptions {
  port?: number;
  secret: string;
  publicUrl?: string;
  now?: () => number;
  allowedOrigins?: string[];
  maxPerAddress?: number;
  maxConnections?: number;
  bindTimeoutMs?: number;
}

const BURST = 30;
const REFILL = 2;
// NHR: max message
export const MAX_MESSAGE = 64 * 1024;
// NHR: how often one address may read the lobby board in a minute; the app asks four times
export const BOARD_PER_MINUTE = 60;

// NHR: client address for rate limits; only the entry added by our own proxy is trusted,
// because anything to its left was written by the client and can be spoofed
export function addressOf(req: Pick<IncomingMessage, "headers" | "socket">, trustedHops = 1): string {
  const fwd = req.headers["x-forwarded-for"];
  const list = (Array.isArray(fwd) ? fwd.join(",") : fwd ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const pick = trustedHops > 0 && list.length >= trustedHops ? list[list.length - trustedHops] : undefined;
  return pick || req.socket.remoteAddress || "unknown";
}

// NHR: start relay
export async function startRelay(opt: StartOptions) {
  const started = Date.now();
  const server = { originDenied: 0, limitRefused: 0, floods: 0, bindTimeouts: 0, oversize: 0 };
  const perAddress = new Map<string, number>();
  // NHR: React Native on Android sends the relay's own https address as Origin, so that one is always allowed
  const own = opt.publicUrl ? new URL(opt.publicUrl).origin : null;
  const allowed = [...(opt.allowedOrigins ?? []), ...(own ? [own] : [])];
  const maxPer = opt.maxPerAddress ?? 20;
  const maxAll = opt.maxConnections ?? 2000;
  let open = 0;
  let relayRef: Relay | undefined;
  const reads = new Map<string, { n: number; since: number }>();
  const mayRead = (address: string) => {
    const t = Date.now();
    if (reads.size > 5000) for (const [a, r] of reads) if (t - r.since > 60_000) reads.delete(a);
    const r = reads.get(address);
    if (!r || t - r.since > 60_000) {
      reads.set(address, { n: 1, since: t });
      return true;
    }
    return ++r.n <= BOARD_PER_MINUTE;
  };
  const http = createServer((req, res) => {
    const url = (req.url ?? "").split("?");
    if (req.method === "GET" && url[0] === "/board") {
      if (!mayRead(addressOf(req))) return void res.writeHead(429).end();
      const course = /^course=([a-z0-9-]{1,40})$/.exec(url[1] ?? "")?.[1];
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" });
      return void res.end(JSON.stringify(relayRef?.board(course) ?? { playing: 0, ready: 0, open: [] }));
    }
    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, uptime: Math.round((Date.now() - started) / 1000), ...relayRef?.stats(), ...server }));
    } else if (req.url?.startsWith("/join/")) {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("Open MyCaddy to join this lobby.");
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  const wss = new WebSocketServer({
    server: http,
    maxPayload: MAX_MESSAGE,
    verifyClient: (info, done) => {
      const origin = info.origin || info.req.headers.origin;
      if (origin && !allowed.includes(origin)) {
        server.originDenied++;
        return done(false, 403, "origin not allowed");
      }
      if (open >= maxAll || (perAddress.get(addressOf(info.req)) ?? 0) >= maxPer) {
        server.limitRefused++;
        return done(false, 429, "too many connections");
      }
      done(true);
    },
  });
  await new Promise<void>((ok) => http.listen(opt.port ?? 0, ok));
  const port = (http.address() as { port: number }).port;
  const relay = new Relay({ secret: opt.secret, publicUrl: opt.publicUrl ?? `http://localhost:${port}`, now: opt.now });
  relayRef = relay;

  const alive = new WeakMap<WebSocket, boolean>();
  wss.on("connection", (ws, req) => {
    const conn = {
      id: randomBytes(6).toString("hex"),
      address: addressOf(req),
      send: (m: unknown) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m)),
    };
    alive.set(ws, true);
    open++;
    perAddress.set(conn.address, (perAddress.get(conn.address) ?? 0) + 1);
    const bind = setTimeout(() => {
      if (!relay.isBound(conn.id)) {
        server.bindTimeouts++;
        ws.terminate();
      }
    }, opt.bindTimeoutMs ?? 10_000);
    bind.unref();
    let tokens = BURST;
    let stamp = Date.now();
    let refused = 0;
    ws.on("pong", () => alive.set(ws, true));
    ws.on("message", (raw) => {
      const t = Date.now();
      tokens = Math.min(BURST, tokens + ((t - stamp) / 1000) * REFILL);
      stamp = t;
      if (tokens < 1) {
        conn.send({ t: "error", code: "RATE" });
        if (++refused > 20) {
          server.floods++;
          ws.terminate();
        }
        return;
      }
      tokens -= 1;
      const r = parseClient(raw.toString());
      if (!r.ok) return conn.send({ t: "error", code: "BAD" });
      try {
        relay.handle(conn as never, r.msg);
      } catch {
        conn.send({ t: "error", code: "BAD" });
      }
    });
    ws.on("close", () => {
      clearTimeout(bind);
      open--;
      const left = (perAddress.get(conn.address) ?? 1) - 1;
      if (left <= 0) perAddress.delete(conn.address);
      else perAddress.set(conn.address, left);
      relay.close(conn as never);
    });
    ws.on("error", (err: Error & { code?: string }) => {
      if (err.code === "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH") server.oversize++;
      if (ws.readyState === ws.OPEN) ws.terminate();
    });
  });

  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (alive.get(ws) === false) ws.terminate();
      else {
        alive.set(ws, false);
        ws.ping();
      }
    }
  }, 25_000);
  const sweep = setInterval(() => relay.sweep(), 30_000);
  beat.unref();
  sweep.unref();

  return {
    port,
    url: `ws://localhost:${port}`,
    relay,
    close: () =>
      new Promise<void>((ok) => {
        clearInterval(beat);
        clearInterval(sweep);
        for (const ws of wss.clients) ws.terminate();
        wss.close(() => http.close(() => ok()));
      }),
  };
}
