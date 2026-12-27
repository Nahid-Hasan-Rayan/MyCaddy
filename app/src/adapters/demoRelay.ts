// NHR - Nahid Hasan Rayan
// demoRelay.ts: a group server that lives inside the phone for the demo; it speaks the same messages as the real one, so the lobby screens and the scorecard work as they do in a real round. Nothing is sent anywhere
import type { ClientMsg, ScoreEvent, ServerMsg } from "../../../contracts/src";
import type { Dial } from "../core/lobbyClient";
import { partnerScore, sampleBoard } from "../core/demoData";

const PARS = [4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 5, 4, 3, 4, 4, 3, 5, 4];
const CODE = "DEM234";
// NHR: golfers who ask to join, and after how long
const GUESTS = [{ id: "d-farid", name: "Farid", after: 2500 }, { id: "d-meiling", name: "Mei Ling", after: 9000 }];

interface Bot {
  id: string;
  name: string;
}

// NHR: how fast the simulated players answer; tests make it quicker
export const demoPace = { rate: 1 };

// NHR: dial the server inside the phone
export const demoDial: Dial = (_url, h) => {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let open = true;
  const later = (ms: number, f: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (open) f();
    }, ms * demoPace.rate);
    timers.add(id);
  };
  const tell = (m: ServerMsg) => later(60, () => h.message(JSON.stringify(m)));
  let me: Bot = { id: "p1", name: "You" };
  let here: Bot[] = [];
  let bots: Bot[] = [];
  let lock: "competition" | null = null;
  const scored = new Set<number>();
  const sent = new Set<string>();
  const state = () => tell({ t: "state", players: here.map((x) => ({ ...x, state: "online" as const })), lock });
  // NHR: each simulated player scores the holes that the golfer has scored, one a moment after the other
  const follow = () => {
    for (const [i, b] of bots.entries()) {
      const batch: ScoreEvent[] = [];
      for (const hole of scored) {
        const id = `demo-${b.id}-${hole}`;
        if (sent.has(id)) continue;
        sent.add(id);
        batch.push({ id: `${id}-${Date.now()}`, playerId: b.id, hole, strokes: partnerScore(PARS[(hole - 1) % 18]!, i + 3, hole), ts: Date.now(), kind: "score" });
      }
      if (batch.length) later(700 + i * 900, () => tell({ t: "events", batch }));
    }
  };
  const seat = (b: Bot) => {
    here = [...here, b];
    bots = [...bots, b];
    state();
    follow();
  };
  const hear = (m: ClientMsg) => {
    if (m.t === "create") {
      me = { id: "p1", name: m.name };
      here = [me];
      tell({ t: "created", lobbyId: "demo", code: CODE, inviteUrl: `https://example.org/join/${CODE}`, expiresAt: Date.now() + 12 * 3_600_000, organiserToken: "demo" });
      state();
      for (const g of GUESTS) later(g.after, () => here.length < 4 && tell({ t: "pending", playerId: g.id, name: g.name, deviceId: g.id }));
    } else if (m.t === "open") tell({ t: "listed", spots: m.listing ? Math.max(0, m.listing.size - m.listing.guests - here.length) : 0 });
    else if (m.t === "approve") {
      const g = GUESTS.find((x) => x.id === m.playerId);
      if (m.ok && g && !here.some((x) => x.id === g.id)) seat({ id: g.id, name: g.name });
    } else if (m.t === "remove") {
      here = here.filter((x) => x.id !== m.playerId);
      bots = bots.filter((x) => x.id !== m.playerId);
      state();
    } else if (m.t === "lock") {
      lock = m.mode;
      state();
    } else if (m.t === "ask" || m.t === "join") {
      me = { id: "d-me", name: m.name };
      const host = m.t === "ask" ? sampleBoard(Date.now()).open.find((e) => e.ref === m.ref)?.host ?? "Farid" : "Farid";
      tell({ t: "pending", playerId: me.id });
      later(2600, () => {
        tell({ t: "approved", playerId: me.id, code: CODE });
        here = [{ id: "p1", name: host }, me];
        bots = [{ id: "p1", name: host }];
        state();
        follow();
        later(1600, () => seat({ id: "d-suri", name: "Suri" }));
      });
    } else if (m.t === "events") {
      for (const e of m.batch) if (e.playerId === me.id) scored.add(e.hole);
      follow();
    }
  };
  later(120, () => h.open());
  return {
    send: (text) => {
      if (!open) return;
      try {
        hear(JSON.parse(text) as ClientMsg);
      } catch {
        // NHR: only this app talks to it, so a broken message is simply left alone
      }
    },
    close: () => {
      open = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
    },
  };
};
