// NHR - Nahid Hasan Rayan
// voiceText.ts: small wording helpers shared by the voice screens
import type { Player } from "./round";

// NHR: how a player is named out loud: "You" for the phone's owner, otherwise their name
export function playerLabel(p: Player, lang: "en" | "ms"): string {
  return p.me ? (lang === "ms" ? "Anda" : "You") : p.name;
}
