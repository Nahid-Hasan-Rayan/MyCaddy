// NHR - Nahid Hasan Rayan
// hearClub.ts: clubs and hosts as a phone writes them: "7 item" is a 7 iron, "heat my" is "hit my", and "join me lean" is Mei Ling
import { distance, soundsOf } from "./soundalike";

const N = "two|three|four|five|six|seven|eight|nine|[2-9]";
const FIXES: [RegExp, string][] = [
  [/\brehears\b/gi, "rehearse"],
  [/\b(any|which) (?:grouped|grew|groove|groups?|crew) (is |are )?(looking for)/gi, "$1 group $2$3"],
  [/\bheat (my|a|an|the|with)\b/gi, "hit $1"],
  [new RegExp(`\\b(${N})[ -]?(?:items?|irons|iran|iris|island|ions?|hyun|i am|eye on|ironed)\\b`, "gi"), "$1 iron"],
  // NHR: only right after "my" or "a", so "7 on hole 3" stays a score
  [new RegExp(`\\b(hit|use|using|with|hitting) (my|a|the) (${N}) (?:on|in|and|an)(?=$|[?.!])`, "gi"), "$1 $2 $3 iron"],
];
// NHR: the sentence with its clubs put right
export const hearClub = (text: string): string => FIXES.reduce((t, [re, to]) => t.replace(re, to), text);

const ONLY = new RegExp(`^(?:(?:the|my|a|an|with|for|it s|its) )*(?:(?:${N}) (?:iron|wood|hybrid)|driver|hybrid|putter|(?:pitching|gap|sand|lob) wedge)(?: (?:please|then))*$`);
// NHR: nothing but a club, as an answer to "which club?"
export const onlyClub = (t: string): boolean => ONLY.test(t.replace(/-/g, " "));

const JOIN = /^(?:please )?(?:i want to |can i |let me |ask to )?(?:join(?:ing|ed)?|joy|enjoy|john|joint|jo in|choin)(?: (?:in|and|with|the|group of|to))* (.+?)(?: s)?(?: (?:group|round|game|please))*$/;
// NHR: whose group is meant, by sound, among the hosts on the board; null when none is near
export function joinWhom(t: string, hosts: readonly string[]): string | null {
  const said = JOIN.exec(t)?.[1];
  if (!said || !hosts.length || /^(?:the )?(?:lobby|group|a group|game|code)\b/.test(said)) return null;
  const best = hosts.map((h) => ({ h, d: distance(soundsOf(said), soundsOf(h)) })).sort((a, b) => a.d - b.d);
  return best[0]!.d <= 0.5 && (best.length < 2 || best[1]!.d - best[0]!.d > 0.08) ? best[0]!.h : null;
}
