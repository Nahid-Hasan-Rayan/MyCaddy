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

  constructor(private real: Gps, private steps?: Steps, private compass?: Compass) {}

  setHole(line: LatLng[]) {
    this.walk.setHole(line);
  }

  status(): WalkStatus {
    return this.walk.status(this.source);
  }

  // NHR: the arrow point ahead of the golfer, or null when nothing is steering
  facing() {
    return this.walk.facing(this.source);
  }

  async permission() {
    if (this.compass) this.compassOk = await this.compass.available().catch(() => false);
    if (this.source === "gps") return this.real.permission();
    if (this.steps) this.stepsOk = await this.steps.available().catch(() => false);
    return true;
  }

  // NHR: steps and buttons report once a second; GPS reports whenever the phone has a new fix
  watch(onFix: (f: Fix) => void): () => void {
    const stops: (() => void)[] = [];
    if (this.compass && this.compassOk) stops.push(this.compass.watch((deg) => this.walk.onHeading(deg)));
    if (this.source === "gps") {
      stops.push(this.real.watch((f) => {
        this.walk.onFix(f);
        const at = this.walk.position("gps");
        onFix({ ...at, radius68: f.radius68, ts: f.ts });
      }));
    } else {
      if (this.steps && this.stepsOk) stops.push(this.steps.watch((n) => this.walk.onSteps(n)));
      const id = setInterval(() => {
        this.t++;
        if (this.auto) this.walk.nudge(1);
        const r = this.trees ? 12 : 4;
        const at = this.walk.position(this.source);
        // NHR: a little wobble, so the averaging and the give-or-take behave as they do outdoors
        const p = fromMeters(at, Math.sin(this.t * 1.7) * r * 0.3, Math.cos(this.t * 1.3) * r * 0.3);
        onFix({ ...p, radius68: r, ts: Date.now() });
      }, 1000);
      stops.push(() => clearInterval(id));
    }
    return () => stops.forEach((s) => s());
  }
}
