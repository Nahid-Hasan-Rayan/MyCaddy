// NHR - Nahid Hasan Rayan
// calls.ts: decides whether the way a phone wrote the caddy's name may be learned as that name
import { tidy } from "./assistant";
import { calledIn } from "./mishear";
import { isScrap } from "./session";
import { parseScore } from "./voice";
import { fresh, turn } from "./dialog";

const EVERYDAY = /^(yes|yeah|yep|no|nope|ok|okay|hello|hi|hey|sorry|please|good|nice|shot|ball|hole|green|next|back|stop|wait|come on|well done|ya|tidak)$/;

// NHR: a spelling is learned only when it is short, not plain everyday words, and not something the golfer says for another reason
export function callToLearn(heard: string, name: string): { ok: boolean; learn: string | null; why: string } {
  // NHR: said in a sentence, "NHR, how far?", the name is what comes before the question
  const before = heard.replace(/[\s,.!?]*\b(?:how|hoe|our) (?:far|fur|for)\b.*$/i, "").trim();
  if (!before && heard.trim()) return { ok: false, learn: null, why: `I heard the question but not the name. Say "${name}" first, a little slower.` };
  heard = before;
  const t = tidy(heard);
  const words = t.split(" ").filter(Boolean);
  const known = calledIn(heard, name);
  if (known && tidy(known) === tidy(name)) return { ok: true, learn: null, why: "I know that one." };
  if (words.length > 3) return { ok: false, learn: null, why: "That was more than the name. Say only the name." };
  const means = turn(fresh(), heard, { players: [{ id: "p1", name: "You", me: true }], clubs: [], par: 4, hole: 1, lang: "en", caddyName: name, inRound: true, speaker: null, memory: null, online: false, now: 0, pars: {}, requests: [], shares: false });
  if (isScrap(heard) || EVERYDAY.test(t) || t.replace(/ /g, "").length < 2 || means.command || means.gate || means.end || means.state.pending || parseScore(heard, []).ok) return { ok: false, learn: null, why: "Those are everyday words, so I can't use them as my name. Say each letter a little apart." };
  return { ok: true, learn: t, why: "Learned." };
}
