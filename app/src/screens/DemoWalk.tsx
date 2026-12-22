// NHR - Nahid Hasan Rayan
// DemoWalk.tsx: demo controls on the hole screen; walk in a room or on a field and the app moves along the hole
import React from "react";
import { View } from "react-native";
import Slider from "./Slider";
import { useApp } from "../state";
import { Button, Card, Item, Num, Row, Small, T, Toggle, Track, useLook } from "../ui/kit";
import { show } from "../core/settings";

const SPACES: [number, string][] = [[12, "Room"], [30, "Hall"], [80, "Field"], [0, "Real"]];

// NHR: demo walk card
export function DemoWalk() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const f = app.demo.field;
  const u = s.units;
  const st = f.status();
  const restart = () => {
    f.walk.restart();
    app.fixes.reset();
    app.flash("Start here. You are on the tee.");
  };
  return (
    <Card style={{ marginTop: 0, marginBottom: 14 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T weight="700">Demo walk</T>
        <Small>Simulated position</Small>
      </Row>
      <Item label="Move with">
        <Track label="Move with" options={[["steps", "My steps"], ["gps", "GPS here"], ["slider", "Slider"]]} value={s.walk} onChange={(v) => { void app.update({ walk: v }); app.fixes.reset(); }} />
      </Item>
      {s.walk === "slider" ? (
        <Slider value={app.demo.gps.progress} onChange={(v) => { app.demo.gps.progress = v; app.fixes.reset(); }} />
      ) : (
        <>
          <Item label="Space to the green" hint={s.walkSpace ? `About ${Math.round(s.walkSpace / 0.7)} steps from tee to green` : "One real metre is one metre on the hole"}>
            <Track label="Space to the green" options={SPACES} value={s.walkSpace} onChange={(v) => { void app.update({ walkSpace: v }); app.fixes.reset(); }} />
          </Item>
          <Row gap={18} style={{ marginTop: 6, alignItems: "flex-end" }}>
            <View><Num size={34}>{show(st.courseMetres, u)}</Num><Small>{`${u} walked on the hole`}</Small></View>
            <View><Num size={34} color={p.accent}>{show(st.toGo, u)}</Num><Small>{`${u} to the green`}</Small></View>
          </Row>
          <Small style={{ marginTop: 6 }}>
            {s.walk === "gps"
              ? st.locked ? `You walked ${st.realMetres.toFixed(1)} m here. Each metre is ${st.scale.toFixed(1)} m on the hole.` : "Walk a few steps forward. Your first steps set the direction of the hole."
              : f.stepsOk === false ? "This phone's step counter is off or missing. Use the step buttons or auto walk." : `Each step is about ${(0.7 * st.scale).toFixed(0)} m on the hole.`}
          </Small>
          <Small style={{ marginTop: 4 }}>
            {f.walk.hasCompass
              ? `Compass on. Turn and you turn on the hole${Math.abs(st.turn) >= 10 ? `: now ${Math.abs(Math.round(st.turn))}° ${st.turn > 0 ? "right" : "left"} of the green` : ", now facing the green"}${Math.abs(st.offLine) >= 5 ? `, ${show(Math.abs(st.offLine), u)} ${u} ${st.offLine > 0 ? "right" : "left"} of the centre line` : ""}.`
              : f.compassOk === false ? "No compass access. Use the turn buttons to change direction." : "Use the turn buttons to change direction."}
          </Small>
          <Row style={{ marginTop: 10 }}>
            <Button flex={1} kind="alt" title="Turn left" label="Turn 45 degrees left" onPress={() => f.walk.turnBy(-45)} />
            <Button flex={1.3} kind="alt" title="Face green" label="The way I face now points at the green" onPress={() => { f.walk.faceGreen(); app.flash("This way now points at the green"); }} />
            <Button flex={1} kind="alt" title="Turn right" label="Turn 45 degrees right" onPress={() => f.walk.turnBy(45)} />
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Button flex={1} kind="alt" title="Back" label="One step back" onPress={() => f.walk.nudge(-1)} />
            <Button flex={1} kind="alt" title="Step" label="One step forward" onPress={() => f.walk.nudge(1)} />
            <Button flex={1.3} kind="alt" title="Start here" label="Start this hole again from where I stand" onPress={restart} />
          </Row>
          <Toggle label="Auto walk" hint="One step a second, hands free" value={f.auto} onChange={(v) => { f.auto = v; app.flash(v ? "Walking" : "Stopped"); }} />
        </>
      )}
      <Toggle last label="Under trees" hint="Weakens the simulated GPS" value={s.walk === "slider" ? app.demo.gps.trees : f.trees} onChange={(v) => { if (s.walk === "slider") app.demo.gps.trees = v; else f.trees = v; app.fixes.reset(); }} />
    </Card>
  );
}
