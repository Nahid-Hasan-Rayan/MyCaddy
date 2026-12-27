// NHR - Nahid Hasan Rayan
// cutting.ts: decides whether the golfer really said "stop" while the caddy speaks. A doubtful one only holds the sentence for a moment, and it goes on when nothing confirms it
import { tidy } from "./assistant";
import { cutIn } from "./control";

// NHR: this sure by its sound alone, and it is taken at once
export const SURE_STOP = 0.9;
// NHR: the same for the name, said over the caddy's voice
export const SURE_NAME = 0.93;
// NHR: how long a doubtful "stop" holds the sentence, and how long a second one counts as saying it again
export const CONFIRM_MS = 1400;
export const TWICE_MS = 8000;
// NHR: what the speech engine writes for "stop" when the caddy was talking over it
const NEARLY = /\b(?:s?to+ps?|stop\w*|stuff\w*|st[uo]b\w*|stu|sto|op it|up it|shop|staff|stock)\b/;

// NHR: what to do now: end the sentence, end it as a pause, hold it and listen, or nothing
export type Cut = "stop" | "wait" | "hold" | null;

// NHR: one sentence of the caddy's; measured in a room full of other voices in docs/evidence/cutting-in.md
export class CutJudge {
  private held = -Infinity;
  // NHR: before is when the last doubtful "stop" was heard, which may have been in the part of the sentence before it was held
  constructor(private line: string, before = -Infinity) {
    this.held = before;
  }
  get last(): number {
    return this.held;
  }
  // NHR: the sound of "stop", with how sure the ears were
  sound(sure: number, now: number): Cut {
    if (sure >= SURE_STOP || now - this.held < TWICE_MS) return "stop";
    this.held = now;
    return "hold";
  }
  // NHR: words written down while the caddy spoke; alone they count only when they are nothing but the request
  words(text: string, now: number): Cut {
    const k = cutIn(text, this.line);
    const near = now - this.held;
    const n = tidy(text).split(" ").length;
    if (k && (n <= 3 || (near < TWICE_MS && n <= 6) || near < CONFIRM_MS)) return k;
    if (near < CONFIRM_MS + 600) {
      const own = ` ${tidy(this.line)} `, hit = NEARLY.exec(tidy(text))?.[0];
      if (hit && !own.includes(` ${hit} `)) return "stop";
    }
    return null;
  }
}
