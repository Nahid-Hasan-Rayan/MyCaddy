// NHR - Nahid Hasan Rayan
// lab.ts: the words and questions of the Shot Lab: what a swing did, why, what to change, and which flight to show next
import { hit, launch, nextCause, PURE, shapeOf, sizeFor, type Cause, type ClubSwing, type Delivery, type Fix, type Flight, type Ground, type Lie, type Rng, type Shape, type Skills } from "../engine";

// NHR: hand type; 1 for right-handed, -1 for left-handed
export type Hand = 1 | -1;

// NHR: swings to try with one tap, from the golfer's point of view
export const PRESETS: { id: string; name: string; d: Partial<Delivery> }[] = [
  { id: "pure", name: "Perfect", d: {} },
  { id: "slice", name: "Slice", d: { face: 2, path: -5 } },
  { id: "hook", name: "Hook", d: { face: -2, path: 5 } },
  { id: "fade", name: "Fade", d: { face: -1, path: -2.5 } },
  { id: "draw", name: "Draw", d: { face: 1, path: 2.5 } },
  { id: "push", name: "Push", d: { face: 4, path: 4 } },
  { id: "pull", name: "Pull", d: { face: -4, path: -4 } },
  { id: "thin", name: "Thin", d: { low: 12 } },
  { id: "heavy", name: "Heavy", d: { low: -14 } },
  { id: "toe", name: "Off the toe", d: { toe: 16 } },
];

// NHR: a swing described for any golfer, turned into degrees to the right of the target
export const forHand = (d: Partial<Delivery>, hand: Hand): Delivery => ({ ...PURE, ...d, face: (d.face ?? 0) * hand, path: (d.path ?? 0) * hand });

const NAMES: Record<Shape, string> = { straight: "Straight", draw: "Draw", fade: "Fade", hook: "Hook", slice: "Slice", push: "Push", pull: "Pull" };

// NHR: one shot in words
export interface Reading {
  shape: Shape;
  name: string;
  start: number;
  bend: number;
  // NHR: metres longer or shorter than the golfer's own perfect shot
  lost: number;
  why: string;
  fix: string;
}

const way = (x: number) => (x > 0 ? "right" : "left");
const deg = (x: number) => `${Math.abs(x).toFixed(Math.abs(x) < 10 && Math.abs(x % 1) > 0.05 ? 1 : 0)}°`;

// NHR: says what the ball did, why, and the one thing to change; the biggest cause speaks, never a list
export function readShot(swing: ClubSwing, d: Delivery, f: Flight, pure: Flight, hand: Hand = 1): Reading {
  const start = launch(swing, d, hand).side;
  const shape = shapeOf(f, start, hand);
  const open = (d.face - d.path) * hand;
  const lost = Math.round(f.total - pure.total);
  const base = { shape, name: NAMES[shape], start, bend: f.curve, lost };
  const off = Math.hypot(d.toe, d.low);
  if (off >= 9 && Math.abs(open) < 3) {
    const where = Math.abs(d.toe) > Math.abs(d.low) ? (d.toe > 0 ? "towards the toe" : "towards the heel") : d.low > 0 ? "low on the face" : "after the ground";
    const name = where === "low on the face" ? "Thin" : where === "after the ground" ? "Heavy" : where === "towards the toe" ? "Off the toe" : "Off the heel";
    const why = where === "after the ground" ? "The club met the ground first, so it reached the ball slower." : `The ball was struck ${where}, so less of the club's speed reached it${Math.abs(f.curve) > 4 && d.toe ? `, and the face twisted and bent it ${way(f.curve)}` : ""}.`;
    const fix = where === "after the ground" ? "Let the lowest point of the swing come after the ball: weight on the front foot at impact." : where === "low on the face" ? "Keep your chest height through the ball. Do not lift to help it up; the loft does that." : `Stand a little ${d.toe > 0 ? "closer" : "further away"}, and strike the middle at half speed first.`;
    return { ...base, name, why, fix };
  }
  if (shape === "straight") return { ...base, why: "The face, the path and the middle of the club all agreed.", fix: "Nothing to fix. Remember how this one felt." };
  if (shape === "push" || shape === "pull") return { ...base, why: `The face and the path both pointed ${deg((d.face + d.path) / 2)} ${way(d.face + d.path)}, so the ball went straight, but not at the target.`, fix: "Check where your feet and shoulders aim before you check your swing." };
  const why = `The face was ${deg(open)} ${open > 0 ? "open" : "closed"} to the path. The ball started ${deg(start)} ${way(start)}, close to where the face pointed, and bent ${way(f.curve)}, away from the path.`;
  const faceMore = Math.abs(d.face) >= Math.abs(d.path) * 0.6;
  const fix = shape === "draw" || shape === "fade" ? "A useful shape. Aim so that it bends back to the target." : faceMore ? `Square the face first: it decides most of the start line and half of the bend. Try a slightly ${open > 0 ? "stronger" : "weaker"} grip.` : `Swing more ${open > 0 ? "from in to out" : "from out to in"}. Put a headcover just ${open > 0 ? "outside" : "inside"} the ball and miss it.`;
  return { ...base, why, fix };
}

// NHR: how to hit this club well: four things in the order they happen; angles are the averages of tour players at this golfer's speed
export function howTo(s: ClubSwing): { step: string; text: string }[] {
  const a = Math.round(Math.abs(s.attack));
  const up = s.attack > 0.5, level = Math.abs(s.attack) <= 0.5;
  const driver = s.club === "Driver", wood = s.club === "3-wood" || s.club === "Hybrid", wedge = s.club === "PW" || s.club === "SW" || s.club === "9-iron";
  return [
    { step: "Set up", text: driver ? "Ball level with your front heel, half of it above the club. A touch more weight on the back foot." : wood ? "Ball two widths inside your front heel. Stand tall." : wedge ? "Ball in the middle of your feet. Feet closer together, a little more weight in front." : "Ball just ahead of the middle of your feet. Hands level with the ball." },
    { step: "Swing", text: driver ? "Turn fully, start down with the hips, and keep the grip light. Speed comes last, not first." : wedge ? "Three quarters is enough. Length controls the distance, not effort." : "Turn, shift to the front foot, then let the arms follow." },
    { step: "Strike", text: up ? `Catch it ${a} degree${a === 1 ? "" : "s"} on the way up, in the middle of the face.` : level ? "Sweep it off the top of the grass, in the middle of the face." : `Hit down about ${a} degree${a === 1 ? "" : "s"}: ball first, then the grass.` },
    { step: "Face", text: "Face and path both at the target. Two degrees between them already bends the ball." },
  ];
}

// NHR: what a fix is called, and the drill for it
export const FIXES: Record<Fix, { name: string; text: string }> = {
  aim: { name: "Straighten your usual miss", text: "Put a club on the ground along your toes, pointing at the target. Ten balls, and check it before each one." },
  face: { name: "Face control", text: "Two tees just wider than the club head, a gate one metre in front of the ball. Hit through it at half speed." },
  speed: { name: "The same speed and strike", text: "Three balls at 60%, three at 80%, then three normal ones. Listen for the same sound." },
};

// NHR: the causes in plain words
export const CAUSE_TEXT: Record<Cause, string> = { face_open: "Open face", face_closed: "Closed face", path_right: "Swing from in to out", path_left: "Swing from out to in", toe: "Struck off the toe", heel: "Struck off the heel", thin: "Struck thin", heavy: "Struck heavy" };
const TIP: Record<Cause, string> = {
  face_open: "It started on the open side and kept bending that way. The start line shows the face.",
  face_closed: "It started on the closed side and kept bending that way. The start line shows the face.",
  path_right: "It started almost straight and still bent. The face was square, so the path did it.",
  path_left: "It started almost straight and still bent. The face was square, so the path did it.",
  toe: "Shorter than usual, with a bend back. Off the toe the face twists and spins the ball the other way.",
  heel: "Shorter than usual, bending the slice way without starting there. Off the heel the twist spins it that way.",
  thin: "Low all the way and it ran on. The strike was low on the face.",
  heavy: "The shape was fine but it came down early. The ground took the speed.",
};
const HOW: Record<Cause, Partial<Delivery>> = { face_open: { face: 4 }, face_closed: { face: -4 }, path_right: { path: 5 }, path_left: { path: -5 }, toe: { toe: 15 }, heel: { toe: -15 }, thin: { low: 12 }, heavy: { low: -13 } };

// NHR: one question: a flight, four causes and the right one
export interface Question {
  cause: Cause;
  club: string;
  delivery: Delivery;
  options: Cause[];
  tip: string;
}

// NHR: builds the next question; the tutor picks the cause and how plain it is, and the wrong answers are the ones most easily confused with it
export function nextQuestion(skills: Skills, now: number, rng: Rng, last: Cause | null, hand: Hand = 1): Question {
  const cause = nextCause(skills, now, rng, last);
  const size = sizeFor(skills[cause], now);
  const part = HOW[cause];
  const d = Object.fromEntries(Object.entries(part).map(([k, v]) => [k, v * (k === "face" || k === "path" ? size : 0.75 + size * 0.25)])) as Partial<Delivery>;
  const near: Record<Cause, Cause[]> = {
    face_open: ["path_left", "face_closed", "heel"], face_closed: ["path_right", "face_open", "toe"], path_right: ["face_closed", "path_left", "toe"], path_left: ["face_open", "path_right", "heel"],
    toe: ["face_closed", "heavy", "heel"], heel: ["path_left", "face_open", "toe"], thin: ["heavy", "face_closed", "path_right"], heavy: ["thin", "path_left", "toe"],
  };
  const options = [cause, ...near[cause]].map((c) => ({ c, r: rng() })).sort((a, b) => a.r - b.r).map((x) => x.c);
  return { cause, club: cause === "thin" || cause === "heavy" ? "7-iron" : "Driver", delivery: forHand(d, hand), options, tip: TIP[cause] };
}

// NHR: what the golfer can see and measure in a flight, without the cause
export function clues(f: Flight, start: number, pure: Flight, show: (m: number) => number, unit: string): string {
  const s = Math.abs(start) < 0.6 ? "Started straight" : `Started ${deg(start)} ${way(start)}`;
  const b = Math.abs(f.curve) < 2 ? "did not bend" : `bent ${show(Math.abs(f.curve))} ${unit} ${way(f.curve)}`;
  const l = Math.round(show(Math.abs(f.total - pure.total)));
  return `${s}, ${b}, ${l < 3 ? "full distance" : `${l} ${unit} ${f.total < pure.total ? "short" : "long"}`}, ${show(f.height)} ${unit} high.`;
}

// NHR: the day in the lab: wind in metres a second (along helps, across pushes right), temperature, ground and lie
export interface Day {
  along: number;
  across: number;
  temperature: number;
  ground: Ground;
  lie: Lie;
}
// NHR: a calm day on a good lie, on which the golfer's own numbers are true
export const CALM: Day = { along: 0, across: 0, temperature: 20, ground: "normal", lie: "clean" };

// NHR: flies a swing in the lab
export const labShot = (s: ClubSwing, d: Delivery, hand: Hand, day: Day = CALM): Flight => hit(s, d, { right: hand, wind: day.along || day.across ? { along: day.along, across: day.across } : null, temperature: day.temperature, ground: day.ground, lie: day.lie });

// NHR: what one more degree of face, one more of path, and a millimetre to the toe would do to this very swing, in metres to the right at the end
export function pricePerDegree(s: ClubSwing, d: Delivery, hand: Hand, day: Day = CALM): { face: number; path: number } {
  const at = (x: Partial<Delivery>) => labShot(s, { ...d, ...x }, hand, day).side;
  return { face: (at({ face: d.face + 0.5 }) - at({ face: d.face - 0.5 })), path: at({ path: d.path + 0.5 }) - at({ path: d.path - 0.5 }) };
}

// NHR: how the day changed the shot, in one line, against the same swing on a calm day
export function dayText(f: Flight, calm: Flight, show: (m: number) => number, unit: string): string {
  const long = f.total - calm.total, wide = f.side - calm.side;
  const a = Math.abs(long) < 1.5 ? "" : `${show(Math.abs(long))} ${unit} ${long > 0 ? "longer" : "shorter"}`;
  const b = Math.abs(wide) < 1.5 ? "" : `${show(Math.abs(wide))} ${unit} further ${way(wide)}`;
  return a || b ? `Today makes this swing ${[a, b].filter(Boolean).join(" and ")}.` : "Today changes this swing very little.";
}

// NHR: one moment of the swing: seconds from the start, and the turn of the arms and of the club at the wrists in degrees, seen from the front
export interface Pose {
  t: number;
  arms: number;
  wrists: number;
  shift: number;
}
// NHR: the swing at tour tempo: three parts back to one part down, impact when arms and club are in line again. The angles are an illustration
export const SWING: Pose[] = [
  { t: 0, arms: -3, wrists: 0, shift: 0 }, { t: 0.18, arms: -3, wrists: 0, shift: 0 }, { t: 0.4, arms: 42, wrists: 18, shift: -3 }, { t: 0.62, arms: 100, wrists: 72, shift: -5 }, { t: 0.84, arms: 146, wrists: 92, shift: -4 }, { t: 0.93, arms: 152, wrists: 95, shift: -1 },
  { t: 1.02, arms: 128, wrists: 98, shift: 4 }, { t: 1.09, arms: 74, wrists: 90, shift: 7 }, { t: 1.14, arms: 34, wrists: 52, shift: 8 }, { t: 1.18, arms: -4, wrists: 0, shift: 9 }, { t: 1.23, arms: -40, wrists: -22, shift: 10 }, { t: 1.36, arms: -98, wrists: -54, shift: 12 }, { t: 1.6, arms: -132, wrists: -84, shift: 14 }, { t: 1.9, arms: -138, wrists: -92, shift: 14 },
];
// NHR: when the club starts back, reaches the top and meets the ball
export const BEATS = { back: 0.18, top: 0.93, impact: 1.18, end: 1.9 };
