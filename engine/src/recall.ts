// NHR - Nahid Hasan Rayan
// recall.ts: spaced retrieval cards on a Leitner schedule

// NHR: days until the next review for each box
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
// NHR: top box
export const TOP_BOX = INTERVAL_DAYS.length - 1;
const DAY_MS = 86400000;

// NHR: card type
export interface Card {
  id: string;
  question: string;
  options: string[];
  answer: number;
  box: number;
  dueAt: number;
}

// NHR: a new card starts in box 1 and is due tomorrow
export function newCard(id: string, question: string, options: string[], answer: number, now: number): Card {
  if (answer < 0 || answer >= options.length) throw new Error("answer out of range");
  return { id, question, options, answer, box: 1, dueAt: now + INTERVAL_DAYS[1] * DAY_MS };
}

// NHR: right moves the card up a box, wrong sends it back to box 1
export function review(card: Card, choice: number, now: number): Card {
  const box = choice === card.answer ? Math.min(TOP_BOX, card.box + 1) : 1;
  return { ...card, box, dueAt: now + INTERVAL_DAYS[box]! * DAY_MS };
}

// NHR: cards due now, oldest first, capped so a pre-round quiz stays short
export function dueCards(cards: Card[], now: number, limit = 3): Card[] {
  return cards.filter((c) => c.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt).slice(0, limit);
}
