// NHR - Nahid Hasan Rayan
// safety.ts: lightning, heat and daylight checks; these always reach the golfer

// NHR: thunder within this many seconds of the flash means stop play
export const FLASH_BANG_STOP_S = 30;
// NHR: wait this long after the last thunder before playing again
export const RESUME_AFTER_MIN = 30;

// NHR: storm distance in km from flash-to-bang seconds (sound about 343 m/s)
export function stormKm(seconds: number): number {
  if (!Number.isFinite(seconds)) throw new RangeError("seconds must be a number");
  return (Math.max(0, seconds) * 343) / 1000;
}

// NHR: the 30/30 rule
export function lightning(secondsFlashToBang: number | null, minutesSinceThunder: number | null, sirenOn: boolean): { stop: boolean; waitMin: number } {
  if (sirenOn) return { stop: true, waitMin: RESUME_AFTER_MIN };
  const near = secondsFlashToBang !== null && secondsFlashToBang <= FLASH_BANG_STOP_S;
  const wait = minutesSinceThunder === null ? 0 : Math.max(0, RESUME_AFTER_MIN - minutesSinceThunder);
  return { stop: near || wait > 0, waitMin: near ? RESUME_AFTER_MIN : wait };
}

// NHR: NOAA heat index (Rothfusz with the simple formula below 80 F), Celsius in and out
export function heatIndexC(tempC: number, rh: number): number {
  const f = (tempC * 9) / 5 + 32;
  const simple = 0.5 * (f + 61 + (f - 68) * 1.2 + rh * 0.094);
  if ((simple + f) / 2 < 80) return ((simple - 32) * 5) / 9;
  let hi = -42.379 + 2.04901523 * f + 10.14333127 * rh - 0.22475541 * f * rh - 0.00683783 * f * f - 0.05481717 * rh * rh + 0.00122874 * f * f * rh + 0.00085282 * f * rh * rh - 0.00000199 * f * f * rh * rh;
  if (rh < 13 && f >= 80 && f <= 112) hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(f - 95)) / 17);
  if (rh > 85 && f >= 80 && f <= 87) hi += ((rh - 85) / 10) * ((87 - f) / 5);
  return ((hi - 32) * 5) / 9;
}

// NHR: heat band type
export type HeatBand = "normal" | "caution" | "extreme_caution" | "danger" | "extreme_danger";

// NHR: NOAA bands, converted to Celsius
export function heatBand(hiC: number): HeatBand {
  if (hiC < 26.7) return "normal";
  if (hiC < 32.2) return "caution";
  if (hiC < 39.4) return "extreme_caution";
  if (hiC < 51.7) return "danger";
  return "extreme_danger";
}

// NHR: approximate Kuala Lumpur sunset by month (minutes after midnight, local time)
export const KL_SUNSET_MIN = [1165, 1170, 1165, 1155, 1155, 1160, 1165, 1160, 1145, 1135, 1135, 1145];

// NHR: holes that fit in the daylight left at the golfer's pace
export function holesOfDaylight(nowMin: number, month0: number, minutesPerHole: number): number {
  const left = KL_SUNSET_MIN[((Math.trunc(month0) % 12) + 12) % 12]! - nowMin;
  return Math.max(0, Math.floor(left / Math.max(1, minutesPerHole)));
}
