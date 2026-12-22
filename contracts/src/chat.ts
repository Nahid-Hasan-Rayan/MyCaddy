// NHR - Nahid Hasan Rayan
// chat.ts: open conversation request and response; like the wording proxy, it has no competition mode
import { z } from "zod";

// NHR: chat req schema
export const ChatReq = z.object({
  text: z.string().min(1).max(300),
  lang: z.enum(["en", "ms"]),
  mode: z.enum(["learn", "relax", "play", "practice"]),
  history: z.array(z.object({ who: z.enum(["me", "caddy"]), text: z.string().min(1).max(300) })).max(6).default([]),
  about: z.array(z.string().min(1).max(80)).max(6).default([]),
});
// NHR: chat req type
export type ChatReq = z.infer<typeof ChatReq>;

// NHR: chat res schema; only source "model" carries an answer to speak
export const ChatRes = z.object({
  text: z.string().max(420),
  source: z.enum(["model", "refused", "budget", "off"]),
});
// NHR: chat res type
export type ChatRes = z.infer<typeof ChatRes>;
