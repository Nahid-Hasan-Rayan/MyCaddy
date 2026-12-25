// NHR - Nahid Hasan Rayan
// selfTest.ts: the caddy plays a line, listens to itself and stops itself, so a deaf microphone or a voice that will not stop is found before a round or a demo
import { tidy } from "./assistant";
import type { Recognizer } from "./listen";

// NHR: one line for the ears and one long enough to be cut off; both are in the caddy's own recordings
export const HEAR = "Keep the good ones for the holes with no water.";
export const CUT = "Jack Nicklaus won eighteen majors, and Tiger Woods fifteen. People will argue about the best for ever, and that's half the fun.";

// NHR: one result, in words the golfer can act on
export interface Check {
  name: "Microphone" | "Hearing" | "Stopping";
  ok: boolean;
  say: string;
}
export interface TestParts {
  mic: Pick<Recognizer, "listen">;
  speak(text: string, done: () => void): void;
  stop(): void;
  wait(ms: number): Promise<void>;
}

// NHR: how many of the line's words came back
export function cameBack(line: string, heard: string): number {
  const h = new Set(tidy(heard).split(" "));
  const l = tidy(line).split(" ");
  return l.filter((w) => h.has(w)).length / l.length;
}

const mean = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : -12);
// NHR: the sound must fall by this much once the caddy was stopped; about 5 decibels (proposal)
const FALL = 1;

// NHR: the whole check, about ten seconds
export async function selfTest(o: TestParts): Promise<Check[]> {
  let open = false, words = "", now = "";
  let level: number[] = [];
  const close = o.mic.listen("en", [], {
    open: () => (open = true),
    level: (x) => level.push(x),
    heard: (h) => {
      now = h.alternatives[0] ?? "";
      if (h.final) (words += ` ${now}`), (now = "");
    },
    ended() {}, failed() {},
  }, { continuous: true, sure: true });
  try {
    for (let i = 0; i < 40 && !(open && level.length > 3); i++) await o.wait(250);
    const alive = level.some((x) => x > -8);
    if (!alive) return [{ name: "Microphone", ok: false, say: open ? "It is open but gives no sound. Close other apps that use it, and check Mic access in the phone's quick settings." : "It did not open. Close other apps that use it, then try again." }];
    const mic: Check = { name: "Microphone", ok: true, say: "Open, and sound is coming in." };
    const quiet = mean(level);
    level = [];
    await Promise.race([new Promise<void>((done) => o.speak(HEAR, done)), o.wait(9000)]);
    await o.wait(1500);
    const loud = Math.max(...level, -12);
    const share = cameBack(HEAR, `${words} ${now}`);
    const hear: Check = { name: "Hearing", ok: share >= 0.5, say: share >= 0.5 ? `Played a line and understood ${Math.round(share * 100)}% of it.` : loud < quiet + FALL ? "I could not hear my own voice. Turn the volume up, or disconnect Bluetooth." : `Heard the sound, but understood only ${Math.round(share * 100)}% of it. Turn the volume to about two thirds and try in a quieter place.` };
    let over = false;
    o.speak(CUT, () => (over = true));
    await o.wait(1200);
    level = [];
    await o.wait(1200);
    const during = mean(level);
    o.stop();
    await o.wait(500);
    level = [];
    await o.wait(1000);
    const after = mean(level);
    const stopped = over && (after <= during - FALL || during < quiet + FALL);
    return [mic, hear, { name: "Stopping", ok: stopped, say: stopped ? "It goes quiet as soon as it is told to stop." : "The sound went on after stop. Restart the app, and share the voice check." }];
  } finally {
    close();
  }
}
