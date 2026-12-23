// NHR - Nahid Hasan Rayan
// Plan.tsx: before the round, test a tee shot by simulating 1,000 balls with the golfer's own club twin
import React, { useDeferredValue, useMemo, useState } from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { Card, H1, H3, Num, Row, Seg, Small, T, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { HoleMap } from "./HoleMap";
import { planShot } from "../core/plan";
import { show } from "../core/settings";
import { centroidOf, type LatLng } from "../engine";

const nothing = () => {};

// NHR: plan screen; locked during a round, as Rule 4.3a allows no shot simulation then
export function Plan() {
  const app = useApp();
  const { p } = useLook();
  const u = app.settings.units;
  const [pickedHole, setN] = useState(1);
  const [pickedClub, setClub] = useState(app.models[0]?.club ?? "Driver");
  // NHR: the choice shows at once, and the thousand balls follow
  const n = useDeferredValue(pickedHole);
  const club = useDeferredValue(pickedClub);
  const hole = app.course.pack.holes.find((h) => h.n === n)!;
  const model = app.models.find((m) => m.club === club) ?? app.models[0];
  const inRound = !!app.round && !app.round.ended;
  const from = (hole.line?.[0] ?? hole.tee ?? hole.green[0]) as LatLng;
  const aim = useMemo(() => {
    const L = (hole.line ?? []) as LatLng[];
    return L.length > 2 ? L[1]! : centroidOf(hole.green);
  }, [hole]);
  const res = useMemo(() => (inRound || !model ? null : planShot(hole, from, aim, model, 1000, n * 31 + club.length)), [hole, model, inRound, aim, from, n, club]);
  const green = useMemo(() => centroidOf(hole.green), [hole]);
  const dots = useMemo(() => res?.dots.map((d) => ({ at: d.at, bad: d.where === "water" || d.where === "bunker" || d.where === "ob" })), [res]);
  if (inRound) {
    return (
      <View>
        <H1>Plan before you play</H1>
        <Card><T weight="700">Not during a round</T><Small>The Rules of Golf (Rule 4.3a) do not allow shot simulation during a round. End the round, or plan before the next one.</Small></Card>
      </View>
    );
  }
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  // NHR: whole percents that add up on screen: the total is the sum of the parts shown
  const whole = (x: number) => Math.round(x * 100) / 100;
  const bad = res ? whole(res.share.water) + whole(res.share.bunker) + whole(res.share.ob) : 0;
  return (
    <View>
      <H1>Plan before you play</H1>
      <T muted>Tests a tee shot 1,000 times with your own club numbers on the real hole map.</T>
      <H3>Hole</H3>
      <Seg scroll label="Hole" options={app.course.pack.holes.map((h) => [h.n, String(h.n)] as [number, string])} value={pickedHole} onChange={setN} />
      <H3>Club</H3>
      <Seg scroll label="Club" options={app.models.map((m) => [m.club, m.club] as [string, string])} value={pickedClub} onChange={setClub} />
      {res && model ? (
        <>
          <View style={{ marginTop: 16, borderRadius: radius.md, overflow: "hidden" }}>
            <HoleMap hole={hole} height={300} player={from} pin={green} oval={null} tap={null} onTap={nothing} units={u} dots={dots} />
          </View>
          <Row gap={18} style={{ marginTop: 14, alignItems: "flex-end" }}>
            <View><Num size={44} color={bad > 0.3 ? p.danger : p.ink}>{pct(bad)}</Num><Small>in a hazard</Small></View>
            <View><Num size={30}>{pct(res.share.water)}</Num><Small>water</Small></View>
            <View><Num size={30}>{pct(res.share.bunker)}</Num><Small>bunker</Small></View>
            <View><Num size={30}>{pct(1 - bad)}</Num><Small>clear</Small></View>
          </Row>
          <Small style={{ marginTop: 10 }}>{`${model.club}: ${show(model.mean, u)} ${u}, give or take ${show(model.sd, u)} long and ${show(model.across, u)} wide, from ${model.count ? `${model.count} logged shots and your estimate` : "your estimate only"}. Red dots finish in a hazard. Aim is the centre of the fairway. A simulation, not a promise.`}</Small>
        </>
      ) : null}
    </View>
  );
}
