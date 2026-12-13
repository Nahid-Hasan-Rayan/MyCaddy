// NHR - Nahid Hasan Rayan
// oversize.ts: shows what a client sees after sending one oversize frame, and whether the relay counted it
import WebSocket from "ws";

const [url, sizeArg, waitArg] = process.argv.slice(2);
if (!url) {
  console.error("usage: npx tsx tools/quality/oversize.ts wss://your-relay [bytes] [wait ms]");
  process.exit(2);
}
const size = Number(sizeArg ?? 70 * 1024);
const wait = Number(waitArg ?? 10_000);
const healthUrl = url.replace(/^ws/, "http").replace(/\/$/, "") + "/health";

async function oversize(): Promise<number | string> {
  try {
    const j: any = await (await fetch(healthUrl, { signal: AbortSignal.timeout(5000) })).json();
    return j.oversize ?? "not reported";
  } catch {
    return "health unreachable";
  }
}

const t0 = Date.now();
const log = (what: string) => console.log(`${String(Date.now() - t0).padStart(6)} ms  ${what}`);

const before = await oversize();
log(`oversize counter before: ${before}`);
const ws = new WebSocket(url);
ws.on("error", (e) => log(`error ${e.message}`));
ws.on("message", (d) => log(`message ${d.toString().slice(0, 80)}`));
ws.on("close", (code) => log(`close ${code}`));
try {
  await new Promise<void>((ok, bad) => {
    ws.once("open", () => ok());
    ws.once("error", bad);
  });
} catch {
  console.log("could not connect");
  process.exit(1);
}
log("open");
ws.send("x".repeat(size), (err) => log(err ? `send failed ${err.message}` : `sent ${size} bytes`));
await new Promise((r) => setTimeout(r, wait));
log(`state after ${wait} ms: ${["connecting", "open", "closing", "closed"][ws.readyState]}`);
const after = await oversize();
log(`oversize counter after: ${after}`);
ws.terminate();
console.log(
  typeof before === "number" && typeof after === "number"
    ? after > before
      ? "The relay saw the frame and counted it."
      : "The relay did not count the frame."
    : "Counter not available on this relay."
);
process.exit(0);
