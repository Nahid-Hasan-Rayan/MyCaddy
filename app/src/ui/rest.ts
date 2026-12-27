// NHR - Nahid Hasan Rayan
// rest.ts: brings the dark resting screen back, or puts it up, from anywhere; asked for by voice, or because a page was opened by voice
import { signal } from "../live";

// NHR: the last wish: n changes so the same one can be asked twice
export const restWish = signal<{ dark: boolean; n: number }>({ dark: false, n: 0 });
// NHR: show the app again
export const wakeScreen = (): void => restWish.set({ dark: false, n: restWish.get().n + 1 });
// NHR: go dark at once
export const darkScreen = (): void => restWish.set({ dark: true, n: restWish.get().n + 1 });
