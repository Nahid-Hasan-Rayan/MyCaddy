// NHR - Nahid Hasan Rayan
// fieldGps.ts: a GPS that reports where a real walk would put you on the hole, for demos away from the course
import { FieldWalk, type WalkSource, type WalkStatus } from "../core/fieldWalk";
import { fromMeters, type LatLng } from "../engine";
import type { Compass, Fix, Gps, Steps } from "../ports";

// NHR: field gps
export class FieldGps implements Gps {
  readonly walk = new FieldWalk();
  source: WalkSource = "steps";
  trees = false;
  auto = false;
  stepsOk: boolean | null = null;
  compassOk: boolean | null = null;
  private t = 0;
  private emit: (() => void) | null = null;
  // NHR: told when the golfer turns, so the arrow on the map follows without waiting for the next second
  onTurn: (() => void) | null = null;

  constructor(private real: Gps, private steps?: Steps, private compass?: Compass) {}

  setHole(line: LatLng[]) {
    this.walk.setHole(line);
  }

  // NHR: report the position now, so a control answers at once and not at the next second
  poke() {
    this.emit?.();
  }

  status(): WalkStatus {
    return this.walk.status(this.source);
  }

  // NHR: the arrow point ahead of the golfer, or null when nothing is steering
  facing() {
    return this.walk.facing(this.source);
  }

  async permission() {
    // NHR: a simulated position never waits for a sensor or for an answer to a question of the phone's; they join in when they are ready
    return this.source === "gps" ? this.real.permission() : true;
  }

  // NHR: steps and buttons report once a second; GPS reports whenever the phone has a new fix
  private turnedAt = 0;

  watch(onFix: (f: Fix) => void, failed?: () => void): () => void {
    const stops: (() => void)[] = [];
    let over = false;
    stops.push(() => void (over = true));
    const steer = () => this.compass && stops.push(this.compass.watch((deg) => {
      this.walk.onHeading(deg);
      const now = Date.now();
      if (now - this.turnedAt < 250) return;
      this.turnedAt = now;
      this.onTurn?.();
    }));
    // NHR: one question at a time, as the phone shows only one
    void (async () => {
      this.compassOk ??= this.compass ? await this.compass.available().catch(() => false) : false;
      if (!over && this.compassOk) steer();
      if (this.source === "gps") return;
      this.stepsOk ??= this.steps ? await this.steps.available().catch(() => false) : false;
      if (!over && this.steps && this.stepsOk) stops.push(this.steps.watch((n) => this.walk.onSteps(n)));
    })();
    if (this.source === "gps") {
      stops.push(this.real.watch((f) => {
        this.walk.onFix(f);
        const at = this.walk.position("gps");
        onFix({ ...at, radius68: f.radius68, ts: f.ts });
      }, failed));
    } else {
      this.emit = () => {
        this.t++;
        const r = this.trees ? 12 : 4;
        const at = this.walk.position(this.source);
        // NHR: a little wobble, so the averaging and the give-or-take behave as they do outdoors
        const p = fromMeters(at, Math.sin(this.t * 1.7) * r * 0.3, Math.cos(this.t * 1.3) * r * 0.3);
        onFix({ ...p, radius68: r, ts: Date.now() });
      };
      const id = setInterval(() => {
        if (this.auto) this.walk.nudge(1);
        this.emit?.();
      }, 1000);
      this.emit();
      stops.push(() => {
        clearInterval(id);
        this.emit = null;
      });
    }
    return () => stops.forEach((s) => s());
  }
}
