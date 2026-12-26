// NHR - Nahid Hasan Rayan
// cool.ts: what the app does less of when the phone gets warm, and when the screen may rest; pure, so it is tested without a phone

// NHR: the phone's own scale: 0 none, 1 light, 2 moderate, 3 severe and up; -1 when it cannot say
export const WARM = 2;
const COOL = 0;
// NHR: warm starts at once, and ends only when the phone is really cool again, so nothing flickers on and off
export const isWarm = (was: boolean, status: number): boolean => (status < 0 ? false : was ? status > COOL : status >= WARM);

// NHR: a screen nobody has touched for this long goes dark, while the caddy goes on listening (proposal)
export const REST_MS = 45_000;

// NHR: whether the dark screen may come up now
export const mayRest = (c: { on: boolean; keptAwake: boolean; busy: boolean; sheet: boolean; alert: boolean; idleMs: number; warm: boolean }): boolean =>
  c.on && c.keptAwake && !c.busy && !c.sheet && !c.alert && c.idleMs >= (c.warm ? REST_MS / 3 : REST_MS);
