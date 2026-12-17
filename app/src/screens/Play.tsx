// NHR - Nahid Hasan Rayan
// Play.tsx: start a round, the hole view, the scorecard and the debrief
import React, { useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import Slider from "./Slider";
import { useApp } from "../state";
import { Badge, Button, Card, H1, H2, H3, Row, Screen, Seg, Sheet, Small, T, Toggle, useLook } from "../ui/kit";
import { playOrder, playingHandicap, holeLength } from "../core/course";
import { cellKey } from "../core/round";
import { isOffHole, readHole, pinPoint, shotProblem, viaPoint } from "../core/distance";
import { clubAdvice, distancesMessage, layupMessage, teeStrategy } from "../core/caddy";
import { parseScore } from "../core/voice";
import { PHRASES } from "../core/phrases";
import { show } from "../core/settings";
import { band, centroidOf, estimateScore, haversine, netDoubleBogey, stablefordPoints, strokesReceived, summarise, matchState, type LatLng } from "../engine";
import { HoleMap } from "./HoleMap";

type View_ = "hole" | "card" | "debrief";

// NHR: play screen
export function Play() {
  const app = useApp();
  const [view, setView] = useState<View_>("hole");
  if (!app.round || app.round.ended) return app.round?.ended && view === "debrief" ? <Debrief onNew={() => setView("hole")} /> : <Start onStarted={() => setView("hole")} lastEnded={!!app.round?.ended} onDebrief={() => setView("debrief")} />;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>
        <Seg label="Round view" options={[["hole", "Hole"], ["card", "Scorecard"]]} value={view === "debrief" ? "card" : view} onChange={setView} />
      </View>
      {view === "hole" ? <Hole /> : <Scorecard onEnd={() => setView("debrief")} />}
    </View>
  );
}

function Start({ onStarted, lastEnded, onDebrief }: { onStarted: () => void; lastEnded: boolean; onDebrief: () => void }) {
  const app = useApp();
  const { p } = useLook();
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
  const due = app.data.recall.filter((c) => c.dueAt <= Date.now()).length;
  return (
    <Screen footer={<Button title="Tee off" flex={1} onPress={async () => { await app.update({ tee }); await app.startRound({ tee, holes, start, format, handicapRound: hcpRound, teeTime, others: others.split(",").map((x) => x.trim()) }); onStarted(); }} />}>
      <Card tone="hero">
        <T color={p.onAccent} style={{ opacity: 0.85 }} size={14}>Ready when you are</T>
        <T color={p.onAccent} size={28} weight="800">{est.expected} expected</T>
        <T color={p.onAccent} style={{ opacity: 0.85 }} size={14}>{`Range ${est.low} to ${est.high} at ${app.course.pack.name.split(" ").slice(0, 2).join(" ")}, ${tee} tees, playing handicap ${ph}. ${est.basis === "handicap" ? "From your handicap: play 3 full rounds to personalise." : `From your last ${est.rounds} rounds.`}`}</T>
      </Card>
      {lastEnded ? <Button kind="alt" title="See the last round's debrief" onPress={onDebrief} /> : null}
      {due ? <Card><T weight="800">{due} recall question{due > 1 ? "s" : ""} due</T><Small>Open Improve, Recall. Answering from memory makes a lesson stick.</Small></Card> : null}
      <H3>Course</H3>
      <Card tone="selected"><T weight="800">{app.course.pack.name}</T><Small>{`18 holes, par ${app.course.par}, ${show(total, s.units)} ${s.units} from ${tee}`}</Small><Row style={{ marginTop: 6 }}><Badge text="Map: community" /><Badge text="Scorecard checked" /></Row></Card>
      <H3>Tees</H3>
      <Seg label="Tees" options={app.course.tees.map((t) => [t, t[0]!.toUpperCase() + t.slice(1)] as [string, string])} value={tee} onChange={setTee} />
      <H3>Tee time</H3>
      <Seg label="Tee time" options={[["07:30", "Morning"], ["13:40", "Afternoon"]]} value={teeTime} onChange={setTeeTime} />
      {teeTime >= "12:00" ? <Small>Afternoon rounds often meet thunderstorms. The safety centre is one tap away.</Small> : null}
      <H3>Holes and start</H3>
      <Row><Seg label="Holes" options={[[18, "18"], [9, "9"]]} value={holes} onChange={setHoles} /><Seg label="Start" options={[[1, "From 1"], [10, "From 10"]]} value={start} onChange={setStart} /></Row>
      <H3>Format</H3>
      <Seg label="Format" options={[["stroke", "Stroke"], ["stableford", "Stableford"], ["match", "Match"]]} value={format} onChange={setFormat} />
      <H3>Playing partners (optional)</H3>
      <TextInput accessibilityLabel="Playing partners, separated by commas" placeholder="Ahmad, Mei Ling" placeholderTextColor={p.muted} value={others} onChangeText={setOthers} style={{ fontSize: 17, color: p.ink, borderWidth: 1, borderColor: p.line, borderRadius: 12, padding: 12, minHeight: 48 }} />
      <H3>Mode</H3>
      <Seg label="Mode" options={[["learn", "Learn"], ["relax", "Relax"], ["play", "Play"], ["practice", "Practice"], ["competition", "Competition"]]} value={s.mode} onChange={(v) => void app.update({ mode: v })} />
      <Toggle label="This round counts for my handicap" hint="Plays under the Rules: no advice, distances only" value={hcpRound} onChange={setHcpRound} />
      {(hcpRound || s.mode === "competition") && <Toggle label="Committee allows distance devices" hint="Local Rule G-5; off means scoring only" value={s.distanceAllowed} onChange={(v) => void app.update({ distanceAllowed: v })} />}
    </Screen>
  );
}

function Hole() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const r = app.round!;
  const hole = app.course.pack.holes.find((h) => h.n === r.current)!;
  const order = playOrder(r.holes, r.start);
  const idx = order.indexOf(r.current);
  const [club, setClub] = useState<string | null>(null);
  const [tap, setTap] = useState<LatLng | null>(null);
  const [shot, setShot] = useState<{ club: string; from: LatLng; tee: boolean } | null>(null);
  const [miss, setMiss] = useState<{ club: string; d: number; tee: boolean } | null>(null);
  const model = useMemo(() => {
    const pre = app.fixes.position();
    const pickFrom = pre ? haversine(pre.at, centroidOf(hole.green)) : 0;
    const name = club ?? [...app.models].sort((a, b) => Math.abs(a.mean - pickFrom) - Math.abs(b.mean - pickFrom))[0]?.club;
    return app.models.find((m) => m.club === name) ?? null;
  }, [club, app.models, app.version, hole]);
  const rd = readHole(hole, app.fixes, app.pin, model ? { mean: model.mean, sd: model.sd, across: model.across } : null);
  const away = isOffHole(hole, app.fixes);
  const noFix = away ? PHRASES[s.lang].offHole : "Waiting for GPS";
  const ctx = app.outCtx();
  const banned = (ctx.handicapRound || ctx.mode === "competition") && !ctx.distanceAllowed;
  const riskOk = !(ctx.handicapRound || ctx.mode === "competition");
  const pinAt = rd ? pinPoint(hole, rd.at, app.pin) : centroidOf(hole.green);
  const via = tap && rd ? viaPoint(rd.at, tap, pinAt) : null;
  const strat = teeStrategy(app.data.arms[String(hole.n)], ctx.handicapRound ? "competition" : s.mode, riskOk, hole.n, Math.floor(Date.now() / 86400000));
  const u = s.units;
  const len = holeLength(hole, r.tee);
  const go = (k: number) => {
    const n = order[idx + k];
    if (n) {
      setClub(null);
      setTap(null);
      setShot(null);
      app.goHole(n);
    }
  };
  const ask = () => {
    if (!rd || !model) return app.flash(rd ? "Pick a club" : noFix);
    const m = clubAdvice(rd, app.models, s, model.club);
    if (m) {
      const res = app.send(m);
      if (res === "sent" && s.routine) app.send({ type: "routine", text: PHRASES[s.lang].routine, facts: [] });
      app.flash(app.outbox.transcript[app.outbox.transcript.length - 1]?.text ?? "");
    }
  };
  return (
    <Screen footer={
      shot ? (
        <>
          <Button flex={2} title="My ball is here" onPress={() => { if (!rd) return app.flash(noFix); const d = haversine(shot.from, rd.at); const bad = shotProblem(d); if (bad) return app.flash(bad === "short" ? "Walk to your ball first" : "Too far for one shot, so it was not saved"); setMiss({ club: shot.club, d, tee: shot.tee }); setShot(null); }} />
          <Button flex={1} kind="alt" title="Cancel" onPress={() => setShot(null)} />
        </>
      ) : (
        <>
          <Button flex={2} title="What club?" onPress={ask} disabled={banned} />
          <Button flex={1} kind="alt" title="+ Shot" label="Log a shot from here" onPress={() => rd && model ? setShot({ club: model.club, from: rd.at, tee: haversine(rd.at, hole.tee ?? rd.at) < 30 }) : app.flash(noFix)} />
        </>
      )
    }>
      <Row style={{ justifyContent: "space-between" }}>
        <Button kind="ghost" title="←" label="Previous hole" onPress={() => go(-1)} disabled={idx <= 0} />
        <View style={{ alignItems: "center" }}>
          <H2>Hole {hole.n}</H2>
          <Small>{`Par ${hole.par} · SI ${hole.strokeIndex ?? "-"}${len ? ` · ${show(len, u)} ${u} ${r.tee}` : ""}`}</Small>
        </View>
        <Button kind="ghost" title="→" label="Next hole" onPress={() => go(1)} disabled={idx >= order.length - 1} />
      </Row>
      {banned ? (
        <Card><T weight="800">Devices banned: scoring only</T><Small>The Committee has banned distance devices for this round.</Small></Card>
      ) : rd ? (
        <View>
          <Row style={{ justifyContent: "space-around", marginTop: 6 }}>
            {[["Front", rd.front], ["Pin", rd.pin], ["Back", rd.back]].map(([l, v]) => (
              <View key={l as string} style={{ alignItems: "center" }}>
                <T size={l === "Pin" ? 40 : 34} weight="800" color={l === "Pin" ? p.accent : undefined}>{show(v as number, u)}</T>
                <Small>{l as string}</Small>
              </View>
            ))}
          </Row>
          <Small center>{`± ${show(rd.giveOrTake, u)} ${u} · ${rd.poor ? "weak GPS" : "GPS ok"} · community map`}</Small>
          {rd.poor ? <Card tone="warn"><T>{PHRASES[s.lang].poorGps}</T></Card> : null}
        </View>
      ) : away ? (
        <Card tone="warn"><T weight="800">Not at this hole</T><Small>{PHRASES[s.lang].offHole}</Small></Card>
      ) : (
        <Card><T weight="800">Finding you</T><Small>{app.demo.on ? "Demo walk starting." : "Waiting for a GPS fix. Distances appear when it arrives; nothing is guessed."}</Small></Card>
      )}
      {app.demo.on ? (
        <Card>
          <Small>Demo walk along the hole</Small>
          <Slider value={app.demo.gps.progress} onChange={(v) => { app.demo.gps.progress = v; app.fixes.reset(); }} />
          <Toggle label="Under trees" value={app.demo.gps.trees} onChange={(v) => { app.demo.gps.trees = v; app.fixes.reset(); }} />
        </Card>
      ) : null}
      {!banned && <HoleMap hole={hole} player={rd?.at ?? null} pin={pinAt} oval={riskOk && model ? model : null} tap={tap} onTap={setTap} plain={s.saver} />}
      {via ? <Small center>{`${show(via.toPoint, u)} ${u} to the point, then ${show(via.onward, u)} ${u} to the pin`}</Small> : null}
      {!banned && <Seg label="Pin position" options={[["front", "Pin front"], ["middle", "Middle"], ["back", "Back"]]} value={typeof app.pin === "object" ? "middle" : app.pin} onChange={(v) => app.setPin(v)} />}
      {!banned && tap ? <Button kind="alt" title="Mark the pin here" onPress={() => { app.setPin(tap); setTap(null); app.flash("Pin marked: give or take drops"); }} /> : null}
      {riskOk && <Seg label="Club" options={app.models.map((m) => [m.club, m.club] as [string, string])} value={model?.club ?? ""} onChange={setClub} />}
      {strat && riskOk && rd && haversine(rd.at, hole.tee ?? rd.at) < 40 ? (
        <Card><T weight="800">Tee strategy from your rounds</T><Small>{strat.kind === "none" ? (strat.reason === "learning" ? "Still learning: 8 plays per club needed here." : "Not available in this round.") : strat.kind === "explore" ? `Relaxed round: try ${strat.club} to learn more. ${strat.best} leads so far.` : `${strat.club} gives you par or better most often here.`}</Small></Card>
      ) : null}
      {rd && !banned ? (
        <>
          <H3>{riskOk && model ? `Hazards with ${model.club}` : "Hazards"}</H3>
          {rd.hazards.slice(0, 5).map((h) => (
            <Row key={h.hazard.id} style={{ justifyContent: "space-between", minHeight: 44 }}>
              <View style={{ flex: 1 }}>
                <T>{h.hazard.type === "water" ? "Water" : "Bunker"}</T>
                <Small>{`reach ${show(h.near, u)}, carry ${show(h.far, u)} ${u}`}</Small>
              </View>
              {riskOk ? <Badge text={`${band(h.p)} ${Math.round(h.p * 100)}%`} tone={h.p > 0.3 ? "warn" : h.p >= 0.1 ? "gold" : "normal"} /> : null}
            </Row>
          ))}
          {rd.hazards.length === 0 ? <Small>Nothing in range.</Small> : null}
          {riskOk && model ? <Small>{model.count ? `The oval is where your ${model.club} usually finishes, from ${model.count} logged shots and your estimate.` : `The oval is an estimate from the ${model.club} distance you gave. Log shots to make it yours.`}</Small> : null}
          <Row style={{ marginTop: 8 }}>
            <Button flex={1} kind="alt" title="Distances" onPress={() => { app.send(distancesMessage(rd, s)); }} />
            <Button flex={1} kind="alt" title="Lay up?" disabled={!riskOk} onPress={() => { const m = layupMessage(rd, app.models, s); if (m) app.send(m); else app.flash("You can reach: no lay-up needed"); }} />
          </Row>
        </>
      ) : null}
      {(hole.checks ?? []).length ? <Card><T weight="800">Map not fully confirmed</T><Small>Some details on this hole still need checking on the course. Trust what you see first.</Small></Card> : null}
      <Sheet open={!!miss} onClose={() => setMiss(null)}>
        <H2>Where did it finish?</H2>
        <Small>{miss ? `${miss.club}, ${show(miss.d, u)} ${u}.` : ""}</Small>
        <Row style={{ flexWrap: "wrap" }}>
          {(["left", "ok", "right", "short", "long"] as const).map((v) => (
            <Button key={v} kind="alt" title={v === "ok" ? "On target" : v[0]!.toUpperCase() + v.slice(1)} onPress={async () => {
              if (!miss) return;
              const side = v === "left" ? -12 : v === "right" ? 12 : 0;
              const len = miss.d + (v === "short" ? 0 : 0);
              await app.logShot({ club: miss.club, length: Math.round(len), side, ts: Date.now(), hole: hole.n, tee: miss.tee }, miss.tee ? v : undefined);
              app.flash(`${miss.club} logged at ${show(miss.d, u)} ${u}`);
              setMiss(null);
            }} />
          ))}
        </Row>
      </Sheet>
    </Screen>
  );
}

function Scorecard({ onEnd }: { onEnd: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const r = app.round!;
  const order = playOrder(r.holes, r.start);
  const ph = playingHandicap(app.course, r.tee, app.settings.handicapIndex);
  const [cell, setCell] = useState<{ pid: string; hole: number; v: number | null; putts: number | null } | null>(null);
  const [said, setSaid] = useState("");
  const [readback, setReadback] = useState<{ pid: string; n: number; text: string } | null>(null);
  const cardOf = (n: number) => app.course.cards.find((c) => c.hole === n)!;
  const scoresFor = (pid: string) => new Map(order.map((n) => [n, app.cards.get(cellKey(pid, n))?.strokes ?? null] as [number, number | null]));
  const cards = order.map(cardOf);
  const mark = (v: number | null, par: number) => (v == null ? p.muted : v < par ? p.accent : v > par ? p.danger : p.ink);
  const sum = summarise(cards, scoresFor("p1"), ph);
  const match = r.format === "match" && r.players[1] ? matchState(cards, scoresFor("p1"), scoresFor(r.players[1].id), ph, ph) : null;
  const conflict = [...app.cards.entries()].find(([, c]) => c.conflict);
  return (
    <Screen footer={<Button flex={1} kind="alt" title="End round and debrief" onPress={async () => { await app.endRound(); onEnd(); }} />}>
      <Row style={{ justifyContent: "space-between" }}><T weight="800">{r.format === "stroke" ? "Stroke play" : r.format === "stableford" ? "Stableford" : "Match play"}</T><Small>{`Playing handicap ${ph}`}</Small></Row>
      {match ? <Card><T weight="800">{match.played ? (match.up === 0 ? "All square" : `${match.up > 0 ? "You" : r.players[1]!.name} ${Math.abs(match.up)} up`) : "No holes completed by both yet"}</T></Card> : null}
      {conflict ? (
        <Card tone="warn">
          <T weight="800">Two scores for one hole</T>
          <Small>Both are kept until you choose.</Small>
          <Row>{conflict[1].history.filter((e) => conflict[1].conflict!.includes(e.id)).map((e) => <Button key={e.id} flex={1} kind="alt" title={`${e.strokes} from ${e.editor}`} onPress={() => void app.resolve(e.playerId, e.hole, e.id)} />)}</Row>
        </Card>
      ) : null}
      <Row style={{ borderBottomWidth: 1, borderColor: p.line, paddingVertical: 4 }}>
        <View style={{ width: 34 }}><Small>Hole</Small></View><View style={{ width: 28 }}><Small>Par</Small></View><View style={{ width: 28 }}><Small>SI</Small></View>
        {r.players.map((pl) => <View key={pl.id} style={{ flex: 1, alignItems: "center" }}><Small>{pl.name}</Small></View>)}
      </Row>
      {order.map((n) => {
        const c = cardOf(n);
        return (
          <Row key={n} style={{ minHeight: 50, borderBottomWidth: 1, borderColor: p.line, backgroundColor: n === r.current ? p.surface2 : undefined }}>
            <T weight="800" style={{ width: 34 }}>{n}</T>
            <View style={{ width: 28 }}><Small>{String(c.par)}</Small></View><View style={{ width: 28 }}><Small>{String(c.strokeIndex)}</Small></View>
            {r.players.map((pl) => {
              const x = app.cards.get(cellKey(pl.id, n));
              return (
                <View key={pl.id} style={{ flex: 1, alignItems: "center" }}>
                  <Button kind="ghost" label={`${pl.name} hole ${n}`} title={x?.conflict ? "!" : x == null ? "+" : x.strokes == null ? "NR" : String(x.strokes)} onPress={() => setCell({ pid: pl.id, hole: n, v: x?.strokes ?? null, putts: x?.putts ?? null })} />
                  {x?.strokes != null ? <View style={{ height: 3, width: 18, borderRadius: 2, backgroundColor: mark(x.strokes, c.par), marginTop: -6 }} /> : null}
                </View>
              );
            })}
          </Row>
        );
      })}
      {sum.holes ? <Card><T weight="800">{r.format === "stableford" ? `${sum.points} points` : `${sum.gross} gross, ${sum.toPar > 0 ? "+" : ""}${sum.toPar || "level"} to par`}</T><Small>{`Net ${sum.net} · adjusted gross ${sum.adjustedGross} · ${sum.holes} holes. Not an official handicap.`}</Small></Card> : null}
      <H3>Say or type a score</H3>
      <Row>
        <TextInput accessibilityLabel="Score phrase" placeholder="Ahmad lima" placeholderTextColor={p.muted} value={said} onChangeText={setSaid} style={{ flex: 1, fontSize: 17, borderWidth: 1, borderColor: p.line, color: p.ink, borderRadius: 12, padding: 12, minHeight: 48 }} />
        <Button title="Check" onPress={() => {
          const res = parseScore(said, r.players);
          if (!res.ok) return app.flash(res.reason === "no_number" ? "No score heard" : res.reason === "no_player" ? "No player by that name" : res.reason === "ambiguous" ? "More than one player matches" : "Score out of range");
          const who = r.players.find((x) => x.id === res.playerId)!;
          const text = PHRASES[app.settings.lang].readback(who.me ? "You" : who.name, res.strokes, r.current);
          setReadback({ pid: res.playerId, n: res.strokes, text });
          app.send({ type: "scoring", text, facts: [res.strokes, r.current] });
        }} />
      </Row>
      <Sheet open={!!readback} onClose={() => setReadback(null)}>
        <H2>Did I hear that right?</H2>
        <T size={20}>{readback?.text}</T>
        <Row><Button flex={1} title="Yes, save" onPress={async () => { if (readback) await app.score(readback.pid, r.current, readback.n, { source: "voice" }); setReadback(null); setSaid(""); }} /><Button flex={1} kind="alt" title="No" onPress={() => setReadback(null)} /></Row>
      </Sheet>
      <Sheet open={!!cell} onClose={() => setCell(null)}>
        {cell ? (
          <>
            <H2>{`${r.players.find((x) => x.id === cell.pid)!.name}, hole ${cell.hole}`}</H2>
            <Small>{`Par ${cardOf(cell.hole).par} · you receive ${strokesReceived(ph, cardOf(cell.hole).strokeIndex)} here · Stableford ${cell.v ? stablefordPoints(cardOf(cell.hole), ph, cell.v) : "-"}`}</Small>
            <Row style={{ flexWrap: "wrap" }}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => <View key={v} style={{ width: "18%" }}><Button kind={cell.v === v ? "primary" : "alt"} title={String(v)} onPress={() => setCell({ ...cell, v })} /></View>)}
            </Row>
            <Small>Putts (optional)</Small>
            <Seg label="Putts" options={[[-1, "Skip"], [0, "0"], [1, "1"], [2, "2"], [3, "3"]]} value={cell.putts ?? -1} onChange={(v) => setCell({ ...cell, putts: v < 0 ? null : v })} />
            <Button title={`Save ${cell.v ?? ""}`} disabled={!cell.v} onPress={async () => { await app.score(cell.pid, cell.hole, cell.v, { putts: cell.putts }); setCell(null); }} />
            <Row>
              <Button flex={1} kind="alt" title="Not recorded" onPress={async () => { await app.score(cell.pid, cell.hole, null); setCell(null); }} />
              <Button flex={1} kind="alt" title={`Pick up (${netDoubleBogey(cardOf(cell.hole), ph)})`} onPress={async () => { await app.score(cell.pid, cell.hole, netDoubleBogey(cardOf(cell.hole), ph), { pickup: true }); setCell(null); }} />
            </Row>
            {(app.cards.get(cellKey(cell.pid, cell.hole))?.history ?? []).map((e) => <Small key={e.id}>{`${e.strokes ?? "NR"} · ${e.kind} · ${new Date(e.ts).toTimeString().slice(0, 5)} · ${e.editor}`}</Small>)}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function Debrief({ onNew }: { onNew: () => void }) {
  const app = useApp();
  const r = app.round!;
  const order = playOrder(r.holes, r.start);
  const ph = playingHandicap(app.course, r.tee, app.settings.handicapIndex);
  const cards = order.map((n) => app.course.cards.find((c) => c.hole === n)!);
  const scores = new Map(order.map((n) => [n, app.cards.get(cellKey("p1", n))?.strokes ?? null] as [number, number | null]));
  const s = summarise(cards, scores, ph);
  const putts = order.map((n) => app.cards.get(cellKey("p1", n))?.putts).filter((x): x is number => x != null);
  const worst = [...app.data.shots].length ? Object.entries(app.data.visits).find(([, v]) => v.length >= 3) : undefined;
  const summary = `MyCaddy score summary\n${app.course.pack.name}, ${r.tee} tees\nHoles: ${order.map((n) => `${n}:${scores.get(n) ?? "NR"}`).join(" ")}\nGross ${s.gross}, adjusted gross ${s.adjustedGross} (net double bogey cap)`;
  return (
    <Screen footer={<Button flex={1} title="New round" onPress={() => void app.update({}).then(onNew)} />}>
      <H1>Round debrief</H1>
      <Row>
        {[["gross", String(s.gross || "-")], ["to par", s.holes ? `${s.toPar > 0 ? "+" : ""}${s.toPar || "E"}` : "-"], ["putts per hole", putts.length ? (putts.reduce((a, b) => a + b, 0) / putts.length).toFixed(1) : "-"]].map(([l, v]) => (
          <Card key={l} style={{ flex: 1, alignItems: "center" }}><T size={24} weight="800">{v}</T><Small>{l}</Small></Card>
        ))}
      </Row>
      <Card><T weight="800">One lesson</T><Small>{worst ? `On hole ${worst[0]} your tee shots keep missing the same way. Aim one target away from that side next time.` : "Log tee shots to find a pattern."}</Small></Card>
      <Card>
        <T weight="800">For your MGA WHS app</T>
        <Small>{r.handicapRound ? "Played under the Rules. MyCaddy is not an official handicap: post this in the MGA WHS app." : "This round used caddy advice, which the Rules do not allow in a handicap round."}</Small>
        <T size={13} style={{ marginTop: 6 }}>{summary}</T>
        <Button kind="alt" title="Share summary" onPress={() => void app.shareText(summary)} />
      </Card>
    </Screen>
  );
}
