// NHR - Nahid Hasan Rayan
// sky.ts: what the caddy says when it thinks it heard thunder or the club siren, and what the golfer's answer changes
import { RESUME_AFTER_MIN } from "../engine";

type Lang = "en" | "ms";
// NHR: what may have been heard
export type SkyKind = "thunder" | "siren";
// NHR: one hearing; sure is 0 to 1, from the listener on the phone
export interface SkyHeard {
  kind: SkyKind;
  sure: number;
}

// NHR: how sure it must be. Measured on 2,250 recordings, see docs/evidence/sky.md
export const SURE_OF = { thunder: 0.35, siren: 0.35 } as const;
// NHR: with storms in the forecast less is asked of a sound that is like thunder (proposal)
export const SURE_IN_STORM = 0.2;
// NHR: after "all good" a sound must be clearer, and heard twice, before the golfer is asked again (proposals)
export const SURE_AFTER_FINE = 0.6;
export const FINE_MS = 10 * 60_000;
// NHR: one roll of thunder or one siren lasts a while; within this time it is still the same one (proposal)
const SAME_MS = 20_000;
// NHR: a second one within this time, with no answer in between, is taken as real (proposal)
const AGAIN_MS = 10 * 60_000;
// NHR: how long the question stays open for "all good"
export const OPEN_MS = 5 * 60_000;

// NHR: what the watch remembers; nothing of the sound itself
export interface SkyState {
  asked: { kind: SkyKind; at: number } | null;
  last: { kind: SkyKind; at: number } | null;
  fine: { kind: SkyKind; at: number; heard: number } | null;
}
// NHR: nothing heard yet
export const quietSky = (): SkyState => ({ asked: null, last: null, fine: null });

// NHR: ask: the first time. sure: a second one, so play stops. more: play has stopped already, so only the waiting time starts again
export type SkyAct = "ask" | "sure" | "more" | null;

// NHR: decide what one hearing means
export function onSky(s: SkyState, h: SkyHeard, c: { now: number; stormy: boolean; holding: boolean }): { state: SkyState; act: SkyAct } {
  const fine = s.fine && s.fine.kind === h.kind && c.now - s.fine.at < FINE_MS ? s.fine : null;
  const need = c.holding ? SURE_OF[h.kind] : fine ? SURE_AFTER_FINE : h.kind === "thunder" && c.stormy ? SURE_IN_STORM : SURE_OF[h.kind];
  if (!(h.sure >= need)) return { state: s, act: null };
  const same = s.last?.kind === h.kind && c.now - s.last.at < SAME_MS;
  const last = { kind: h.kind, at: c.now };
  if (c.holding) return { state: { ...s, last }, act: "more" };
  if (same) return { state: { ...s, last }, act: null };
  if (fine && fine.heard === 0) return { state: { ...s, last, fine: { ...fine, heard: 1 } }, act: null };
  const again = !fine && s.asked?.kind === h.kind && c.now - s.asked.at < AGAIN_MS;
  return { state: { asked: last, last, fine: null }, act: again ? "sure" : "ask" };
}

// NHR: the question that is still open, if any
export const openSky = (s: SkyState, now: number): SkyKind | null => (s.asked && now - s.asked.at < OPEN_MS ? s.asked.kind : null);

// NHR: the golfer says it was something else
export const saidFine = (s: SkyState, now: number): SkyState => ({ asked: null, last: s.last, fine: s.asked ? { kind: s.asked.kind, at: now, heard: 0 } : s.fine });

const FINE = /^(?:(?:no|nah|okay|ok|yeah|yes|hey) )?(?:(?:it s|we re|we are|i m|i am|everything s|everything is|it is|that s) )?(?:all (?:good|fine|okay|ok|safe)|good|fine|okay|ok|safe|false alarm|nothing|not thunder|not (?:the|a) siren|no thunder|no siren)(?: (?:here|now|mate|thanks|thank you|carry on|continue|keep (?:playing|going)|let s (?:play|go|continue)( on)?))*$|^(?:carry on|continue|keep (?:playing|going)|play on|let s (?:play on|carry on|continue|keep (?:playing|going)))$|^(?:no )?(?:it|that)(?: was| s| is) (?:just |only |not thunder )?(?:a |an |the |some )?(?:aero|air)?(?:plane|jet|lorry|truck|bus|car|motorbike|motorcycle|mower|lawn mower|buggy|train|helicopter|ambulance|police(?: car)?|fire engine|construction|building site|drums?|fireworks|horn|wind|music|video|speaker|test|nothing)$|^(?:semua (?:okay|ok|baik)|tak apa|teruskan|bukan (?:guruh|siren))$/;
const REAL = /^(?:(?:yes|yeah|yep|ya) )?(?:(?:i|we) (?:heard|hear|did|think so)(?: (?:it|that|one|thunder|the siren))?(?: too| as well)?|(?:it|that)(?: was| s| is) (?:real|(?:the |a )?(?:thunder|siren|club siren))|(?:we re |we are |i m |i am )?(?:going|heading|walking) (?:in|back)(?: now)?|let s go in|saya (?:pun )?dengar|kami masuk)$/;

// NHR: the golfer's answer to the question; a bare yes or no counts only while it is fresh. The words are already tidy
export function skyAnswer(t: string, fresh: boolean): "fine" | "real" | null {
  if (FINE.test(t)) return "fine";
  if (REAL.test(t)) return "real";
  if (fresh && /^(yes|yeah|yep|ya|correct|right|betul)$/.test(t)) return "real";
  if (fresh && /^(no|nope|nah|tidak|tak|bukan)$/.test(t)) return "fine";
  return null;
}

// NHR: the title on the screen
export const skyTitle = (kind: SkyKind, act: "ask" | "sure", lang: Lang): string =>
  lang === "ms" ? (kind === "siren" ? "Siren kelab?" : "Guruh?") : act === "sure" ? (kind === "siren" ? "The siren again" : "Thunder again") : kind === "siren" ? "Was that the club siren?" : "Was that thunder?";

// NHR: what the caddy says; it always says that it thinks so, because it can be wrong
export function skyText(kind: SkyKind, act: "ask" | "sure", stormy: boolean, lang: Lang): string {
  if (lang === "ms") {
    if (act === "sure") return kind === "siren" ? "Saya dengar siren itu lagi. Berhenti bermain dan masuk sekarang." : "Saya dengar guruh lagi. Berhenti bermain dan masuk sekarang. Jangan berlindung di bawah pokok.";
    return kind === "siren" ? 'Saya rasa saya terdengar siren kelab. Berhenti dan masuk ke tempat selamat. Kalau bunyi lain, kata "semua okay".' : 'Saya rasa saya terdengar guruh. Pergi ke rumah kelab atau kereta tertutup, bukan di bawah pokok. Kalau bunyi lain, kata "semua okay".';
  }
  if (act === "sure") return kind === "siren" ? "I hear that siren again. Please stop now, and go in." : "That sounds like thunder again. Please stop now, and go in. Not under trees, not in a hut beside trees.";
  if (kind === "siren") return "I think I heard the club siren. One long note means stop at once, and go somewhere safe. If it was something else, say, all good.";
  return `I think I heard thunder. ${stormy ? "Storms are in the forecast too. " : ""}Let's head for the clubhouse, or a closed car. Not under trees. If it was something else, say, all good.`;
}

// NHR: the reply to "all good"; a danger the golfer has confirmed is not waved away by it
export function fineText(c: { sinceMin: number | null; siren: boolean; stormy: boolean; lang: Lang }): { carryOn: boolean; text: string; facts: number[] } {
  const ms = c.lang === "ms";
  if (c.siren) return { carryOn: false, text: ms ? 'Siren kelab sudah berbunyi, jadi kelab yang tentukan. Bila kelab kata selamat, kata "all clear".' : "The club siren has sounded, so the club decides. When they let you back out, say, all clear.", facts: [] };
  if (c.sinceMin !== null && c.sinceMin < RESUME_AFTER_MIN) {
    const n = Math.max(0, Math.floor(c.sinceMin)), left = RESUME_AFTER_MIN - n;
    return { carryOn: false, text: ms ? `Tunggu ${left} minit lagi selepas guruh terakhir. Kalau kelab kata selamat, kata "all clear".` : `The safe wait after thunder is ${RESUME_AFTER_MIN} minutes, so there are about ${left} to go. If the club has cleared the course, say, all clear.`, facts: [RESUME_AFTER_MIN, left] };
  }
  return { carryOn: true, text: ms ? "Baik, kita teruskan. Saya terus mendengar. Kalau nampak kilat, terus masuk." : c.stormy ? "Okay, we carry on. Storms are in the forecast, so I'll keep listening. If you see a flash, go straight in." : "Okay, we carry on. I'll keep listening. If you see a flash or hear thunder yourself, go straight in.", facts: [] };
}

// NHR: the golfer heard it too
export function realText(kind: SkyKind, lang: Lang): { text: string; facts: number[] } {
  if (lang === "ms") return kind === "siren" ? { text: "Baik, kita berhenti. Tanda bola anda dan masuk. Kelab akan beritahu bila boleh sambung.", facts: [] } : { text: `Baik, kita berhenti. Tanda bola anda dan masuk. Tunggu ${RESUME_AFTER_MIN} minit selepas guruh terakhir.`, facts: [RESUME_AFTER_MIN] };
  return kind === "siren"
    ? { text: "Then we stop. Mark your ball and go in. The club says when to go back, usually with two short notes.", facts: [] }
    : { text: `Then we stop. Mark your ball and go in. The safe wait is ${RESUME_AFTER_MIN} minutes after the last thunder. I'll tell you when it's over.`, facts: [RESUME_AFTER_MIN] };
}

// NHR: said once, when the safe wait has passed; the club still decides
export const waitedText = (lang: Lang): { text: string; facts: number[] } => ({
  text: lang === "ms" ? `Sudah ${RESUME_AFTER_MIN} minit sejak guruh terakhir yang saya tahu. Kalau langit cerah dan kelab setuju, kata "all clear".` : `It's been ${RESUME_AFTER_MIN} minutes since the last thunder I know of. If the sky is clear and the club agrees, say, all clear, and we play on.`,
  facts: [RESUME_AFTER_MIN],
});
