// NHR - Nahid Hasan Rayan
// relay.ts: relay v1 websocket messages and lobby rules
import { z } from "zod";
import { ScoreEvent } from "./scoreEvent";

// NHR: rules
export const RULES = {
  maxPlayers: 4,
  codeLength: 6,
  codeAlphabet: "23456789ABCDEFGHJKMNPQRSTUVWXYZ",
  expiryHours: 12,
  deleteAfterHours: 24,
  joinAttemptsPerMinute: 10,
  maxBatch: 200,
  organiserId: "p1",
  // NHR: people waiting for an answer; they do not take a seat, so strangers cannot fill a group
  maxPending: 6,
  // NHR: groups shown on the lobby board at once
  maxListed: 50,
} as const;

const clean = (s: string) => s.replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
const Name = z.string().max(120).transform(clean).pipe(z.string().min(1).max(24));
const Code = z.string().regex(new RegExp(`^[${RULES.codeAlphabet}]{${RULES.codeLength}}$`));
const Id = z.string().min(1).max(64);
const Mode = z.enum(["play", "competition"]);
const Lock = z.literal("competition").nullable();
const Batch = z.array(ScoreEvent).max(RULES.maxBatch);

// NHR: snapshot schema
export const Snapshot = z.object({
  mode: Mode,
  holes: z.union([z.literal(9), z.literal(18)]),
  lock: Lock,
  createdAt: z.number().int().min(0),
  expiresAt: z.number().int().min(0),
  players: z
    .array(z.object({ id: Id, name: Name, deviceId: Id, approved: z.boolean() }))
    .max(RULES.maxPlayers),
  events: Batch,
  course: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
});
// NHR: snapshot type
export type Snapshot = z.infer<typeof Snapshot>;

// NHR: what kind of round a group is looking for; a fixed list, because free text from strangers would need a moderator
export const TAGS = ["relaxed", "steady", "learning", "quick"] as const;
// NHR: tag type
export type Tag = (typeof TAGS)[number];

const Course = z.string().regex(/^[a-z0-9-]{1,40}$/);

// NHR: what an organiser puts on the lobby board; no place, no contact and no free text
export const Listing = z.object({
  course: Course,
  // NHR: null means now
  teeOff: z.number().int().min(0).nullable(),
  size: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  // NHR: people in the group who have no phone in it
  guests: z.number().int().min(0).max(3),
  tag: z.enum(TAGS).nullable(),
});
// NHR: listing type
export type Listing = z.infer<typeof Listing>;

const Ref = z.string().regex(/^[0-9a-f]{12}$/);

// NHR: one group on the board; ref lets a golfer ask to join and is not the invite code
export const BoardEntry = z.object({
  ref: Ref,
  host: Name,
  course: Course,
  teeOff: z.number().int().nullable(),
  holes: z.union([z.literal(9), z.literal(18)]),
  mode: Mode,
  tag: z.enum(TAGS).nullable(),
  players: z.number().int().min(1).max(4),
  spots: z.number().int().min(1).max(3),
  // NHR: false while the organiser's phone is out of reach, so an answer may take a while
  here: z.boolean(),
});
// NHR: board entry type
export type BoardEntry = z.infer<typeof BoardEntry>;

// NHR: the lobby board: how many groups are out, how many are getting ready, and who has room
export const Board = z.object({ playing: z.number().int().min(0), ready: z.number().int().min(0), open: z.array(BoardEntry).max(RULES.maxListed) });
// NHR: board type
export type Board = z.infer<typeof Board>;

const RUDE_ANYWHERE = /fuck|cunt|nigg|pukimak|pantat|whatsapp|telegram|www|http/;
const RUDE_WORDS = new Set(["shit", "bitch", "fag", "rape", "porn", "sex", "dick", "cock", "puki", "babi", "sial", "butoh", "kote", "anjing", "haram", "jual"]);
// NHR: the name strangers see: letters only, and a plain word instead of anything rude or that looks like an advert
export function publicName(name: string): string {
  const n = clean(name).replace(/[^\p{L}\p{M} .'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 24).trim();
  const plain = (x: string) => x.normalize("NFKD").toLowerCase().replace(/[^a-z ]/g, "");
  const rude = RUDE_ANYWHERE.test(plain(name).replace(/ /g, "")) || plain(n).split(" ").some((w) => RUDE_WORDS.has(w));
  return rude || !/\p{L}/u.test(n) ? "Golfer" : n;
}

// NHR: client msg schema
export const ClientMsg = z.discriminatedUnion("t", [
  z.object({ t: z.literal("create"), name: Name, mode: Mode, holes: z.union([z.literal(9), z.literal(18)]), course: Course.optional() }),
  z.object({
    t: z.literal("resume"),
    lobbyId: Id,
    code: Code,
    organiserToken: z.string().min(1).max(128),
    snapshot: Snapshot,
  }),
  z.object({ t: z.literal("join"), code: Code, name: Name, deviceId: Id }),
  z.object({ t: z.literal("approve"), playerId: Id, ok: z.boolean() }),
  z.object({ t: z.literal("events"), batch: Batch }),
  z.object({ t: z.literal("lock"), mode: Lock }),
  z.object({ t: z.literal("ping") }),
  // NHR: v1.5: put the group on the board or take it off, ask to join from the board, leave, and take a player out
  z.object({ t: z.literal("open"), listing: Listing.nullable() }),
  z.object({ t: z.literal("ask"), ref: Ref, name: Name, deviceId: Id }),
  z.object({ t: z.literal("leave") }),
  z.object({ t: z.literal("remove"), playerId: Id }),
]);
// NHR: client msg type
export type ClientMsg = z.infer<typeof ClientMsg>;

// NHR: error code schema
export const ErrorCode = z.enum(["CAP", "EXPIRED", "DENIED", "RATE", "BAD", "UNKNOWN_LOBBY"]);
// NHR: error code type
export type ErrorCode = z.infer<typeof ErrorCode>;

// NHR: server msg schema
export const ServerMsg = z.discriminatedUnion("t", [
  z.object({
    t: z.literal("created"),
    lobbyId: Id,
    code: Code,
    inviteUrl: z.string().regex(/^https?:\/\//),
    expiresAt: z.number().int().min(0),
    organiserToken: z.string().min(1).max(128),
  }),
  z.object({ t: z.literal("pending"), playerId: Id, name: Name.optional(), deviceId: Id.optional() }),
  // NHR: the code comes along for a golfer who asked from the board and so never had it
  z.object({ t: z.literal("approved"), playerId: Id, code: Code.optional() }),
  // NHR: only to the organiser: whether the group is on the board, and how many places are left
  z.object({ t: z.literal("listed"), spots: z.number().int().min(0).max(3) }),
  z.object({ t: z.literal("denied"), playerId: Id }),
  z.object({ t: z.literal("events"), batch: Batch }),
  z.object({
    t: z.literal("state"),
    players: z.array(z.object({ id: Id, name: Name, state: z.enum(["online", "offline", "away"]) })).max(RULES.maxPlayers),
    lock: Lock,
  }),
  z.object({ t: z.literal("error"), code: ErrorCode }),
]);
// NHR: server msg type
export type ServerMsg = z.infer<typeof ServerMsg>;

// NHR: parsed type
export type Parsed<T> = { ok: true; msg: T } | { ok: false; error: "BAD" };

function oversized(v: unknown, depth = 0): boolean {
  if (depth > 6 || v === null || typeof v !== "object") return depth > 6;
  if (Array.isArray(v)) return v.length > RULES.maxBatch || v.some((x) => oversized(x, depth + 1));
  return Object.values(v).some((x) => oversized(x, depth + 1));
}

function parseWith<T>(schema: z.ZodType<T, unknown>, raw: unknown): Parsed<T> {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return { ok: false, error: "BAD" };
    }
  }
  if (oversized(value)) return { ok: false, error: "BAD" };
  const r = schema.safeParse(value);
  return r.success ? { ok: true, msg: r.data } : { ok: false, error: "BAD" };
}

// NHR: parse client
export const parseClient = (raw: unknown) => parseWith<ClientMsg>(ClientMsg, raw);
// NHR: parse server
export const parseServer = (raw: unknown) => parseWith<ServerMsg>(ServerMsg, raw);
// NHR: parse board
export const parseBoard = (raw: unknown) => parseWith<Board>(Board, raw);
