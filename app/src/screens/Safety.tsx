// NHR - Nahid Hasan Rayan
// Safety.tsx: lightning flash-to-bang, club siren, heat index, daylight and emergency numbers
import React, { useState } from "react";
import { Linking } from "react-native";
import { useApp } from "../state";
import { Button, Card, H2, Row, Seg, Sheet, Small, T, useLook } from "../ui/kit";
import { heatBand, heatIndexC, holesOfDaylight, lightning, stormKm } from "../engine";
import { PHRASES } from "../core/phrases";
import { playOrder } from "../core/course";

const BAND_LABEL = { normal: "normal", caution: "caution", extreme_caution: "extreme caution", danger: "danger", extreme_danger: "extreme danger" } as const;

// NHR: safety screen
export function Safety({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const ph = PHRASES[app.settings.lang];
  const [flashAt, setFlashAt] = useState<number | null>(null);
  const [lastThunder, setLastThunder] = useState<number | null>(null);
  const [siren, setSiren] = useState(false);
  const [temp, setTemp] = useState(30);
  const [rh, setRh] = useState(75);
  const now = Date.now();
  const sinceMin = lastThunder ? (now - lastThunder) / 60000 : null;
  const state = lightning(null, sinceMin, siren);
  const hi = heatIndexC(temp, rh);
  const band = heatBand(hi);
  const d = new Date();
  const holesLeft = app.round && !app.round.ended ? playOrder(app.round.holes, app.round.start).length - playOrder(app.round.holes, app.round.start).indexOf(app.round.current) : 0;
  const daylight = holesOfDaylight(d.getHours() * 60 + d.getMinutes(), d.getMonth(), 14);
  return (
    <Sheet open={open} onClose={onClose}>
      <H2>Safety centre</H2>
      <Card tone={state.stop ? "warn" : undefined}>
        <T weight="800">Lightning</T>
        {siren ? <T color={p.danger} weight="800">Siren sounded. Stop play. Clubhouse or a closed car. Not under trees, not in a hut beside trees.</T> : state.stop ? <T color={p.danger} weight="800">{`Thunder close by. Wait ${Math.ceil(state.waitMin)} more minutes after the last thunder.`}</T> : <Small>No warning. If you see a flash, time it.</Small>}
        {flashAt === null ? (
          <Button title="I saw a flash" onPress={() => setFlashAt(Date.now())} />
        ) : (
          <Button kind="danger" title="I heard thunder" onPress={() => {
            const secs = (Date.now() - flashAt) / 1000;
            setFlashAt(null);
            const l = lightning(secs, null, siren);
            if (l.stop) {
              setLastThunder(Date.now());
              app.raise({ title: "Storm within 10 km", text: `${Math.round(secs)} s from flash to thunder: about ${stormKm(secs).toFixed(1)} km away. ${ph.lightning}` }, ph.lightning);
            } else app.flash(`${Math.round(secs)} s: about ${stormKm(secs).toFixed(0)} km away. Time the next one.`);
          }} />
        )}
        <Row>
          <Button flex={1} kind="alt" title="Club siren sounded" onPress={() => { setSiren(true); app.raise({ title: "Club siren", text: ph.siren }, ph.siren); }} />
          {siren ? <Button flex={1} kind="alt" title="All-clear given" onPress={() => { setSiren(false); setLastThunder(null); }} /> : null}
        </Row>
        <Small>Thunder within 30 seconds of the flash means stop play. The club siren always wins.</Small>
      </Card>
      <Card>
        <T weight="800">Heat</T>
        <Row style={{ justifyContent: "space-between" }}><T size={34} weight="800">{`${Math.round(hi)}°`}</T><T weight="800" color={band === "normal" ? p.accent : p.danger}>{BAND_LABEL[band]}</T></Row>
        <Small>{`Air ${temp}°C`}</Small>
        <Seg label="Air temperature" options={[[28, "28"], [30, "30"], [32, "32"], [34, "34"], [36, "36"]]} value={temp} onChange={setTemp} />
        <Small>{`Humidity ${rh}%`}</Small>
        <Seg label="Humidity" options={[[60, "60"], [70, "70"], [75, "75"], [80, "80"], [90, "90"]]} value={rh} onChange={setRh} />
        <Small>Measuring temperature and humidity on the course is allowed (Rule 4.3a).</Small>
        {band !== "normal" ? <Button kind="alt" title="Remind me to drink" onPress={() => app.raise({ title: "Heat", text: ph.heat(BAND_LABEL[band]) }, ph.heat(BAND_LABEL[band]))} /> : null}
        <Button kind="alt" title="I feel unwell" onPress={() => app.raise({ title: "Stop and cool down", text: "Stop play. Sit in shade, sip water, cool your neck and arms. Call 999 or 112 if there is confusion, slurred speech or collapse." })} />
      </Card>
      <Card>
        <T weight="800">Daylight</T>
        <Small>{app.round && !app.round.ended ? `${holesLeft} holes left; about ${daylight} holes of daylight at 14 minutes a hole.` : `About ${daylight} holes of daylight left today.`}</Small>
      </Card>
      <Card>
        <T weight="800">Emergency</T>
        <Small>{`Say the course and hole: ${app.course.pack.name}${app.round ? `, hole ${app.round.current}` : ""}.`}</Small>
        <Row><Button flex={1} kind="danger" title="Call 999" onPress={() => void Linking.openURL("tel:999")} /><Button flex={1} kind="alt" title="Call 112" onPress={() => void Linking.openURL("tel:112")} /></Row>
      </Card>
      <Button kind="alt" title="Close" onPress={onClose} />
    </Sheet>
  );
}
