// NHR - Nahid Hasan Rayan
// Improve.tsx: the golfer's twin, practice plan, tee strategy and recall cards
import React, { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Ellipse, Line } from "react-native-svg";
import { useApp } from "../state";
import { Badge, Button, Card, H2, H3, Row, Screen, Seg, Sheet, Small, T, useLook } from "../ui/kit";
import { DRILLS, armSummary, drillMet, dueCards, estimateScore, practicePlan, MIN_PLAYS } from "../engine";
import { playingHandicap } from "../core/course";
import { show } from "../core/settings";

type Sub = "twin" | "practice" | "strategy" | "recall";

// NHR: improve screen
export function Improve() {
  const [sub, setSub] = useState<Sub>("twin");
  return (
    <Screen>
      <H2>Improve</H2>
      <Seg label="Improve section" options={[["twin", "Twin"], ["practice", "Practice"], ["strategy", "Strategy"], ["recall", "Recall"]]} value={sub} onChange={setSub} />
      {sub === "twin" ? <Twin /> : sub === "practice" ? <Practice /> : sub === "strategy" ? <Strategy /> : <Recall />}
    </Screen>
  );
}

function Twin() {
  const app = useApp();
  const { p } = useLook();
  const u = app.settings.units;
  const [club, setClub] = useState("7-iron");
  const m = app.models.find((x) => x.club === club) ?? app.models[0]!;
  const shots = app.data.shots.filter((s) => s.club === m.club);
  const ph = playingHandicap(app.course, app.settings.tee, app.settings.handicapIndex);
  const est = estimateScore(app.course.cards, ph, app.data.rounds.filter((r) => r.holes === 18).map((r) => r.gross));
  const W = 320;
  const H = 200;
  const reach = Math.max(2 * m.sd, 2 * m.across, ...shots.slice(-40).map((s) => Math.max(Math.abs(s.length - m.mean), Math.abs(s.side - m.bias))));
  const k = (H / 2 - 12) / Math.max(1, reach);
  const X = (side: number) => W / 2 + (side - m.bias) * k;
  const Y = (len: number) => H / 2 + (m.mean - len) * k;
  return (
    <View>
      <Card tone="hero">
        <T color={p.onAccent} style={{ opacity: 0.85 }} size={14}>Your digital twin</T>
        <T color={p.onAccent} size={40} weight="800">{est.expected}</T>
        <T color={p.onAccent} style={{ opacity: 0.85 }} size={14}>{`Expected at Bukit Jalil, range ${est.low} to ${est.high}. ${est.basis === "handicap" ? "Handicap only until 3 full rounds." : `From ${est.rounds} rounds.`} ${app.data.shots.length} shots logged.`}</T>
      </Card>
      <H3>Shot pattern</H3>
      <Seg label="Club" options={app.models.map((x) => [x.club, x.club] as [string, string])} value={m.club} onChange={setClub} />
      <Card>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          <Line x1={X(0)} y1={8} x2={X(0)} y2={H - 8} stroke={p.line} />
          <Ellipse cx={X(m.bias)} cy={Y(m.mean)} rx={m.across * k * 2} ry={m.sd * k * 2} fill={p.accent} fillOpacity={0.08} stroke={p.accent} strokeDasharray="4 3" />
          <Ellipse cx={X(m.bias)} cy={Y(m.mean)} rx={m.across * k} ry={m.sd * k} fill={p.accent} fillOpacity={0.16} stroke={p.accent} />
          {shots.slice(-40).map((s, i) => <Circle key={i} cx={X(s.side)} cy={Y(s.length)} r={4} fill={p.ink} opacity={0.55} />)}
          <Circle cx={X(m.bias)} cy={Y(m.mean)} r={5} fill={p.accent} />
        </Svg>
        <Small>{`${m.club}: ${show(m.mean, u)} ${u} ± ${show(m.sd, u)} long, ± ${show(m.across, u)} side · ${m.count} shots · `}</Small>
        <Badge text={m.quality} tone={m.quality === "reliable" ? "normal" : "gold"} />
        <Small>{`You said ${show(m.stated, u)} ${u}. Practice shots count half.`}</Small>
      </Card>
      <H3>Hole tendencies</H3>
      {Object.entries(app.data.visits).length === 0 ? <Small>Log tee shots and say where they finished to build these.</Small> : null}
      {Object.entries(app.data.visits).map(([h, v]) => (
        <Row key={h} style={{ justifyContent: "space-between", minHeight: 48 }}>
          <View><T>{`Hole ${h}: ${v.length} visits`}</T><Small>{v.join(", ")}</Small></View>
          <Button kind="ghost" title="Forget" onPress={() => void app.forgetHole(Number(h))} />
        </Row>
      ))}
    </View>
  );
}

function Practice() {
  const app = useApp();
  const { p } = useLook();
  const recent = app.data.rounds.length;
  const stats = { fairways: [6, 14] as [number, number], greens: [4, 18] as [number, number], upDowns: [3, 12] as [number, number], putts: 34 };
  const plan = practicePlan(stats);
  const [drill, setDrill] = useState<string | null>(null);
  const [hits, setHits] = useState(0);
  const d = DRILLS.find((x) => x.id === drill);
  return (
    <View>
      <Card tone="hero">
        <T color={p.onAccent} style={{ opacity: 0.85 }} size={14}>This week's focus</T>
        <T color={p.onAccent} size={24} weight="800">{plan.focus.map((f) => f.replace("_", " ")).join(" and ")}</T>
        <T color={p.onAccent} style={{ opacity: 0.85 }} size={14}>{recent ? `From your last ${recent} rounds.` : "From typical numbers at your handicap until you log rounds with putts and greens."}</T>
      </Card>
      <H3>Today, interleaved</H3>
      <Small>Switch drill after every ball. It feels harder, and golf studies found it is remembered better than hitting one drill in a block.</Small>
      {plan.drills.map((id) => {
        const x = DRILLS.find((q) => q.id === id)!;
        const last = app.data.practice.find((l) => l.drill === id);
        return (
          <Card key={id}>
            <Row style={{ justifyContent: "space-between" }}><T weight="800">{x.name}</T><Badge text={x.area.replace("_", " ")} /></Row>
            <Small>{`Target: ${x.need} of ${x.balls}${last ? ` · last time ${last.hits} of ${x.balls}` : ""}`}</Small>
            <Button kind="alt" title="Log a result" onPress={() => { setDrill(id); setHits(0); }} />
          </Card>
        );
      })}
      <Small>{`Next sessions: in ${plan.sessionsInDays.join(", ")} days. Three short sessions beat one long one.`}</Small>
      <Sheet open={!!d} onClose={() => setDrill(null)}>
        {d ? (
          <>
            <H2>{d.name}</H2>
            <Small>{`How many of ${d.balls} met the target?`}</Small>
            <Row style={{ flexWrap: "wrap" }}>{Array.from({ length: d.balls + 1 }, (_, i) => <View key={i} style={{ width: "18%" }}><Button kind={hits === i ? "primary" : "alt"} title={String(i)} onPress={() => setHits(i)} /></View>)}</Row>
            <Button title="Save session" onPress={async () => { await app.logPractice(d.id, hits); app.flash(drillMet(d.id, hits) ? "Target met." : "Logged. Same target next time."); setDrill(null); }} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

function Strategy() {
  const app = useApp();
  const holes = Object.keys(app.data.arms);
  return (
    <View>
      <Small>{`The caddy learns which tee club works for you on each hole. It suggests experiments only in Learn, Relax or Practice rounds, and gives no advice until a club has ${MIN_PLAYS} plays.`}</Small>
      {holes.length === 0 ? <Card><T weight="800">Nothing learned yet</T><Small>Log your tee shot with "+ Shot" and score the hole: each one teaches the caddy.</Small></Card> : null}
      {holes.map((h) => (
        <Card key={h}>
          <T weight="800">{`Hole ${h}`}</T>
          {Object.entries(app.data.arms[h]!).map(([c, a]) => {
            const o = armSummary(c, a);
            return <Small key={c}>{`${c}: par or better ${Math.round(o.mean * 100)}% (likely ${Math.round(o.low * 100)} to ${Math.round(o.high * 100)}%), ${o.plays} plays`}</Small>;
          })}
        </Card>
      ))}
    </View>
  );
}

function Recall() {
  const app = useApp();
  const due = dueCards(app.data.recall, Date.now(), 3);
  const [ans, setAns] = useState<{ id: string; right: boolean } | null>(null);
  if (!due.length) return <Card><T weight="800">All caught up</T><Small>The next question comes back in a few days. Spacing is what makes it stick.</Small></Card>;
  const c = due[0]!;
  return (
    <Card>
      <Small>From memory</Small>
      <T size={19} weight="700">{c.question}</T>
      {ans && ans.id === c.id ? (
        <>
          <T weight="800">{ans.right ? "Right." : `Not quite: ${c.options[c.answer]}.`}</T>
          <Button title="Next" onPress={() => setAns(null)} />
        </>
      ) : (
        c.options.map((o, i) => <Button key={o} kind="alt" title={o} onPress={async () => setAns({ id: c.id, right: await app.answerRecall(c.id, i) })} />)
      )}
    </Card>
  );
}
