// NHR - Nahid Hasan Rayan
// flight.ts: how a golf ball flies, step by step: gravity, drag, lift from spin, wind, and the bounce and roll at the end

// NHR: the ball as it leaves the face. Angles in degrees; direction and spin axis are positive to the right for every golfer
export interface Launch {
  speed: number;
  up: number;
  side: number;
  spin: number;
  axis: number;
}

// NHR: wind along the target line (positive helps) and across it (positive pushes right), in metres a second at 10 m height
export interface FlightWind {
  along: number;
  across: number;
}

// NHR: how hard the ground is
export type Ground = "soft" | "normal" | "firm";

// NHR: one moment of the flight: metres along the target line, up, and to the right
export interface FlightPoint {
  t: number;
  x: number;
  y: number;
  z: number;
  // NHR: speed in metres a second
  v: number;
}

// NHR: a whole shot
export interface Flight {
  points: FlightPoint[];
  carry: number;
  total: number;
  side: number;
  carrySide: number;
  height: number;
  land: number;
  time: number;
  // NHR: how far it bent away from the line it started on, measured where it landed
  curve: number;
}

const MASS = 0.04593;
const RADIUS = 0.02134;
const AREA = Math.PI * RADIUS * RADIUS;
const G = 9.81;
// NHR: air at 20 degrees near sea level
export const AIR = 1.204;
const RAD = Math.PI / 180;
// NHR: miles an hour to metres a second
export const MPH = 0.44704;

// NHR: drag and lift by how fast the surface spins compared with the ball's speed, as in the wind tunnel model of Smits and Smith (1994);
// NHR: their small term for speed is left out, because the averages gave no reason for it; the numbers were moved from theirs to fit the 12 PGA Tour averages only (tools/flight/fit.ts)
export interface Aero {
  drag: number;
  dragSpin: number;
  lift: number;
  liftPower: number;
}
// NHR: the numbers published by Smits and Smith, where the fit starts
export const TUNNEL: Aero = { drag: 0.24, dragSpin: 0.18, lift: 0.54, liftPower: 0.4 };
// NHR: fitted
export const AERO: Aero = { drag: 0.2243, dragSpin: 0.3123, lift: 0.4822, liftPower: 0.3977 };

// NHR: spin fades slowly; about 4% a second at 100 mph
const SPIN_FADE = 9.4e-4;

// NHR: wind is weaker near the ground
const windAt = (y: number) => (y < 0.3 ? 0.35 : Math.min(1.35, Math.pow(y / 10, 0.14)));

// NHR: flies the ball until it comes down, then lets it bounce and roll
export function fly(l: Launch, o: { wind?: FlightWind | null; ground?: Ground; aero?: Aero; air?: number; fall?: number; quick?: boolean } = {}): Flight {
  const a = o.aero ?? AERO;
  const air = o.air ?? AIR;
  const k = (0.5 * air * AREA) / MASS;
  let vx = l.speed * Math.cos(l.up * RAD) * Math.cos(l.side * RAD);
  let vy = l.speed * Math.sin(l.up * RAD);
  let vz = l.speed * Math.cos(l.up * RAD) * Math.sin(l.side * RAD);
  let w = (l.spin * 2 * Math.PI) / 60;
  // NHR: the axis the ball spins around: level is pure backspin, tilted to the right bends the ball right
  const d = l.side * RAD, tilt = l.axis * RAD;
  const ux = -Math.sin(d) * Math.cos(tilt), uy = -Math.sin(tilt), uz = Math.cos(d) * Math.cos(tilt);
  let x = 0, y = 0, z = 0, t = 0, top = 0;
  const points: FlightPoint[] = [{ t: 0, x: 0, y: 0, z: 0, v: l.speed }];
  const pull = (px: number, py: number, pz: number, h: number): [number, number, number] => {
    const g = o.wind ? windAt(h) : 0;
    const rx = px - (o.wind ? o.wind.along * g : 0), rz = pz - (o.wind ? o.wind.across * g : 0);
    const v = Math.hypot(rx, py, rz) || 1e-6;
    const s = (w * RADIUS) / v;
    const cd = a.drag + a.dragSpin * s;
    const cl = a.lift * Math.pow(s, a.liftPower);
    // NHR: lift points across both the flight and the spin axis
    return [
      -k * cd * v * rx + k * cl * v * (uy * rz - uz * py),
      -k * cd * v * py + k * cl * v * (uz * rx - ux * rz) - G,
      -k * cd * v * rz + k * cl * v * (ux * py - uy * rx),
    ];
  };
  // NHR: when only the end matters, longer steps are three times quicker and move the landing by less than half a metre
  const STEP = o.quick ? 0.03 : 0.01;
  const down = o.fall ?? 0;
  for (let n = 0; n < 2000; n++) {
    const [ax, ay, az] = pull(vx, vy, vz, y);
    const [bx, by, bz] = pull(vx + ax * STEP * 0.5, vy + ay * STEP * 0.5, vz + az * STEP * 0.5, y + vy * STEP * 0.5);
    const nx = x + (vx + ax * STEP * 0.5) * STEP, ny = y + (vy + ay * STEP * 0.5) * STEP, nz = z + (vz + az * STEP * 0.5) * STEP;
    w *= 1 - SPIN_FADE * Math.hypot(vx, vy, vz) * STEP;
    vx += bx * STEP;
    vy += by * STEP;
    vz += bz * STEP;
    if (ny <= -down && vy < 0) {
      const f = (y + down) / (y - ny || 1);
      x += (nx - x) * f;
      z += (nz - z) * f;
      t += STEP * f;
      y = -down;
      break;
    }
    x = nx;
    y = ny;
    z = nz;
    t += STEP;
    top = Math.max(top, y);
    if (!o.quick && n % 5 === 4) points.push({ t, x, y, z, v: Math.hypot(vx, vy, vz) });
  }
  points.push({ t, x, y, z, v: Math.hypot(vx, vy, vz) });
  const flat = Math.hypot(vx, vz);
  const land = Math.atan2(-vy, flat) / RAD;
  const carry = x, carrySide = z, time = t;
  const roll = rollOut(Math.hypot(flat, vy), land, (w * 60) / (2 * Math.PI), o.ground ?? "normal");
  const ex = flat ? vx / flat : 1, ez = flat ? vz / flat : 0;
  // NHR: the end is drawn as three small hops and a roll
  const HOPS: [share: number, up: number, till: number][] = [[0.34, 0.1, 0.62], [0.56, 0.035, 0.98], [1, 0, 2.3]];
  let from = 0, since = 0;
  if (!o.quick) for (const [share, up, till] of HOPS) {
    for (let i = 1; i <= 6; i++) {
      const s = i / 6, far = roll * (from + (share - from) * (up ? s : 1 - (1 - s) ** 2));
      points.push({ t: time + since + (till - since) * s, x: carry + ex * far, y: -down + Math.min(2.4, roll * up) * 4 * s * (1 - s), z: carrySide + ez * far, v: up ? 8 * (1 - share) : 5 * (1 - s) });
    }
    from = share;
    since = till;
  }
  return { points, carry, total: carry + ex * roll, side: carrySide + ez * roll, carrySide, height: top, land, time, curve: carrySide - Math.tan(l.side * RAD) * carry };
}

const HARD: Record<Ground, number> = { soft: 0.45, normal: 1, firm: 1.7 };
// NHR: bounce and roll in metres; a rough rule, set so that a tour drive rolls about 18 m on normal ground and a wedge about 2 (a proposal)
export function rollOut(speed: number, land: number, spin: number, ground: Ground): number {
  const along = speed * Math.cos(land * RAD);
  const bite = Math.max(0.12, 1 - spin / 9500);
  return Math.max(0, along * along * 0.036 * bite * HARD[ground]);
}
