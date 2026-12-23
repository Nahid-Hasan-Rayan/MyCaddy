// NHR - Nahid Hasan Rayan
// smooth.ts: notices when the app stands still, and what was being done, so a slow phone can be explained with facts
export interface Pause {
  at: number;
  ms: number;
  page: string;
  doing: string;
}

// NHR: a beat this late is a pause the golfer can feel
export const FELT_MS = 300;
// NHR: how often the watch looks
export const BEAT_MS = 250;
const KEEP = 30;

// NHR: compares when each beat came with when it was due; kept in memory only, and sent nowhere
export class Smooth {
  pauses: Pause[] = [];
  page = "Start";
  doing = "opening the app";
  readyMs = 0;
  beats = 0;
  private due = 0;

  // NHR: the last thing tapped or asked for, in the app's own words, never the golfer's
  note(doing: string): void {
    this.doing = doing.slice(0, 32);
  }

  // NHR: a rest, such as the app going to the background, is not a pause
  rest(): void {
    this.due = 0;
  }

  beat(now: number): void {
    if (this.due) {
      this.beats++;
      const late = now - this.due;
      if (late >= FELT_MS) this.pauses = [...this.pauses, { at: now, ms: Math.round(late), page: this.page, doing: this.doing }].slice(-KEEP);
    }
    this.due = now + BEAT_MS;
  }

  // NHR: in plain words, longest first
  report(version: string, phone: string): string {
    const l = [...this.pauses].sort((a, b) => b.ms - a.ms).slice(0, 10);
    return [`MyCaddy ${version} speed check`, phone, `Ready in ${(this.readyMs / 1000).toFixed(1)} s, watched for ${Math.round((this.beats * BEAT_MS) / 1000)} s`, l.length ? `${this.pauses.length} ${this.pauses.length === 1 ? "pause" : "pauses"} longer than ${FELT_MS / 1000} s` : "No pauses you would feel", ...l.map((p) => `${(p.ms / 1000).toFixed(1)} s on ${p.page}, after ${p.doing}`)].join("\n");
  }
}

// NHR: one watch for the whole app
export const smooth = new Smooth();
