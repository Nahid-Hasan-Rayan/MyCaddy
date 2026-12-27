// NHR - Nahid Hasan Rayan
// Rehearse.tsx: play any hole before the round with your own twin, or a changed one: the app suggests ways to play each shot, you try them, and it shows what each shot cost
import { useVoiceHandlers } from "../voiceHub";
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { Badge, Button, Card, Fold, H1, H2, H3, IconButton, Num, Row, Seg, Small, T, Track, useLook } from "../ui/kit";
import { Rise } from "../ui/motion";
import { radius } from "../ui/theme";
import { HoleMap } from "./HoleMap";
import { DayDials, Dial } from "./Lab";
import { TracerView } from "./TracerView";
import { centroidOf, fromMeters, shotTwin, toMeters, type LatLng } from "../engine";
import { CALM, howTo, type Day, type Hand } from "../core/lab";
import { planShot } from "../core/plan";
import { AS_LOGGED, isChanged, judge, lesson, placeFor, playShot, puttOut, tuned, waysToPlay, type Played, type Rehearsal, type Setup, type Stand, type Way } from "../core/rehearse";
import { teeSpot } from "../core/shot";
import { show } from "../core/settings";

const nothing = () => {};
// NHR: twins to try with one tap
const TWINS: { id: string; name: string; setup: Setup }[] = [
  { id: "me", name: "Me, as logged", setup: AS_LOGGED },
  { id: "good", name: "My good day", setup: { ...AS_LOGGED, longer: 3, wider: -30 } },
  { id: "bad", name: "My bad day", setup: { ...AS_LOGGED, longer: -6, wider: 35 } },
  { id: "right", name: "Missing right", setup: { ...AS_LOGGED, miss: 12 } },
  { id: "left", name: "Missing left", setup: { ...AS_LOGGED, miss: -12 } },
];

// NHR: rehearse screen; locked during a round, as Rule 4.3a allows no shot simulation then
export function Rehearse() {
  const app = useApp();
  if (app.simLocked) {
    return (
      <View>
        <H1>Rehearse a hole</H1>
        <Card><T weight="700">Not during a round</T><Small>The Rules of Golf (Rule 4.3a) do not allow shot simulation during a round. Rehearse before the next one.</Small>{app.round?.demo ? null : <Button style={{ marginTop: 12 }} kind="alt" icon="play" title="Try it in demo mode" onPress={() => app.setGuide(true)} />}</Card>
      </View>
    );
  }
  return <Stage />;
}

function Stage() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings, u = s.units;
  const hand: Hand = s.hand === "left" ? -1 : 1;
  const [picked, setN] = useState(1);
  const n = useDeferredValue(picked);
  const [setup, setSetup] = useState<Setup>(AS_LOGGED);
  const [twin, setTwin] = useState<string | null>("me");
  const [day, setDay] = useState<Day>(CALM);
  // NHR: while a finger is on a dial the numbers wait, so the dial itself never stutters
  const [held, setHeld] = useState(false);
  const kept = useRef<{ setup: Setup; day: Day }>({ setup, day });
  if (!held && (kept.current.setup !== setup || kept.current.day !== day)) kept.current = { setup, day };
  const use = useDeferredValue(kept.current);
  const hole = app.course.pack.holes.find((h) => h.n === n)!;
  const pin = useMemo(() => centroidOf(hole.green), [hole]);
  const tee = useMemo(() => teeSpot(hole, hole.lengths?.[s.tee] ?? null) ?? hole.tee ?? (hole.green[0] as LatLng), [hole, s.tee]);
  const r = useMemo<Rehearsal>(() => ({ hole, pin, models: tuned(app.models, use.setup), handicap: s.handicapIndex, day: use.day, shape: use.setup.shape, hand }), [hole, pin, app.models, use, s.handicapIndex, hand]);
  const first = useMemo<Stand>(() => ({ at: tee, lie: "fairway", strokes: 0, done: false }), [tee]);
  const [played, setPlayed] = useState<Played[]>([]);
  const [show3, setShow3] = useState<Played | null>(null);
  const [go, setGo] = useState(0);
  const again = () => { setPlayed([]); setShow3(null); };
  useEffect(again, [hole]);
  const stand = played[played.length - 1]?.to ?? first;
  const ways = useMemo(() => (stand.done || stand.lie === "green" ? [] : waysToPlay(r, stand)), [r, stand]);
  const [mine, setMine] = useState<{ club: string; aim: number } | null>(null);
  const [at, setAt] = useState(0);
  useEffect(() => { setMine(null); setAt(0); }, [ways]);
  const toPin = toMeters(stand.at, pin), straight = Math.atan2(toPin.x, toPin.y), D = Math.hypot(toPin.x, toPin.y);
  const chosen: Way | undefined = useMemo(() => {
    if (!mine) return ways[Math.min(at, ways.length - 1)];
    const w = judge(r, stand, mine.club, straight);
    return { ...judge(r, stand, mine.club, straight + Math.atan2(mine.aim, Math.min(D, w.length))), right: mine.aim };
  }, [mine, ways, at, r, stand, straight, D]);
  const value = useMemo(() => (played.length ? 0 : ways[0]?.strokes ?? 0), [ways, played.length]);
  const start = useRef(0);
  if (value) start.current = value;
  const model = r.models.find((m) => m.club === chosen?.club) ?? r.models[0]!;
  const pace = useDeferredValue(chosen);
  const dots = useMemo(() => {
    if (!pace || pace.kind !== "full" || show3) return undefined;
    const m = r.models.find((x) => x.club === pace.club) ?? r.models[0]!;
    const aim = fromMeters(stand.at, Math.sin(pace.angle) * pace.length, Math.cos(pace.angle) * pace.length);
    return planShot(hole, stand.at, aim, { ...m, mean: pace.length }, 160, 5).dots.map((d) => ({ at: d.at, bad: d.where === "water" || d.where === "bunker" || d.where === "ob" }));
  }, [pace, hole, stand, r, show3]);
  const hit = () => {
    if (!chosen) return;
    const x = playShot(r, stand, chosen, Math.random);
    setPlayed([...played, x]);
    setShow3(x.flight ? x : null);
    setGo((k) => k + 1);
    app.haptic();
  };
  useVoiceHandlers({ shot: () => (stand.done ? again() : stand.lie === "green" ? putt() : hit(), "") }, 5);
  const putt = () => { setPlayed([...played, puttOut(r, stand, Math.random)]); setShow3(null); app.haptic(); };
  const place = useMemo(() => (show3 ? placeFor(hole, pin, show3.from.at, show3.angle) : null), [show3, hole, pin]);
  const last = played[played.length - 1];
  const end = stand.done ? lesson(played, hole.par, start.current) : null;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const change = (x: Partial<Setup>, hold = false) => { setTwin(null); setHeld(hold); setSetup((o) => ({ ...o, ...x })); };
  const side = (x: number) => (Math.abs(x) < 3 ? "straight at the flag" : `${show(Math.abs(x), u)} ${u} ${x > 0 ? "right" : "left"} of the flag`);
  const told = (x: Played) => (x.left > 0.5 ? `${x.text} ${show(x.left, u)} ${u} to the pin.` : x.text);
  const reset = () => { setTwin("me"); setSetup(AS_LOGGED); setDay(CALM); };
  return (
    <View>
      <Row style={{ justifyContent: "space-between" }}>
        <IconButton name="back" label="Rehearse the hole before" disabled={picked <= 1} onPress={() => setN(picked - 1)} />
        <H2>{`Hole ${picked}`}</H2>
        <IconButton name="next" label="Rehearse the next hole" disabled={picked >= app.course.pack.holes.length} onPress={() => setN(picked + 1)} />
      </Row>
      <View style={{ marginTop: 10 }}><Seg scroll label="Twin to play with" options={TWINS.map((t) => [t.id, t.name] as [string, string])} value={twin} onChange={(id) => { setTwin(id); setHeld(false); setSetup(TWINS.find((t) => t.id === id)!.setup); }} /></View>

      <View style={{ marginTop: 16 }}>
        {show3?.flight && place ? (
          <TracerView place={place} flight={show3.flight} target={Math.max(40, Math.round(show3.flight.total))} units={u} play={go} label={`${show3.club}. ${told(show3)}`} />
        ) : (
          <View style={{ borderRadius: radius.lg, overflow: "hidden" }}>
            <HoleMap hole={hole} height={330} player={stand.at} pin={pin} oval={null} tap={null} aim={chosen && chosen.kind === "full" ? fromMeters(stand.at, Math.sin(chosen.angle) * chosen.length, Math.cos(chosen.angle) * chosen.length) : null} onTap={stand.done || stand.lie === "green" || chosen?.kind !== "full" ? nothing : (q) => { const v = toMeters(stand.at, q), d = Math.hypot(v.x, v.y); if (d > 20) setMine({ club: chosen.club, aim: Math.round(Math.max(-60, Math.min(60, Math.tan(Math.max(-0.7, Math.min(0.7, turnBetween(straight, Math.atan2(v.x, v.y))))) * Math.min(D, chosen.length)))) }); }} units={u} dots={dots} />
          </View>
        )}
      </View>
      {last ? (
        <Rise key={played.length}>
          <Card tone={last.cost > 0.5 ? "warn" : last.cost < -0.1 ? "selected" : undefined}>
            <Row style={{ justifyContent: "space-between" }}><T weight="800" style={{ flex: 1 }}>{`Shot ${played.length}, ${last.club}`}</T><T weight="700" color={last.cost > 0.5 ? p.danger : p.accent}>{last.cost > 0.05 ? `cost ${last.cost.toFixed(1)}` : last.cost < -0.05 ? `gained ${(-last.cost).toFixed(1)}` : "as expected"}</T></Row>
            <T>{told(last)}</T>
            {show3 ? <Row gap={8} style={{ marginTop: 10 }}><Button flex={1} kind="alt" title="Watch again" icon="refresh" onPress={() => setGo((k) => k + 1)} /><Button flex={1} title={stand.done ? "See the hole" : "Next shot"} onPress={() => setShow3(null)} /></Row> : null}
          </Card>
        </Rise>
      ) : null}

      {end ? (
        <Card tone="selected">
          <Row gap={14}><Num size={52}>{end.total}</Num><T style={{ flex: 1 }}>{end.text}</T></Row>
          {played.map((x, i) => <Row key={i} style={{ justifyContent: "space-between", minHeight: 34 }}><Small style={{ flex: 1 }}>{`${i + 1}. ${x.club}. ${told(x)}`}</Small><T size={14} weight="700" color={i === end.worst ? p.danger : p.muted}>{Math.abs(x.cost) < 0.05 ? "0.0" : `${x.cost > 0 ? "+" : ""}${x.cost.toFixed(1)}`}</T></Row>)}
          <Button style={{ marginTop: 12 }} title="Play it again" icon="refresh" onPress={again} />
        </Card>
      ) : show3 ? null : stand.lie === "green" ? (
        <Button style={{ marginTop: 12 }} title={`Putt from ${show(D, u)} ${u}`} onPress={putt} />
      ) : (
        <>
          <H3>{played.length ? `${show(D, u)} ${u} to go. Ways to play it` : `Par ${hole.par}, ${show(D, u)} ${u}. Ways to play it`}</H3>
          {ways.map((w, i) => {
            const on = !mine && at === i, bad = w.risk.water + w.risk.ob;
            return (
              <Card key={w.club} label={`${w.name}, ${w.club}`} tone={on ? "selected" : undefined} onPress={() => { setMine(null); setAt(i); }}>
                <Row style={{ justifyContent: "space-between" }}>
                  <View style={{ flex: 1 }}><Row gap={8}><T weight="800">{w.club}</T><Badge text={w.name} tone={i ? "normal" : "gold"} /></Row>
                    <Small style={{ marginTop: 4 }}>{w.kind === "full" ? `Aim ${side(w.right)}. ${bad >= 0.03 ? `${pct(bad)} water or out. ` : ""}${w.risk.bunker >= 0.05 ? `${pct(w.risk.bunker)} sand. ` : ""}${w.risk.trees >= 0.05 ? `${pct(w.risk.trees)} trees. ` : ""}${bad < 0.03 && w.risk.bunker < 0.05 && w.risk.trees < 0.05 ? "Little trouble." : ""}` : "Land it on the green and let it roll."}</Small></View>
                  <View style={{ alignItems: "flex-end" }}><Num size={28} color={i ? p.ink : p.accent}>{w.strokes.toFixed(1)}</Num><Small>{i ? `+${Math.max(0, w.strokes - ways[0]!.strokes).toFixed(1)}` : "strokes to finish"}</Small></View>
                </Row>
              </Card>
            );
          })}
          {chosen?.kind === "full" ? (
            <View style={{ backgroundColor: p.surface, borderRadius: radius.md, padding: 16, marginTop: 10, gap: 10 }}>
              <T weight="700">Or your own idea</T>
              <Seg scroll label="Club" options={r.models.map((m) => [m.club, m.club] as [string, string])} value={chosen.club} onChange={(club) => setMine({ club, aim: Math.round(mine?.aim ?? chosen.right) })} />
              <Dial label="Aim" value={Math.max(-60, Math.min(60, Math.round(mine?.aim ?? chosen.right)))} max={60} step={2} unit=" m" none="At the flag" ends={["Left", "Right"]} onChange={(aim) => setMine({ club: chosen.club, aim })} onDone={nothing} />
              {mine ? <T weight="600" color={chosen.strokes - ways[0]!.strokes > 0.25 ? p.danger : p.ink}>{chosen.strokes - ways[0]!.strokes < 0.05 ? "As good as the best I found." : `${(chosen.strokes - ways[0]!.strokes).toFixed(1)} strokes more than the best I found. ${pct(chosen.risk.water + chosen.risk.ob)} water or out, ${pct(chosen.risk.bunker)} sand, ${pct(chosen.risk.trees)} trees.`}</T> : <Small>Pick a club, turn the aim, or tap the map.</Small>}
            </View>
          ) : null}
          <Button style={{ marginTop: 12 }} title={chosen ? `Hit the ${chosen.club}` : "No shot from here"} disabled={!chosen} onPress={hit} />
          {chosen?.kind === "full" ? (
            <Fold title={`How to hit this ${chosen.club}`} summary={setup.shape === "straight" ? "Set up, swing, strike" : `With a ${setup.shape}`}>
              {howTo(shotTwin(model.club, model).swing).filter((x) => x.step !== "Face").map((x) => <View key={x.step} style={{ marginBottom: 8 }}><T weight="700">{x.step}</T><T size={16}>{x.text}</T></View>)}
              <View><T weight="700">Shape</T><T size={16}>{setup.shape === "straight" ? "Feet, face and path at your aim point." : `Feet and path a little ${(setup.shape === "draw") === (hand === 1) ? "right" : "left"} of your aim point, face halfway between the path and the target. The ball starts there and comes back.`}</T></View>
            </Fold>
          ) : null}
          {played.length ? <Button kind="ghost" title="Start the hole again" onPress={again} /> : null}
        </>
      )}
      <Fold title="Change the twin and the day" summary={`${isChanged(setup) ? "A twin of your own making" : "Your twin as logged"}, ${day === CALM ? "calm day" : "your weather"}`}>
        <View style={{ gap: 8 }}>
          <Dial label="Distance" value={setup.longer} max={20} step={1} unit="%" none="As logged" ends={["Shorter", "Longer"]} onChange={(longer) => change({ longer }, true)} onDone={() => setHeld(false)} />
          <Dial label="Spread" value={setup.wider} max={50} step={5} unit="%" none="As logged" ends={["Steadier", "Wilder"]} onChange={(wider) => change({ wider }, true)} onDone={() => setHeld(false)} />
          <Dial label="Usual miss at 150 m" value={setup.miss} max={25} step={1} unit=" m" none="As logged" ends={["Left", "Right"]} onChange={(miss) => change({ miss }, true)} onDone={() => setHeld(false)} />
          <T weight="600">Shape to play</T>
          <Track label="Shape" options={[["draw", "Draw"], ["straight", "Straight"], ["fade", "Fade"]]} value={setup.shape} onChange={(shape) => change({ shape })} />
          <DayDials day={day} lie={false} change={(x, hold) => { setHeld(!!hold); setDay((o) => ({ ...o, ...x })); }} done={() => setHeld(false)} />
          <Small>Wind is measured along the shot you are about to play. None of this changes the advice on the course; that always uses your real twin.</Small>
          {isChanged(setup) || day !== CALM ? <Button kind="ghost" title="Back to my real twin and a calm day" onPress={reset} /> : null}
        </View>
      </Fold>
      <Small style={{ marginTop: 16 }}>{`Strokes are averages for handicap ${s.handicapIndex} with this twin. In simulated rounds of this course, players who followed the first suggestion scored about two strokes lower than players who always aimed at the flag, and about the same as players who sensibly aimed down the middle.`}</Small>
    </View>
  );
}

// NHR: the smaller turn from one direction to another
const turnBetween = (a: number, b: number) => { const d = b - a; return Math.atan2(Math.sin(d), Math.cos(d)); };
