// NHR - Nahid Hasan Rayan
// Safety.tsx: lightning flash-to-bang, club siren, heat index, daylight and emergency numbers
import React from "react";
import { Linking, View } from "react-native";
import { useApp } from "../state";
import { Button, Card, H1, H3, Num, Row, Sheet, Small, T, Track, useLook } from "../ui/kit";
import { heatBand, heatIndexC, holesOfDaylight, lightning } from "../engine";
import { PHRASES } from "../core/phrases";
import { playOrder } from "../core/course";

const BAND_LABEL = { normal: "normal", caution: "caution", extreme_caution: "extreme caution", danger: "danger", extreme_danger: "extreme danger" } as const;

// NHR: safety screen
export function Safety(props: { open: boolean; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <SafetyBody {...props} /> : null;
}

function SafetyBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const ph = PHRASES[app.settings.lang];
  const { flashAt, lastThunder, siren } = app.storm;
  const { temp, rh } = app.heat;
  const setTemp = (v: number) => app.setHeat(v, rh);
  const setRh = (v: number) => app.setHeat(temp, v);
  const now = Date.now();
  const sinceMin = lastThunder ? (now - lastThunder) / 60000 : null;
  const state = lightning(null, sinceMin, siren);
  // NHR: no heat reading until the golfer sets both values, so a default never looks measured
  const known = temp > 0 && rh > 0;
  const hi = known ? heatIndexC(temp, rh) : 0;
  const band = known ? heatBand(hi) : "normal";
  const d = new Date();
  const holesLeft = app.round && !app.round.ended ? playOrder(app.round.holes, app.round.start).length - playOrder(app.round.holes, app.round.start).indexOf(app.round.current) : 0;
  const daylight = holesOfDaylight(d.getHours() * 60 + d.getMinutes(), d.getMonth(), 14);
  return (
    <Sheet page open={open} onClose={onClose}>
      <H1>Safety</H1>
      {/* NHR: whoever opens this page in a hurry finds the call first */}
      <T muted>{`Tell them: ${app.course.pack.name}${app.round && !app.round.ended ? `, hole ${app.round.current}` : ""}.`}</T>
      <Row style={{ marginTop: 10 }}><Button flex={1} kind="danger" icon="phone" title="Call 999" onPress={() => void Linking.openURL("tel:999")} /><Button flex={1} kind="alt" icon="phone" title="Call 112" onPress={() => void Linking.openURL("tel:112")} /></Row>
      <Button style={{ marginTop: 10 }} kind="alt" title="I feel unwell" onPress={() => app.raise({ title: "Stop and cool down", text: "Stop play. Sit in shade, sip water, cool your neck and arms. Call 999 or 112 if there is confusion, slurred speech or collapse." })} />
      <Card tone={state.stop ? "warn" : undefined} style={{ marginTop: 14 }}>
        {siren ? <T size={21} color={p.danger} weight="700">Siren sounded. Stop play. Go to the clubhouse or a closed car. Not under trees, not in a hut beside trees.</T> : state.stop ? <T size={21} color={p.danger} weight="700">{`Thunder close by. Wait ${Math.ceil(state.waitMin)} more minutes after the last thunder.`}</T> : <><T size={21} weight="700">Lightning</T><T muted>{flashAt === null ? "See a flash? Tap, then tap again when you hear thunder." : "Counting. Tap when you hear thunder."}</T></>}
        {flashAt === null ? (
          <Button style={{ marginTop: 14 }} icon="bolt" title="I saw a flash" onPress={app.sawFlash} />
        ) : (
          <Button style={{ marginTop: 14 }} kind="danger" title="I heard thunder" onPress={() => app.heardThunder()} />
        )}
        <Row style={{ marginTop: 10 }}>
          <Button flex={1} kind="alt" title="Club siren sounded" onPress={app.sirenSounded} />
          {siren || lastThunder ? <Button flex={1} kind="alt" title="All clear given" onPress={app.allClear} /> : null}
        </Row>
        <Small style={{ marginTop: 10 }}>Thunder within 30 seconds of the flash means stop. The club siren always wins.</Small>
      </Card>
      <Small style={{ marginTop: 10 }}>{!app.settings.alerts.sky ? "Listening for thunder and sirens is off. Switch it on in Me, Alerts." : !app.mic?.sky ? "This phone cannot listen for thunder, so watch the sky and the club's siren." : !app.watch.on ? "During a round I also listen for thunder and sirens." : app.settings.voice.handsFree ? "Listening for thunder and sirens while my microphone is on. I can miss them, so watch the sky too." : "I can hear thunder and sirens only while the microphone is on. Switch on Hey Mango to keep it on."}</Small>
      <H3>Heat</H3>
      {known ? <Row gap={16} style={{ alignItems: "flex-end", marginBottom: 10 }}><Num size={54} color={band === "normal" ? p.ink : p.danger}>{`${Math.round(hi)}°`}</Num><View style={{ flex: 1, paddingBottom: 4 }}><T weight="700" color={band === "normal" ? undefined : p.danger}>{BAND_LABEL[band][0]!.toUpperCase() + BAND_LABEL[band].slice(1)}</T><Small>Feels like, from the values you set</Small></View></Row> : <T muted style={{ marginBottom: 10 }}>Set the air temperature and humidity to see how hot it feels.</T>}
      <T weight="600" style={{ marginBottom: 6 }}>Air temperature, °C</T>
      <Track label="Air temperature" options={[[28, "28"], [30, "30"], [32, "32"], [34, "34"], [36, "36"]]} value={temp} onChange={setTemp} />
      <T weight="600" style={{ marginTop: 12, marginBottom: 6 }}>Humidity, %</T>
      <Track label="Humidity" options={[[60, "60"], [70, "70"], [75, "75"], [80, "80"], [90, "90"]]} value={rh} onChange={setRh} />
      {band !== "normal" ? <Button style={{ marginTop: 12 }} kind="alt" title="Warn me out loud" onPress={() => app.raise({ title: "Heat", text: ph.heat(BAND_LABEL[band]) }, ph.heat(BAND_LABEL[band]))} /> : null}
      <H3>Daylight</H3>
      <T muted>{daylight < 1 ? "No daylight left for another hole today." : app.round && !app.round.ended ? `Light for about ${daylight} more holes at 14 minutes each. You have ${holesLeft} to play.` : `Light for about ${daylight} more holes today.`}</T>
      {app.demo.on || app.settings.demoData ? (
        <Card style={{ marginTop: 20 }}>
          <T weight="700">Practise a scene</T>
          <Small>Simulated for a demo. Nothing here is a real reading.</Small>
          <Row style={{ marginTop: 10 }}>
            <Button flex={1} kind="alt" icon="bolt" title="Storm" label="Simulated storm: flash, then thunder 8 seconds later" onPress={() => app.demoScene("storm")} />
            <Button flex={1} kind="alt" title="Heat" label="Simulated heat: 34 degrees and 75 percent humidity" onPress={() => app.demoScene("heat")} />
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Button flex={1} kind="alt" title="Thunder" label="Simulated: the caddy thinks it heard thunder" onPress={() => { onClose(); setTimeout(() => app.demoScene("thunder"), 400); }} />
            <Button flex={1} kind="alt" title="Siren" label="Simulated: the caddy thinks it heard the club siren" onPress={() => { onClose(); setTimeout(() => app.demoScene("siren"), 400); }} />
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Button flex={1} kind="alt" title="Sunset" label="Simulated late tee time at 6:40 pm" onPress={() => app.demoScene("sunset")} />
            <Button flex={1} kind="alt" title="Low battery" label="Simulated battery at 15 percent" onPress={() => app.demoScene("battery")} />
          </Row>
        </Card>
      ) : null}
      <Button style={{ marginTop: 24 }} kind="alt" title="Close" onPress={onClose} />
    </Sheet>
  );
}
