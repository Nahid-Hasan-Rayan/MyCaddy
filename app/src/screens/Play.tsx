// NHR - Nahid Hasan Rayan
// Play.tsx: start a round, the yardage-book hole view, and the debrief
import React, { memo, useMemo, useRef, useState } from "react";
import { Linking, Pressable, TextInput, useWindowDimensions, View } from "react-native";
import { useApp } from "../state";
import { Button, Card, Fold, LIFT, H1, H2, H3, IconButton, Item, Num, Row, Screen, Seg, Sheet, Small, T, Toggle, Track, useField, useLook } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { playOrder, playingHandicap, holeLength } from "../core/course";
import { cellKey, scoreName } from "../core/round";
import { adviceExpired, isOffHole, readHole, pinPoint, shotProblem, steady, viaPoint, type Reading } from "../core/distance";
import { sayMissed } from "../core/missed";
import { shownRisk, spokenWhy, clubAdvice, weighClubs, distancesMessage, hazardsMessage, layupMessage, teeStrategy, untestedTee } from "../core/caddy";
import { tendency } from "../core/twin";
import type { Message } from "../core/outbox";
import { PHRASES } from "../core/phrases";
import { show } from "../core/settings";
import { band, centroidOf, estimateScore, haversine, summarise, type LatLng } from "../engine";
import { HoleMap } from "./HoleMap";
import { CourseMap } from "./CourseMap";
import { Scorecard, ScoreSheet } from "./Scorecard";
import { useShown } from "../live";
import { Rise } from "../ui/motion";
import { DemoWalk } from "./DemoWalk";
import { Group } from "./Group";
import { useViewRequest, useVoiceHandlers, useVoiceHub } from "../voiceHub";

type View_ = "hole" | "card" | "debrief";

const MODE_NOTE = {
  play: "Distances, club advice and hazard risk when you ask.",
  learn: "Advice comes with the reason behind it.",
  relax: "Quiet. Advice only when you ask.",
  practice: "Everything on, for practice rounds.",
  competition: "Distances only. No advice, as the Rules require.",
} as const;

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

// NHR: play screen
export function Play() {
  const app = useApp();
  const [view, setView] = useState<View_>("hole");
  const [group, setGroup] = useState(false);
  const groupSheet = <Group open={group} onClose={() => setGroup(false)} />;
  const groupLabel = app.lobby.state.phase === "in" ? `Group, ${app.lobby.state.members.length}` : "Group";
  useViewRequest("play", (v) => setView(v === "scorecard" ? "card" : "hole"));
  const ms = app.settings.lang === "ms";
  useVoiceHandlers({
    open: (c) => {
      if (c.what === "group") return (setGroup(true), ms ? "Membuka kumpulan." : "Opening the group.");
      if (c.what !== "debrief") return undefined;
      if (!app.round?.ended) return ms ? "Ringkasan ada selepas pusingan tamat." : "The debrief comes after a round ends.";
      setView("debrief");
      return ms ? "Ringkasan pusingan terakhir." : "Your last round's debrief.";
    },
    close: () => (group ? (setGroup(false), null) : undefined),
  });
  if (!app.round || app.round.ended) return app.round?.ended && view === "debrief" ? <Debrief onNew={() => setView("hole")} /> : <><Start onStarted={() => setView("hole")} lastEnded={!!app.round?.ended} onDebrief={() => setView("debrief")} onGroup={() => setGroup(true)} groupLabel={groupLabel} />{groupSheet}</>;
  return (
    <View style={{ flex: 1 }}>
      <Row style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
        <View style={{ flex: 1 }}><Track label="Round view" options={[["hole", "Hole"], ["card", "Scorecard"]]} value={view === "debrief" ? "card" : view} onChange={setView} /></View>
        <Button kind="alt" title={groupLabel} label="Group round" onPress={() => setGroup(true)} />
      </Row>
      {groupSheet}
      {view === "hole" ? <Hole /> : <Scorecard onEnd={() => setView("debrief")} />}
    </View>
  );
}

function Start({ onStarted, lastEnded, onDebrief, onGroup, groupLabel }: { onStarted: () => void; lastEnded: boolean; onDebrief: () => void; onGroup: () => void; groupLabel: string }) {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const s = app.settings;
  const [tee, setTee] = useState(s.tee);
  const [holes, setHoles] = useState<9 | 18>(18);
  const [start, setStart] = useState<1 | 10>(1);
  const [format, setFormat] = useState<"stroke" | "stableford" | "match">("stroke");
  const [hcpRound, setHcpRound] = useState(false);
  const [teeTime, setTeeTime] = useState("07:30");
  const [others, setOthers] = useState("");
  const ph = playingHandicap(app.course, tee, s.handicapIndex);
  const est = estimateScore(app.course.cards, ph, app.data.rounds.filter((r) => r.holes === 18).map((r) => r.gross).slice(-8));
  const total = app.course.pack.holes.reduce((a, h) => a + (holeLength(h, tee) ?? 0), 0);
  const set = app.course.pack.teeSets?.find((x) => x.name === tee);
  const due = app.data.recall.filter((c) => c.dueAt <= Date.now()).length;
  const order = playOrder(holes, start);
  return (
    <Screen
      lift
      bleed={<CourseMap pack={app.course.pack} height={270} foot={LIFT} highlight={order} />}
      footer={<Button title="Tee off" flex={1} onPress={async () => { await app.update({ tee }); await app.startRound({ tee, holes, start, format, handicapRound: hcpRound, teeTime, others: others.split(",").map((x) => x.trim()) }); onStarted(); }} />}
    >
      <H1>{app.course.pack.name.split(" Golf")[0]!}</H1>
      <T muted>{`Par ${app.course.par}, ${show(total, s.units)} ${s.units} from ${tee}${set ? `. Rating ${set.rating}, slope ${set.slope}` : ""}`}</T>
      <Row gap={22} style={{ marginTop: 18, alignItems: "flex-end" }}>
        <View><Num size={54} color={p.accent}>{est.expected}</Num><Small>expected score</Small></View>
        <View style={{ flex: 1 }}><T weight="700">{`Most likely ${est.low} to ${est.high}`}</T><Small>{est.basis === "handicap" ? `From your playing handicap of ${ph}. Three full rounds make it yours.` : `From your last ${est.rounds} rounds.`}</Small></View>
      </Row>
      <H3>Tees</H3>
      <Track label="Tees" options={app.course.tees.map((t) => [t, cap(t)] as [string, string])} value={tee} onChange={setTee} />
      <H3>How should the caddy help?</H3>
      <Seg scroll label="Mode" options={[["play", "Play"], ["learn", "Learn"], ["relax", "Relax"], ["practice", "Practice"], ["competition", "Competition"]]} value={s.mode} onChange={(v) => void app.update({ mode: v })} />
      <Small style={{ marginTop: 6 }}>{hcpRound ? "Handicap round: distances only. No advice, as the Rules require." : MODE_NOTE[s.mode]}</Small>
      {(hcpRound || s.mode === "competition") && <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 10 }}><Toggle last label="Distance devices allowed" hint="Turn off if the Committee bans them (Local Rule G-5)" value={s.distanceAllowed} onChange={(v) => void app.update({ distanceAllowed: v })} /></View>}
      <Fold title="Round options" summary={`${holes} holes from ${start}, ${format}${others.trim() ? `, with ${others.trim()}` : ""}${hcpRound ? ", for handicap" : ""}`}>
        <Item label="Holes"><Track label="Holes" options={[[18, "18 holes"], [9, "9 holes"]]} value={holes} onChange={setHoles} /></Item>
        <Item label="Start from"><Track label="Start" options={[[1, "Hole 1"], [10, "Hole 10"]]} value={start} onChange={setStart} /></Item>
        <Item label="Format"><Track label="Format" options={[["stroke", "Stroke"], ["stableford", "Stableford"], ["match", "Match"]]} value={format} onChange={setFormat} /></Item>
        <Item label="Playing partners" hint="Up to three names, with commas between"><TextInput accessibilityLabel="Playing partners, separated by commas" placeholder="Ahmad, Mei Ling" placeholderTextColor={field.placeholderTextColor} value={others} onChangeText={setOthers} style={field.style} /></Item>
        <Item label="Tee time" hint={teeTime >= "12:00" ? "Afternoon rounds often meet thunderstorms. The Safety button is always at the top." : undefined}><Track label="Tee time" options={[["07:30", "Morning"], ["13:40", "Afternoon"]]} value={teeTime} onChange={setTeeTime} /></Item>
        <Toggle last label="Counts for my handicap" hint="Plays under the Rules: distances only" value={hcpRound} onChange={setHcpRound} />
      </Fold>
      <Button style={{ marginTop: 14 }} kind="alt" title={groupLabel === "Group" ? "Play with a group" : groupLabel} label="Group round" onPress={onGroup} />
      {lastEnded ? <Button style={{ marginTop: 10 }} kind="alt" title="Last round's debrief" onPress={onDebrief} /> : null}
      {due ? <Small style={{ marginTop: 14 }}>{`${due} recall ${due > 1 ? "questions are" : "question is"} ready in Improve.`}</Small> : null}
    </Screen>
  );
}

// NHR: back, pin and front stacked like the green itself, with the give-or-take drawn as a band
function Yardage({ rd, units, poor }: { rd: Reading; units: "m" | "yd"; poor: string }) {
  const { p } = useLook();
  const depth = Math.max(1, rd.back - rd.front);
  const H = 196;
  const pinY = Math.max(0, Math.min(1, (rd.back - rd.pin) / depth)) * H;
  const half = Math.min(0.5, rd.giveOrTake / depth) * H;
  const y0 = Math.max(0, pinY - half);
  const y1 = Math.min(H, pinY + half);
  const d = (x: number) => show(x, units);
  return (
    <View accessible accessibilityLabel={`${d(rd.pin)} ${units} to the pin, give or take ${d(rd.giveOrTake)}. Front ${d(rd.front)}, back ${d(rd.back)}.${rd.poor ? ` ${poor}` : ""}`} style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ width: 8, height: H, borderRadius: 4, backgroundColor: p.green, marginTop: 4 }}>
        <View style={{ position: "absolute", left: 0, right: 0, top: y0, height: Math.max(10, y1 - y0), backgroundColor: p.pin, borderRadius: 4 }} />
      </View>
      <View style={{ height: H + 8, justifyContent: "space-between" }}>
        <Row gap={6} style={{ alignItems: "baseline" }}><Num size={30}>{d(rd.back)}</Num><T size={14} weight="600">back</T></Row>
        <View>
          <Num size={84} style={{ letterSpacing: -2 }}>{d(rd.pin)}</Num>
          <Row gap={6}><Num size={26} color={p.pin}>{`±${d(rd.giveOrTake)}`}</Num><T size={14} weight="600">{`${units} to pin`}</T></Row>
        </View>
        <Row gap={6} style={{ alignItems: "baseline" }}><Num size={30}>{d(rd.front)}</Num><T size={14} weight="600">front</T></Row>
      </View>
    </View>
  );
}

// NHR: why there is no distance yet, and one tap to do something about it
function NoFix({ away, onDone }: { away: boolean; onDone?: () => void }) {
  const app = useApp();
  const ms = app.settings.lang === "ms";
  const title = away ? "You are not at this hole" : app.gps === "denied" ? "Location is not allowed" : app.gps === "off" ? "Location is switched off" : "Still finding you";
  const text = away
    ? "Distances, clubs and shots start by themselves within 1 km of the green. To try everything from here, use the demo walk."
    : app.gps === "denied"
      ? "MyCaddy needs your location to measure distances. It stays on this phone."
      : app.gps === "off"
        ? "Switch on location in the phone's quick settings, then come back."
        : "GPS can take a minute, and longer indoors. Step outside for a clear view of the sky, or use the demo walk.";
  const demo = () => {
    void app.update({ demoGps: true });
    app.flash(ms ? "Jalan demo dihidupkan. Anda di tee." : "Demo walk is on. You are on the tee.");
    onDone?.();
  };
  return (
    <>
      <T weight="700">{title}</T>
      <Small style={{ marginTop: 4 }}>{text}</Small>
      {(app.gps === "denied" || app.gps === "off") && !away ? (
        <Row style={{ marginTop: 12 }}>
          {app.gps === "denied" ? <Button flex={1} title="Phone settings" label="Open the phone's settings to allow location" onPress={() => void Linking.openSettings()} /> : null}
          <Button flex={1} kind="alt" title="Try again" onPress={() => { app.retryGps(); app.flash("Checking your location again"); onDone?.(); }} />
        </Row>
      ) : null}
      {!app.demo.on ? <Button style={{ marginTop: 12 }} kind={app.gps === "denied" && !away ? "alt" : "primary"} title="Use the demo walk" label="Turn on the demo walk" onPress={demo} /> : null}
    </>
  );
}

// NHR: what lies ahead, redrawn only with a new reading
const HazardList = memo(function HazardList({ list, units: u, risk }: { list: Reading["hazards"]; units: "m" | "yd"; risk: boolean }) {
  const { p } = useLook();
  if (!list.length) return <Small>None in range.</Small>;
  return (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14 }}>
      {list.slice(0, 5).map((h, i) => {
        const high = band(shownRisk(h.p)) === "high";
        return (
          <Row key={h.hazard.id} style={{ minHeight: 62, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg }} gap={12}>
            <View style={{ width: 14, height: 14, borderRadius: h.hazard.type === "water" ? 7 : 4, backgroundColor: h.hazard.type === "water" ? p.water : p.sand, borderWidth: 1, borderColor: p.muted }} />
            <View style={{ flex: 1 }}><T weight="600">{h.hazard.type === "water" ? "Water" : "Bunker"}</T><Small>{`${show(h.near, u)} to reach, ${show(h.far, u)} to carry`}</Small></View>
            {risk ? <View style={{ alignItems: "flex-end" }}><Num size={24} color={high ? p.danger : p.ink}>{`${Math.round(h.p * 100)}%`}</Num><T size={14} weight="600" color={high ? p.danger : p.muted}>{band(shownRisk(h.p))}</T></View> : null}
          </Row>
        );
      })}
    </View>
  );
});

function Hole() {
  const app = useApp();
  const { p } = useLook();
  const { height: screenH } = useWindowDimensions();
  const s = app.settings;
  const r = app.round!;
  const hole = app.course.pack.holes.find((h) => h.n === r.current)!;
  const order = playOrder(r.holes, r.start);
  const idx = order.indexOf(r.current);
  const [club, setClub] = useState<string | null>(null);
  const [tap, setTap] = useState<LatLng | null>(null);
  const [shot, setShot] = useState<{ club: string; from: LatLng; tee: boolean } | null>(null);
  const [miss, setMiss] = useState<{ club: string; d: number; tee: boolean } | null>(null);
  const [said, setSaid] = useState<{ club: string | null; text: string; why: string[]; at: LatLng | null; within: number; shownAt: number; opened?: boolean } | null>(null);
  const [why, setWhy] = useState(false);
  const [scoring, setScoring] = useState(false);
  const hub = useVoiceHub();
  const [stuck, setStuck] = useState(false);
  const held = useRef<{ rd: Reading | null; of: unknown[] }>({ rd: null, of: [] });
  const facing = () => (app.demo.on && s.walk !== "slider" ? app.demo.field.facing() : null);
  // NHR: position, club and distances together; this screen redraws only when something shown on it changes
  const { model, rd, away, turn: ahead } = useShown(app.live, [hole, app.pin, club, app.models, s.units, s.walk, app.demo.on], () => {
    const pre = app.fixes.position();
    const pickFrom = pre ? haversine(pre.at, centroidOf(hole.green)) : 0;
    const name = club ?? [...app.models].sort((a, b) => Math.abs(a.mean - pickFrom) - Math.abs(b.mean - pickFrom))[0]?.club;
    const model = app.models.find((m) => m.club === name) ?? null;
    const now = readHole(hole, app.fixes, app.pin, model ? { mean: model.mean, sd: model.sd, across: model.across } : null);
    const of = [hole, app.pin, model];
    held.current = { of, rd: of.every((x, i) => x === held.current.of[i]) ? steady(held.current.rd, now) : now };
    return { model, rd: held.current.rd, away: isOffHole(hole, app.fixes), turn: facing(), way: app.demo.on ? Math.round(app.demo.field.status().turn / 6) : 0 };
    // NHR: a hand is never quite still, so the arrow moves only for a turn of six degrees or more
  }, (x) => [x.model?.club, x.away, x.turn == null ? "" : x.way, x.rd ? [...[x.rd.front, x.rd.pin, x.rd.back, x.rd.giveOrTake].map((d) => show(d, s.units)), x.rd.poor, x.rd.at.lat.toFixed(5), x.rd.at.lng.toFixed(5), ...x.rd.hazards.slice(0, 5).map((h) => `${show(h.near, s.units)}/${show(h.far, s.units)}/${Math.round(h.p * 100)}`)].join() : ""].join("|"));
  const noFix = away ? PHRASES[s.lang].offHole : app.gps === "denied" ? "Location is not allowed for MyCaddy" : app.gps === "off" ? "Location is switched off" : "Waiting for GPS";
  const ctx = app.outCtx();
  const banned = (ctx.handicapRound || ctx.mode === "competition") && !ctx.distanceAllowed;
  const riskOk = !(ctx.handicapRound || ctx.mode === "competition");
  // NHR: worked out only when the reading changes, so the map and lists below are left alone by everything else
  const pinAt = useMemo(() => (rd ? pinPoint(hole, rd.at, app.pin) : centroidOf(hole.green)), [hole, rd, app.pin]);
  const range = useMemo(() => (rd ? { distance: rd.pin, giveOrTake: rd.giveOrTake } : null), [rd]);
  const via = tap && rd ? viaPoint(rd.at, tap, pinAt) : null;
  const untested = untestedTee(app.data.arms[String(hole.n)], app.models.map((m) => m.club));
  const strat = teeStrategy(app.data.arms[String(hole.n)], ctx.handicapRound ? "competition" : s.mode, riskOk, hole.n, Math.floor(Date.now() / 86400000));
  const u = s.units;
  const len = holeLength(hole, r.tee);
  const mine = app.cards.get(cellKey("p1", hole.n));
  const go = (k: number) => {
    const n = order[idx + k];
    if (n) {
      setClub(null);
      setTap(null);
      setShot(null);
      setSaid(null);
      app.goHole(n);
    }
  };
  // NHR: everything shown as advice has passed the outbox; a decline is shown the same way
  const tell = (m: Message) => {
    const res = app.send(m);
    // NHR: a new answer takes the place of the old reasons
    setWhy(false);
    setSaid({ club: res === "sent" && m.type === "club_advice" ? m.names?.[0] ?? null : null, text: res === "guarded" ? "I could not check every number in that, so I will not say it." : app.outbox.transcript[app.outbox.transcript.length - 1]?.text ?? "", why: res === "guarded" ? [] : res === "blocked" ? [...app.outbox.lastWhy] : [...(m.why ?? [])], at: rd?.at ?? null, within: rd?.giveOrTake ?? 0, shownAt: Date.now() });
    return res;
  };
  // NHR: what a conversation says back after a message went through the outbox
  const spoken = (res: ReturnType<typeof app.send>) =>
    res === "guarded" ? "I could not check every number in that, so I will not say it." : res === "held" ? (s.lang === "ms" ? "Disimpan semasa senyap." : "Held while you asked for quiet.") : app.outbox.transcript[app.outbox.transcript.length - 1]?.text ?? "";
  // NHR: a reading for another club, so a spoken "and the 3 wood?" gets that club's own risk
  const readFor = (name?: string) => {
    const m = name ? app.models.find((x) => x.club === name) ?? model : model;
    return { m, r: m === model ? rd : readHole(hole, app.fixes, app.pin, m ? { mean: m.mean, sd: m.sd, across: m.across } : null) };
  };
  const cued = useRef(0);
  const ask = async (name?: string): Promise<string> => {
    // NHR: with no club named, the nearest four are weighed: average miss, water, out of bounds and sand
    const choices = rd ? weighClubs(app.models, rd.pin, (m) => readHole(hole, app.fixes, app.pin, { mean: m.mean, sd: m.sd, across: m.across })) : [];
    const wise = name ?? choices[0]?.model.club;
    const { m: cm, r: cr } = readFor(wise);
    if (!cr || !cm) {
      if (cr) app.flash("Pick a club");
      else setStuck(true);
      return cr ? "Pick a club first." : noFix;
    }
    if (wise) setClub(wise);
    const m0 = clubAdvice(cr, app.models, s, cm.club, choices);
    const m = m0 ? await app.wordOnline(m0, cr.poor) : null;
    if (!m) return s.lang === "ms" ? "Tiada nasihat untuk pukulan ini." : "No advice for this shot.";
    // NHR: the pre-shot cue comes with the first advice on a hole, in the same breath, so it never cuts the advice short; the "one" in it is counted, not invented
    const cue = s.routine && cued.current !== hole.n;
    const res = tell(cue ? { ...m, text: `${m.text} ${PHRASES[s.lang].routine}`, facts: [...m.facts, 1] } : m);
    if (cue && res === "sent") cued.current = hole.n;
    return spoken(res);
  };
  const ball = () => {
    if (!rd) return setStuck(true);
    if (!shot) return;
    const d = haversine(shot.from, rd.at);
    const bad = shotProblem(d);
    if (bad) return app.flash(bad === "short" ? "Walk to your ball first" : "Too far for one shot, so it was not saved");
    setMiss({ club: shot.club, d, tee: shot.tee });
    setShot(null);
  };
  // NHR: voice commands this screen carries out; every answer still passes the rules gate
  const ms = s.lang === "ms";
  useVoiceHandlers({
    club: async (c) => (banned ? spoken(tell({ type: "club_advice", text: "", facts: [], asked: true })) : ask(c.club)),
    distance: () => (rd ? spoken(tell(distancesMessage(rd, s))) : noFix),
    hazards: () => {
      if (!rd) return noFix;
      const m = hazardsMessage(rd, s);
      return spoken(tell(m ?? { type: "scoring", text: ms ? "Tiada bahaya dalam jarak." : "No hazards in range.", facts: [] }));
    },
    layup: () => {
      if (!rd) return noFix;
      const m = layupMessage(rd, app.models, s);
      return m ? spoken(tell(m)) : ms ? "Anda boleh sampai ke green dari sini." : "You can reach the green from here.";
    },
    why: () => (said?.why.length ? (setWhy(true), spokenWhy(said.why)) : ms ? "Tanya kayu dahulu, kemudian tanya kenapa." : "Ask for a club first, then ask why."),
    score: async (c) => {
      const at = c.hole ?? hole.n;
      if (!order.includes(at)) return ms ? `Lubang ${at} tiada dalam pusingan ini.` : `Hole ${at} is not in this round.`;
      // NHR: putts already kept for the hole stay when only the score is put right
      const putts = app.cards.get(cellKey(c.playerId, at))?.putts;
      await app.score(c.playerId, at, c.strokes, { source: "voice", ...(putts != null && putts < c.strokes ? { putts } : {}) });
      const text = ms ? `Disimpan. ${c.name}, ${c.strokes}.` : `Saved. ${c.name}, ${c.strokes} on hole ${at}.`;
      app.outbox.say("caddy", text, "scoring");
      app.flash(`Saved ${c.strokes} for ${c.name}`);
      return text;
    },
    hole: (c) => {
      const n = order[idx + c.step];
      if (!n) return c.step > 0 ? (ms ? "Ini lubang terakhir." : "This is the last hole.") : ms ? "Ini lubang pertama." : "This is the first hole.";
      go(c.step);
      return holeIntro(n);
    },
    holeN: (c) => {
      const k = order.indexOf(c.n);
      if (k < 0) return ms ? `Lubang ${c.n} tiada dalam pusingan ini.` : `Hole ${c.n} is not in this round.`;
      go(k - idx);
      return holeIntro(c.n);
    },
    pin: (c) => {
      app.setPin(c.spot);
      return ms ? `Pin di ${c.spot === "front" ? "depan" : c.spot === "back" ? "belakang" : "tengah"}.` : `Pin set to the ${c.spot}.`;
    },
    logShot: (c) => {
      if (!rd) return noFix;
      const name = c.club ?? model?.club;
      if (!name) return ms ? "Kayu apa?" : "Which club?";
      setShot({ club: name, from: rd.at, tee: haversine(rd.at, hole.tee ?? rd.at) < 30 });
      return ms ? `Merekod ${name}. Jalan ke bola dan kata "bola di sini".` : `Logging your ${name}. Walk to your ball, then say "my ball is here".`;
    },
    ballHere: () => {
      if (!shot) return ms ? 'Kata "rekod pukulan" dahulu.' : 'Say "log shot" first.';
      ball();
      return ms ? "Di mana bola berhenti? Pilih di skrin." : "Where did it finish? Pick on the screen: on target, left, right, short or long.";
    },
    walk: (c) => {
      if (!app.demo.on) return ms ? "Hidupkan jalan demo dalam tetapan dahulu." : "Switch on the demo walk in settings first.";
      const f = app.demo.field;
      // NHR: the map follows as soon as the command is carried out
      setTimeout(app.poke, 0);
      if (c.action === "start") { f.walk.restart(); app.fixes.reset(); return ms ? "Mula di sini. Anda di tee." : "Start here. You are on the tee, facing the green."; }
      if (c.action === "step" || c.action === "back") { f.walk.nudge(c.action === "step" ? 1 : -1); return ms ? "Satu langkah." : "One step."; }
      if (c.action === "auto_on" || c.action === "auto_off") { f.auto = c.action === "auto_on"; return f.auto ? (ms ? "Berjalan." : "Walking, one step a second.") : ms ? "Berhenti." : "Stopped."; }
      if (c.action === "trees_on" || c.action === "trees_off") { f.trees = c.action === "trees_on"; app.demo.gps.trees = f.trees; app.fixes.reset(); return f.trees ? (ms ? "Di bawah pokok. GPS lemah." : "Under trees. GPS is weaker, so the give-or-take widens.") : ms ? "Keluar dari pokok." : "Out of the trees."; }
      if (c.action === "face") { f.walk.faceGreen(); return ms ? "Arah ini menghadap green." : "This way now points at the green."; }
      f.walk.turnBy(c.action === "left" ? -45 : 45);
      return ms ? `Pusing ${c.action === "left" ? "kiri" : "kanan"}.` : `Turned ${c.action}.`;
    },
  });
  // NHR: what the caddy says on arriving at a hole by voice
  const holeIntro = (n: number) => {
    const c = app.course.cards.find((x) => x.hole === n);
    return ms ? `Lubang ${n}, par ${c?.par ?? 4}.` : `Hole ${n}, par ${c?.par ?? 4}.`;
  };
  // NHR: an old distance must never sit beside a new one
  const fresh = said && !(said.at && rd && adviceExpired(said.at, rd.at, said.within)) ? said : null;
  // NHR: with no position the map is shorter, so the reason and the button to fix it are on the screen
  const mapH = rd ? Math.max(330, Math.min(440, screenH * 0.46)) : 250;
  const map = banned ? null : (
    <View>
      <HoleMap hole={hole} height={mapH} inset={138} marks units={u} player={rd?.at ?? null} pin={pinAt} band={range} oval={riskOk && model ? model : null} tap={tap} onTap={setTap} plain={s.saver} facing={ahead} />
      <View pointerEvents="none" style={{ position: "absolute", left: 18, top: 18, width: 168 }}>
        {rd ? <Yardage rd={rd} units={u} poor={PHRASES[s.lang].poorGps} /> : (
          <View style={{ width: 138 }}>
            <T size={20} weight="800" tight>{away ? "Not at this hole" : app.gps === "denied" || app.gps === "off" ? "No location" : "Finding you"}</T>
            <T size={14} style={{ marginTop: 6 }}>{away ? PHRASES[s.lang].offHole.replace(/^[^,]+, (so|jadi) /, "").replace(/^./, (c) => c.toUpperCase()) : app.gps === "denied" || app.gps === "off" ? "No distances without your location. Nothing is guessed." : "Distances appear when GPS is ready. Nothing is guessed."}</T>
          </View>
        )}
      </View>
      {rd ? <View pointerEvents="none" style={{ position: "absolute", left: 18, bottom: 16, width: 130 }}><T size={14} weight="600">{rd.poor ? "Weak GPS" : "GPS good"}</T><T size={14}>Community map</T></View> : null}
    </View>
  );
  const onHero = fresh?.club ? p.onAccent : p.ink;
  const answer = fresh ? (
    <Rise key={fresh.shownAt}><View accessibilityLiveRegion="polite" style={{ backgroundColor: fresh.club ? p.accent : p.surface, borderRadius: radius.md, paddingLeft: 18, paddingRight: 8, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ flex: 1 }}>
        {fresh.club ? <T size={30} weight="800" tight color={onHero} style={{ letterSpacing: -0.6 }}>{fresh.club}</T> : null}
        <T size={fresh.club ? 15 : 17} weight={fresh.club ? "500" : "600"} color={onHero}>{fresh.club ? fresh.text.slice(fresh.club.length + 2) : fresh.text}</T>
      </View>
      {fresh.why.length ? <Pressable accessibilityRole="button" accessibilityLabel="Why?" onPress={() => { setWhy(true); setSaid((x) => (x ? { ...x, opened: true } : x)); }} style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: radius.sm + 2, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: onHero }}><T size={16} weight="700" color={onHero}>Why?</T></Pressable> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Close the answer" onPress={() => { if (said && !said.opened && Date.now() - said.shownAt < 4000) app.noteIgnored(); setSaid(null); }} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}><Icon name="close" size={20} color={onHero} width={2.4} /></Pressable>
    </View></Rise>
  ) : null;
  return (
    <Screen dock={answer} bleed={(
      <>
        <Row style={{ justifyContent: "space-between", paddingHorizontal: 10, paddingBottom: 8 }}>
          <IconButton name="back" label="Previous hole" onPress={() => go(-1)} disabled={idx <= 0} />
          <View style={{ alignItems: "center" }}>
            <H2>{`Hole ${hole.n}`}</H2>
            <T size={15} muted>{`Par ${hole.par}, index ${hole.strokeIndex ?? "-"}${len ? `, ${show(len, u)} ${u}` : ""}`}</T>
          </View>
          <IconButton name="next" label="Next hole" onPress={() => go(1)} disabled={idx >= order.length - 1} />
        </Row>
        {map}
      </>
    )} footer={
      shot ? (
        <>
          <Button flex={2} title="My ball is here" onPress={ball} />
          <Button flex={1} kind="alt" title="Cancel" onPress={() => setShot(null)} />
        </>
      ) : banned ? (
        <>
          <Button flex={1} title={`Score hole ${hole.n}`} onPress={() => setScoring(true)} />
          <IconButton tone="filled" name="mic" label={hub.live ? "Turn the microphone off" : "Talk to the caddy"} onPress={() => (s.voice.stayOn ? hub.setLive(!hub.live) : hub.setOpen(true))} />
        </>
      ) : (
        <>
          <IconButton tone="filled" name="mic" label={hub.live ? "Turn the microphone off" : "Talk to the caddy"} onPress={() => (s.voice.stayOn ? hub.setLive(!hub.live) : hub.setOpen(true))} />
          <Button flex={1.5} title="What club?" onPress={() => void ask()} />
          <Button flex={1} kind="alt" title="Log shot" label="Log a shot from here" onPress={() => rd && model ? setShot({ club: model.club, from: rd.at, tee: haversine(rd.at, hole.tee ?? rd.at) < 30 }) : setStuck(true)} />
        </>
      )
    }>
      {banned ? <Card><T weight="700">Scoring only</T><Small>The Committee has banned distance devices for this round.</Small></Card> : null}
      {shot ? <Card tone="selected" style={{ marginTop: 0, marginBottom: 12 }}><T weight="700">{`Logging your ${shot.club}`}</T><Small>Walk to your ball, then tap "My ball is here".</Small></Card> : null}
      {via ? (
        <Row style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <Row gap={14}><View><Num size={30}>{show(via.toPoint, u)}</Num><Small>to point</Small></View><View><Num size={30}>{show(via.onward, u)}</Num><Small>on to pin</Small></View></Row>
          <Row><Button kind="alt" title="Set pin" label="Mark the pin at this point" onPress={() => { app.setPin(tap!); setTap(null); app.flash("Pin marked. Distances now go to your pin."); }} /><IconButton tone="filled" name="close" label="Clear the point" onPress={() => setTap(null)} /></Row>
        </Row>
      ) : null}
      {!rd && !banned && (away || app.gps !== "ok") ? <Card style={{ marginTop: 0, marginBottom: 12 }}><NoFix away={away} /></Card> : null}
      {app.demo.on ? <DemoWalk /> : null}
      {!banned ? (
        <Card onPress={() => setScoring(true)} label={`Score hole ${hole.n}`} style={{ marginTop: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View><T weight="700">Your score</T><Small>{mine?.strokes ? scoreName(mine.strokes, hole.par) : mine ? "Not recorded" : "Tap when you finish the hole"}</Small></View>
          {mine?.strokes ? <Num size={36}>{mine.strokes}</Num> : <T weight="700" color={p.accent}>Add</T>}
        </Card>
      ) : null}
      {!banned && !away ? <><H3>Pin position</H3><Track label="Pin position" options={[["front", "Front"], ["middle", "Middle"], ["back", "Back"]]} value={typeof app.pin === "object" ? ("marked" as "middle") : app.pin} onChange={(v) => app.setPin(v)} />{typeof app.pin === "object" ? <Small style={{ marginTop: 6 }}>Using the pin you marked.</Small> : null}</> : null}
      {riskOk && !away ? <><H3>Your club</H3><Seg scroll label="Club" options={app.models.map((m) => [m.club, m.club] as [string, string])} value={model?.club ?? ""} onChange={setClub} /></> : null}
      {riskOk && !away && model ? <Small style={{ marginTop: 8 }}>{model.count ? `The dashed oval is where your ${model.club} usually finishes, from ${model.count} logged ${model.count === 1 ? "shot" : "shots"} and your estimate.` : `The dashed oval is an estimate from the ${model.club} distance you gave. Log shots to make it yours.`}</Small> : null}
      {strat && riskOk && rd && haversine(rd.at, hole.tee ?? rd.at) < 40 ? (
        <Card><T weight="700">From your tee shots here</T><Small>{strat.kind === "none" ? (strat.reason === "learning" ? "Still learning. Each club needs 8 plays on this hole." : "Not available in this round.") : strat.kind === "explore" ? `Relaxed round: try ${strat.club} to learn more. ${strat.best} is your most proven club so far.` : `Your most proven club here: ${strat.club}. It has made par or better most often in your plays.`}{untested.length && s.mode !== "competition" ? ` Not tried here yet: ${untested.join(", ")}.` : ""}</Small></Card>
      ) : null}
      {rd && !banned ? (
        <>
          <H3>{riskOk && model ? `Hazards with your ${model.club}` : "Hazards ahead"}</H3>
          <HazardList list={rd.hazards} units={u} risk={riskOk} />
          <Row style={{ marginTop: 14 }}>
            <Button flex={1} kind="alt" icon="sound" title="Distances" onPress={() => tell(distancesMessage(rd, s))} />
            {riskOk ? <Button flex={1} kind="alt" title="Lay up?" onPress={() => { const m = layupMessage(rd, app.models, s); if (m) tell(m); else app.flash("You can reach the green from here"); }} /> : null}
          </Row>
        </>
      ) : null}
      {(hole.checks ?? []).length ? <Small style={{ marginTop: 18 }}>Some map details on this hole still need checking on the course. Trust what you see first.</Small> : null}
      <Sheet open={stuck && !rd} onClose={() => setStuck(false)}>
        <NoFix away={away} onDone={() => setStuck(false)} />
        <Button style={{ marginTop: 10 }} kind="alt" title="Close" onPress={() => setStuck(false)} />
      </Sheet>
      <ScoreSheet cell={scoring ? { pid: "p1", hole: hole.n } : null} onClose={() => setScoring(false)} />
      <Sheet open={why} onClose={() => setWhy(false)}>
        <H2>Why?</H2>
        {(said?.why ?? []).map((w, i) => <T key={i} style={{ marginTop: 12 }}>{w}</T>)}
        <Button style={{ marginTop: 20 }} kind="alt" title="Close" onPress={() => setWhy(false)} />
      </Sheet>
      <Sheet open={!!miss} onClose={() => setMiss(null)}>
        <H2>Where did it finish?</H2>
        <T muted>{miss ? `${miss.club}, ${show(miss.d, u)} ${u}` : ""}</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
          {(["ok", "left", "right", "short", "long"] as const).map((v) => (
            <View key={v} style={{ width: v === "ok" ? "100%" : "47%", flexGrow: 1 }}><Button kind={v === "ok" ? "primary" : "alt"} title={v === "ok" ? "On target" : cap(v)} onPress={async () => {
              if (!miss) return;
              const side = v === "left" ? -12 : v === "right" ? 12 : 0;
              await app.logShot({ club: miss.club, length: Math.round(miss.d), side, ts: Date.now(), hole: hole.n, tee: miss.tee }, miss.tee ? v : undefined);
              app.flash(`${miss.club} logged at ${show(miss.d, u)} ${u}`);
              setMiss(null);
            }} /></View>
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}

function Debrief({ onNew }: { onNew: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const r = app.round!;
  const order = playOrder(r.holes, r.start);
  const ph = playingHandicap(app.course, r.tee, app.settings.handicapIndex);
  const cards = order.map((n) => app.course.cards.find((c) => c.hole === n)!);
  const scores = new Map(order.map((n) => [n, app.cards.get(cellKey("p1", n))?.strokes ?? null] as [number, number | null]));
  const s = summarise(cards, scores, ph);
  const putts = order.map((n) => app.cards.get(cellKey("p1", n))?.putts).filter((x): x is number => x != null);
  const worst = Object.entries(app.data.visits).map(([h, v]) => ({ h, v, way: tendency(v) })).find((x) => x.way);
  const summary = `MyCaddy score summary\n${app.course.pack.name}, ${r.tee} tees\nHoles: ${order.map((n) => `${n}:${scores.get(n) ?? "NR"}`).join(" ")}\nGross ${s.gross}, adjusted gross ${s.adjustedGross} (net double bogey cap)`;
  const top = Math.max(1, ...cards.map((c) => Math.abs((scores.get(c.hole) ?? c.par) - c.par)));
  return (
    <Screen footer={<Button title="New round" flex={1} onPress={() => void app.update({}).then(onNew)} />}>
      <H1>{s.holes ? "Round done" : "No scores saved"}</H1>
      <Row gap={28} style={{ marginTop: 14, alignItems: "flex-end" }}>
        <View><Num size={72}>{s.gross || "–"}</Num><Small>gross</Small></View>
        <View><Num size={40}>{s.holes ? (s.toPar === 0 ? "E" : `${s.toPar > 0 ? "+" : "−"}${Math.abs(s.toPar)}`) : "–"}</Num><Small>to par</Small></View>
        <View><Num size={40}>{putts.length ? (putts.reduce((a, b) => a + b, 0) / putts.length).toFixed(1) : "–"}</Num><Small>putts a hole</Small></View>
      </Row>
      {s.holes ? (
        <View accessible accessibilityLabel={cards.map((c) => `hole ${c.hole} ${scores.get(c.hole) ?? "not recorded"}`).join(", ")} style={{ marginTop: 24 }}>
          <View style={{ flexDirection: "row", height: 96, alignItems: "center", gap: 4 }}>
            <View style={{ position: "absolute", left: 0, right: 0, top: 47, height: 2, backgroundColor: p.line }} />
            {cards.map((c) => { const v = scores.get(c.hole); const d = v == null ? null : v - c.par; const h = d == null ? 0 : Math.max(4, (Math.abs(d) / top) * 44); return <View key={c.hole} style={{ flex: 1, height: 96 }}>{d == null ? null : <View style={{ position: "absolute", left: 0, right: 0, height: d === 0 ? 4 : h, top: d > 0 ? 48 - h : d === 0 ? 46 : 48, borderRadius: 2, backgroundColor: d < 0 ? p.danger : d === 0 ? p.muted : p.accent }} />}</View>; })}
          </View>
          <View style={{ flexDirection: "row", gap: 4 }}>{cards.map((c) => <View key={c.hole} style={{ flex: 1, alignItems: "center" }}><Num size={13} color={p.muted}>{c.hole}</Num></View>)}</View>
          <Small style={{ marginTop: 6 }}>Over par above the line, under par below.</Small>
        </View>
      ) : null}
      {s.holes ? null : <T muted style={{ marginTop: 18 }}>This round ended before a hole was scored, so there is nothing to share.</T>}
      {app.missed.items.length ? <><H3>While you played</H3><T>{sayMissed(app.missed.items, "all", false)}</T><Button style={{ marginTop: 8 }} kind="ghost" title="Clear calls and messages" onPress={() => app.missed.clear()} /></> : null}
      <H3>One lesson</H3>
      <T>{worst ? `On hole ${worst.h} you missed ${worst.way} on ${worst.v.filter((x) => x === worst.way).length} of ${worst.v.length} tee shots. Allow for that when you pick your target.` : "Log your tee shots next round and a pattern will show here."}</T>
      {s.holes ? <>
      <H3>For the MGA WHS app</H3>
      <T muted>{r.handicapRound ? "Played under the Rules. MyCaddy is not an official handicap, so post this score in the MGA WHS app." : "This round was played with caddy advice switched on, which the Rules do not allow in a handicap round."}</T>
      <Card><T size={14}>{summary}</T></Card>
      <Button style={{ marginTop: 10 }} kind="alt" title="Share summary" onPress={() => void app.shareText(summary)} />
      </> : null}
    </Screen>
  );
}
