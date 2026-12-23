// NHR - Nahid Hasan Rayan
// dates.ts: days and times in words, written out by hand because the phone's own date words are slow to look up
const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"],
};
const DAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ms: ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"],
};
const two = (n: number) => String(n).padStart(2, "0");

// NHR: 23 December
export function shortDay(ts: number, ms: boolean): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[ms ? "ms" : "en"][d.getMonth()]}`;
}
// NHR: Wednesday, 23 December
export const longDay = (ts: number, ms: boolean): string => `${DAYS[ms ? "ms" : "en"][new Date(ts).getDay()]}, ${shortDay(ts, ms)}`;
// NHR: 07:05
export function clock(ts: number): string {
  const d = new Date(ts);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
