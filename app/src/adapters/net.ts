// NHR - Nahid Hasan Rayan
// net.ts: the one place the app sends an HTTP request; https only, short timeout, no cookies
import type { Net } from "../core/wording";

// NHR: net
export const net: Net = {
  async post(url, body, timeoutMs) {
    if (!url.startsWith("https://")) throw new Error("https only");
    // NHR: AbortController and a timer, because not every phone runtime has AbortSignal.timeout
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        credentials: "omit",
        signal: stop.signal,
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  },
};
