// NHR - Nahid Hasan Rayan
// net.ts: the one place the app sends an HTTP request; https only, short timeout, no cookies
import type { Net } from "../core/wording";

// NHR: the free services the app may read from; any other address is refused
const RELAY = (require("../../../contracts/endpoints.json") as { relay: string }).relay.replace(/^wss:\/\//, "").split("/")[0]!;
const READ_HOSTS = [RELAY, "api.open-meteo.com", "en.wikipedia.org", "ms.wikipedia.org"];
const ABOUT = "MyCaddy (https://github.com/Nahid-Hasan-Rayan/MyCaddy)";

async function send(url: string, init: RequestInit, timeoutMs: number): Promise<unknown> {
  if (!url.startsWith("https://")) throw new Error("https only");
  // NHR: AbortController and a timer, because not every phone runtime has AbortSignal.timeout
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, credentials: "omit", signal: stop.signal });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// NHR: net
export const net: Net = {
  post: (url, body, timeoutMs) => send(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }, timeoutMs),
  async get(url, timeoutMs) {
    if (!READ_HOSTS.some((h) => url.startsWith(`https://${h}/`))) throw new Error("host not allowed");
    return send(url, { method: "GET", headers: { accept: "application/json", "user-agent": ABOUT, "api-user-agent": ABOUT } }, timeoutMs);
  },
};
