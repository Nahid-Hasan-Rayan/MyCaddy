// NHR - Nahid Hasan Rayan
// Improve.tsx: the golfer's bag as distances, the practice plan, tee strategy and recall cards
import React, { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Ellipse, Line } from "react-native-svg";
import { useApp } from "../state";
import { Badge, Button, Card, H1, H2, H3, Num, Row, Screen, Sheet, Small, T, Tabs, Track, useLook } from "../ui/kit";
import { Rise } from "../ui/motion";
import { radius } from "../ui/theme";
import { DRILLS, armSummary, drillMet, dueCards, practicePlan, MIN_PLAYS } from "../engine";
import { show } from "../core/settings";
import { driftNotes, type ClubModel } from "../core/twin";
import { golfStats, practiceStats } from "../core/history";
import { Lab } from "./Lab";
import { Rehearse } from "./Rehearse";
import { Rounds } from "./Rounds";
import { useViewRequest } from "../voiceHub";

type Sub = "lab" | "twin" | "rounds" | "plan" | "practice" | "strategy" | "recall";

// NHR: seven pages in three parts, so nothing is hidden at the end of a row
const PARTS: { id: string; name: string; pages: [Sub, string][] }[] = [
  { id: "sim", name: "Simulate", pages: [["lab", "Shot Lab"], ["plan", "Rehearse"]] },
  { id: "game", name: "My game", pages: [["twin", "Bag"], ["rounds", "Rounds"], ["strategy", "Tees"]] },
  { id: "practice", name: "Practice", pages: [["practice", "Drills"], ["recall", "Recall"]] },
];

// NHR: improve screen
export function Improve() {
  const app = useApp();
  const [sub, setSub] = useState<Sub>(() => (app.round && !app.round.ended ? "twin" : "lab"));
  useViewRequest("improve", (v) => setSub(v === "lab" ? "lab" : v === "bag" ? "twin" : v === "rounds" ? "rounds" : v === "tees" ? "strategy" : v === "practice" ? "practice" : v === "recall" ? "recall" : v === "plan" ? "plan" : "lab"));
  const part = PARTS.find((x) => x.pages.some(([v]) => v === sub))!;
  return (
    <Screen>
      <Track label="Improve section" options={PARTS.map((x) => [x.id, x.name] as [string, string])} value={part.id} onChange={(id) => setSub(PARTS.find((x) => x.id === id)!.pages[0]![0])} />
      <Tabs label={part.name} options={part.pages} value={sub} onChange={setSub} />
      <View style={{ height: 14 }} />
      <Rise key={sub}>
      {sub === "lab" ? <Lab /> : sub === "twin" ? <Bag /> : sub === "rounds" ? <Rounds /> : sub === "plan" ? <Rehearse /> : sub === "practice" ? <Practice /> : sub === "strategy" ? <Strategy /> : <Recall />}
      </Rise>
    </Screen>
  );
}

// NHR: every club on one distance scale, so gaps and overlaps in the bag are visible
function Bag() {
  const app = useApp();
  const { p, scale } = useLook();
  const u = app.settings.units;
  const [open, setOpen] = useState<string | null>(null);
  const [w, setW] = useState(200);
  const lo = Math.min(...app.models.map((m) => m.mean - m.sd)) - 5;
  const hi = Math.max(...app.models.map((m) => m.mean + m.sd)) + 5;
  const X = (d: number) => ((d - lo) / (hi - lo)) * w;
  const shots = app.data.shots.length;
  const m = app.models.find((x) => x.club === open);
  const drifts = useMemo(() => driftNotes(app.data.shots), [app.data.shots]);
  return (
    <View>
      <H1>Your bag</H1>
      <T muted>{shots ? `${shots} shots logged. Bars show where two in three shots finish.` : "No shots logged yet, so these are your own estimates. Bars show where two in three shots would finish."}</T>
      <View style={{ marginTop: 18, backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 6 }}>
        {app.models.map((x, i) => (
          <Pressable key={x.club} accessibilityRole="button" accessibilityLabel={`${x.club}, ${show(x.mean, u)} ${u}, give or take ${show(x.sd, u)}, ${x.count} shots`} onPress={() => setOpen(x.club)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", minHeight: 52, opacity: pressed ? 0.7 : 1, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg })}>
            <T weight="600" style={{ width: 74 * scale }} numberOfLines={1}>{x.club}</T>
            <View style={{ flex: 1, height: 20 }} onLayout={i === 0 ? (e) => setW(e.nativeEvent.layout.width) : undefined}>
              <View style={{ position: "absolute", left: X(x.mean - x.sd), width: X(x.mean + x.sd) - X(x.mean - x.sd), top: 5, height: 10, borderRadius: 5, backgroundColor: x.count ? p.green : p.line }} />
              <View style={{ position: "absolute", left: X(x.mean) - 2, width: 4, top: 1, height: 18, borderRadius: 2, backgroundColor: p.ink }} />
            </View>
            <Num size={24} style={{ width: 54, textAlign: "right" }}>{show(x.mean, u)}</Num>
          </Pressable>
        ))}
      </View>
      <Small style={{ marginTop: 8 }}>{`Distances in ${u === "m" ? "metres" : "yards"}. Grey bars are estimates. Tap a club to see its pattern.`}</Small>
      {drifts.map((d) => (
        <Card key={d.club} tone="warn"><T weight="700">{`Your ${d.club} has changed`}</T><Small>{`Your last 5 full shots average ${show(Math.abs(d.delta), u)} ${u} ${d.delta < 0 ? "shorter" : "longer"} than the 20 or more before them. Check your swing or the club before trusting the old number.`}</Small></Card>
      ))}
      <H3>How you miss</H3>
      {Object.entries(app.data.visits).length === 0 ? <T muted>Log tee shots and say where they finished. Your pattern on each hole shows here.</T> : null}
      {Object.entries(app.data.visits).map(([h, v]) => (
        <Row key={h} style={{ justifyContent: "space-between", minHeight: 56 }}>
          <View style={{ flex: 1 }}><T weight="600">{`Hole ${h}`}</T><Small>{v.map((x) => (x === "ok" ? "on target" : x)).join(", ")}</Small></View>
          <Button kind="ghost" title="Forget" label={`Forget hole ${h}`} onPress={() => void app.forgetHole(Number(h))} />
        </Row>
      ))}
      <Sheet open={!!m} onClose={() => setOpen(null)}>{m ? <Pattern m={m} /> : null}</Sheet>
    </View>
  );
}

// NHR: one club's shot pattern, drawn to the same scale in both directions
function Pattern({ m }: { m: ClubModel }) {
  const app = useApp();
  const { p } = useLook();
  const u = app.settings.units;
  const shots = app.data.shots.filter((s) => s.club === m.club).slice(-40);
  const W = 320;
  const H = 230;
  const reach = Math.max(2 * m.sd, 2 * m.across, ...shots.map((s) => Math.max(Math.abs(s.length - m.mean), Math.abs(s.side - m.bias))));
  const k = (H / 2 - 12) / Math.max(1, reach);
  const X = (side: number) => W / 2 + (side - m.bias) * k;
  const Y = (len: number) => H / 2 + (m.mean - len) * k;
  return (
    <View>
      <Row style={{ justifyContent: "space-between" }}><H2>{m.club}</H2><Badge text={m.quality === "starter" ? "Estimate" : m.quality === "learning" ? "Learning" : "Reliable"} tone={m.quality === "reliable" ? "normal" : "gold"} /></Row>
      <View style={{ backgroundColor: p.rough, borderRadius: radius.md, marginTop: 12 }}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          <Line x1={X(0)} y1={8} x2={X(0)} y2={H - 8} stroke={p.ink} strokeOpacity={0.35} strokeDasharray="3 5" />
          <Ellipse cx={X(m.bias)} cy={Y(m.mean)} rx={m.across * k * 2} ry={m.sd * k * 2} fill={p.green} fillOpacity={0.3} />
          <Ellipse cx={X(m.bias)} cy={Y(m.mean)} rx={m.across * k} ry={m.sd * k} fill={p.green} fillOpacity={0.8} />
          {shots.map((s, i) => <Circle key={i} cx={X(s.side)} cy={Y(s.length)} r={4} fill={p.ink} opacity={0.7} />)}
          <Circle cx={X(m.bias)} cy={Y(m.mean)} r={5} fill={p.pin} />
        </Svg>
      </View>
      <Row gap={28} style={{ marginTop: 16, alignItems: "flex-end" }}>
        <View><Num size={48}>{show(m.mean, u)}</Num><Small>{`${u} average`}</Small></View>
        <View><Num size={30}>{`±${show(m.sd, u)}`}</Num><Small>long or short</Small></View>
        <View><Num size={30}>{`±${show(m.across, u)}`}</Num><Small>left or right</Small></View>
      </Row>
      <T muted style={{ marginTop: 14 }}>{m.count ? `From ${m.count} shots and your estimate of ${show(m.stated, u)} ${u}.` : `Your estimate. Log 5 shots and your real distance counts for half.`}</T>
    </View>
  );
}

function Practice() {
  const app = useApp();
  const { p } = useLook();
  const g = golfStats(app.data.past, (h) => app.course.cards.find((c) => c.hole === h)?.par ?? 4);
  const { stats, own } = practiceStats(g, { fairways: [6, 14], greens: [4, 18], upDowns: [3, 12], putts: 34 });
  const plan = practicePlan(stats);
  const [drill, setDrill] = useState<string | null>(null);
  const [hits, setHits] = useState<number | null>(null);
  const d = DRILLS.find((x) => x.id === drill);
  const focus = plan.focus.map((f) => f.replace("_", " ")).join(" and ");
  return (
    <View>
      <H1>{focus[0]!.toUpperCase() + focus.slice(1)}</H1>
      <T muted>{own.length ? `Chosen from your own ${own.join(", ")} over ${g.rounds} ${g.rounds === 1 ? "round" : "rounds"}, and typical numbers for the rest.` : "Chosen from typical numbers, not from your own rounds yet."}</T>
      <T style={{ marginTop: 16 }}>Change drill after every ball. It feels harder, because you choose the shot fresh each time.</T>
      <View style={{ marginTop: 14, backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14 }}>
        {plan.drills.map((id, i) => {
          const x = DRILLS.find((q) => q.id === id)!;
          const last = app.data.practice.find((l) => l.drill === id);
          return (
            <Row key={id} style={{ minHeight: 84, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg }}>
              <View style={{ flex: 1 }}><T weight="700">{x.name}</T><Small>{`${x.need} of ${x.balls} on target${last ? `. Last time ${last.hits}` : ""}`}</Small></View>
              <Button kind="alt" title="Log" label={`Log ${x.name}`} onPress={() => { setDrill(id); setHits(null); }} />
            </Row>
          );
        })}
      </View>
      <Small style={{ marginTop: 10 }}>{`Repeat in ${plan.sessionsInDays.slice(0, -1).join(", ")} and ${plan.sessionsInDays[plan.sessionsInDays.length - 1]} days.`}</Small>
      <Sheet open={!!d} onClose={() => setDrill(null)}>
        {d ? (
          <>
            <H2>{d.name}</H2>
            <T muted>{`How many of ${d.balls} were on target?`}</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
              {Array.from({ length: d.balls + 1 }, (_, i) => (
                <Pressable key={i} accessibilityRole="radio" aria-checked={hits === i} accessibilityState={{ selected: hits === i }} accessibilityLabel={String(i)} onPress={() => setHits(i)} style={{ width: 58, height: 58, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: hits === i ? p.accent : p.surface }}><Num size={26} color={hits === i ? p.onAccent : p.ink}>{i}</Num></Pressable>
              ))}
            </View>
            <Button style={{ marginTop: 18 }} title={hits === null ? "Choose a number" : "Save session"} disabled={hits === null} onPress={async () => { if (hits === null) return; await app.logPractice(d.id, hits); app.flash(drillMet(d.id, hits) ? "Saved. Target met." : "Saved. Same target next time."); setDrill(null); }} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

function Strategy() {
  const app = useApp();
  const { p } = useLook();
  const holes = Object.keys(app.data.arms);
  return (
    <View>
      <H1>Best club off each tee</H1>
      <T muted>{`The caddy compares how you score with each tee club. It stays silent until a club has ${MIN_PLAYS} plays on that hole.`}</T>
      {holes.length === 0 ? <Card style={{ marginTop: 18 }}><T weight="700">Nothing to compare yet</T><T muted>On the tee, tap "Log shot". Then score the hole. Each pair counts as one play.</T></Card> : null}
      {holes.map((h) => (
        <View key={h}>
          <H3>{`Hole ${h}`}</H3>
          <View style={{ backgroundColor: p.surface, borderRadius: radius.md, padding: 14, gap: 14 }}>
            {Object.entries(app.data.arms[h]!).map(([c, a]) => {
              const o = armSummary(c, a);
              const pc = (x: number) => `${Math.round(x * 100)}%` as const;
              return (
                <View key={c}>
                  <Row style={{ justifyContent: "space-between" }}><T weight="600">{c}</T><Small>{`${o.plays} ${o.plays === 1 ? "play" : "plays"}`}</Small></Row>
                  <View style={{ height: 14, borderRadius: 7, backgroundColor: p.surface2, marginVertical: 6 }}>
                    <View style={{ position: "absolute", left: pc(o.low), width: pc(o.high - o.low), height: 14, borderRadius: 7, backgroundColor: p.green }} />
                    <View style={{ position: "absolute", left: pc(o.mean), width: 4, height: 14, marginLeft: -2, backgroundColor: p.ink }} />
                  </View>
                  <Small>{`Par or better ${pc(o.mean)}, likely between ${pc(o.low)} and ${pc(o.high)}`}</Small>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

function Recall() {
  const app = useApp();
  const due = dueCards(app.data.recall, Date.now(), 3);
  const [ans, setAns] = useState<{ id: string; right: boolean } | null>(null);
  const c = ans ? app.data.recall.find((x) => x.id === ans.id) : due[0];
  if (!c) return <View><H1>All caught up</H1><T muted>The next question comes back in a few days, just as you start to forget it.</T></View>;
  return (
    <View>
      <T muted>Answer from memory</T>
      <H2 style={{ marginTop: 4, marginBottom: 18 }}>{c.question}</H2>
      {ans ? (
        <>
          <T size={20} weight="700">{ans.right ? "Right." : `Not quite. ${c.options[c.answer]}.`}</T>
          <Button style={{ marginTop: 18 }} title="Continue" onPress={() => setAns(null)} />
        </>
      ) : (
        <View style={{ gap: 10 }}>{c.options.map((o, i) => <Button key={o} kind="alt" title={o} onPress={async () => setAns({ id: c.id, right: await app.answerRecall(c.id, i) })} />)}</View>
      )}
    </View>
  );
}
