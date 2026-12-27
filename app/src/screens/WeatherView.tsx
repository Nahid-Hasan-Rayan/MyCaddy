// NHR - Nahid Hasan Rayan
// WeatherView.tsx: the forecast for the course as a golfer needs it: one line, the next hours, and what to do about it
import React, { memo, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path } from "react-native-svg";
import { useApp } from "../state";
import { useSignal } from "../live";
import { Badge, Button, Card, H1, H3, Num, Row, Sheet, Small, T, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { headline, hours, outlook, type SkyPic } from "../core/skies";
import { DRINK_MIN, shortCourse } from "../core/heat";

// NHR: small coloured pictures of the sky, readable at arm's length
export const Sky = memo(function Sky({ pic, size = 40 }: { pic: SkyPic; size?: number }) {
  const { p } = useLook();
  const cloud = p.dark ? "#c9d6df" : "#9fb0ba", shade = p.dark ? "#93a5b1" : "#7f929d", sun = "#f5b52e", drop = p.dark ? "#7cc0f0" : "#2f7fc0";
  const Cloud = ({ y = 0 }: { y?: number }) => <G><Ellipse cx={25} cy={25 + y} rx={12} ry={7} fill={shade} /><Circle cx={19} cy={22 + y} r={7} fill={cloud} /><Circle cx={27} cy={19 + y} r={8.5} fill={cloud} /><Ellipse cx={24} cy={25 + y} rx={13} ry={5.4} fill={cloud} /></G>;
  const Sun = ({ x, y, r }: { x: number; y: number; r: number }) => <G><Circle cx={x} cy={y} r={r} fill={sun} />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <Line key={i} x1={x + Math.cos(a) * (r + 2.5)} y1={y + Math.sin(a) * (r + 2.5)} x2={x + Math.cos(a) * (r + 5.5)} y2={y + Math.sin(a) * (r + 5.5)} stroke={sun} strokeWidth={2} strokeLinecap="round" />; })}</G>;
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {pic === "sun" ? <Sun x={20} y={20} r={8} /> : null}
      {pic === "cloudsun" ? <><Sun x={14} y={14} r={5.5} /><Cloud y={3} /></> : null}
      {pic === "cloud" ? <Cloud /> : null}
      {pic === "fog" ? <><Cloud y={-4} />{[30, 34].map((y) => <Line key={y} x1={11} y1={y} x2={35} y2={y} stroke={shade} strokeWidth={2} strokeLinecap="round" />)}</> : null}
      {pic === "rain" ? <><Cloud y={-5} />{[16, 23, 30].map((x) => <Line key={x} x1={x} y1={29} x2={x - 2.5} y2={35} stroke={drop} strokeWidth={2.4} strokeLinecap="round" />)}</> : null}
      {pic === "storm" ? <><Cloud y={-5} /><Path d="M25 26l-6 7h4.5l-2 5.5 7-8H24z" fill={sun} /></> : null}
    </Svg>
  );
});

// NHR: the weather card; tap for the next hours. Without permission to ask the internet it offers to, and says what would be sent
export const WeatherCard = memo(function WeatherCard({ small }: { small?: boolean }) {
  const app = useApp();
  const { p } = useLook();
  const f = useSignal(app.weather);
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const ms = app.settings.lang === "ms";
  const on = app.settings.online.answers || app.settings.online.weather || app.tour !== null;
  useEffect(() => {
    if (!on) return;
    let off = false;
    const get = () => void app.forecast().finally(() => !off && setTried(true));
    get();
    const id = setInterval(get, 10 * 60_000);
    return () => {
      off = true;
      clearInterval(id);
    };
  }, [on, app.forecast]);
  if (!on) return small ? null : (
    <Card style={{ marginTop: 14 }}>
      <Row gap={12}>
        <Sky pic="cloudsun" size={44} />
        <View style={{ flex: 1 }}><T weight="700">{ms ? "Amaran hujan, ribut dan panas" : "Rain, storm and heat warnings"}</T><Small>{ms ? "Hanya tempat padang dihantar, bukan lokasi anda." : "Only the course's place is sent, never yours."}</Small></View>
        <Button title={ms ? "Hidupkan" : "Turn on"} label="Turn on the forecast" onPress={() => void app.update((s) => ({ online: { ...s.online, weather: true } }))} />
      </Row>
    </Card>
  );
  if (!f) return small ? null : <Card style={{ marginTop: 14 }}><Row gap={12}><Sky pic="cloud" size={44} /><View style={{ flex: 1 }}><T weight="700">{tried ? (ms ? "Ramalan tidak dapat dicapai" : "The forecast can't be reached") : ms ? "Menyemak cuaca" : "Checking the sky"}</T><Small>{tried ? (ms ? "Saya cuba lagi. Perhatikan langit." : "I'll try again. Watch the sky meanwhile.") : shortCourse(app.course.pack.name)}</Small></View></Row></Card>;
  const o = outlook(f), bad = o.stormIn !== null || o.band === "danger" || o.band === "extreme_danger";
  const strip = hours(f).slice(0, 6), fake = app.tour !== null;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${headline(o, ms ? "ms" : "en")}. ${o.temp} degrees, feels like ${o.feels}. Open the forecast.`} onPress={() => setOpen(true)} style={({ pressed }) => ({ marginTop: small ? 12 : 14, borderRadius: radius.md, backgroundColor: p.surface, borderLeftWidth: 5, borderLeftColor: bad ? p.danger : o.rainIn !== null ? p.water : p.green, paddingHorizontal: 14, paddingVertical: small ? 8 : 12, opacity: pressed ? 0.9 : 1 })}>
        <Row gap={12}>
          <Sky pic={o.stormIn !== null ? "storm" : o.rainIn !== null ? "rain" : o.pic} size={small ? 38 : 48} />
          <View style={{ flex: 1 }}><T weight="800">{headline(o, ms ? "ms" : "en")}</T><Small>{`${ms ? "Terasa seperti" : "Feels like"} ${o.feels}°, ${ms ? "hujan" : "rain"} ${o.chance}%, ${ms ? "angin" : "wind"} ${o.wind} km/h${fake ? (ms ? ". Simulasi" : ". Simulated") : ""}`}</Small></View>
          <Num size={small ? 28 : 36}>{`${o.temp}°`}</Num>
        </Row>
        {small ? null : <Strip list={strip} />}
      </Pressable>
      <Sheet page open={open} onClose={() => setOpen(false)}>
        <Row style={{ justifyContent: "space-between" }}><H1>{headline(o, ms ? "ms" : "en")}</H1>{fake ? <Badge text={ms ? "Simulasi" : "Simulated"} tone="gold" /> : null}</Row>
        <T muted>{`${shortCourse(app.course.pack.name)}, ${ms ? "ramalan pada" : "forecast from"} ${new Date(f.at).toTimeString().slice(0, 5)}`}</T>
        <Row gap={20} style={{ marginTop: 16, alignItems: "flex-end" }}>
          <Num size={64}>{`${o.temp}°`}</Num>
          <View style={{ flex: 1 }}><T weight="700">{`${ms ? "Terasa seperti" : "Feels like"} ${o.feels}°`}</T><Small>{`${ms ? "Angin" : "Wind"} ${o.wind} km/h. ${ms ? "Matahari terbenam" : "Sunset"} ${(f.daily.sunset[0] ?? "").split("T")[1] ?? "-"}`}</Small></View>
        </Row>
        <View style={{ marginTop: 14, backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 12, paddingBottom: 12 }}><Strip list={strip} big /></View>
        <H3>{ms ? "Apa yang perlu dibuat" : "What to do about it"}</H3>
        <View style={{ gap: 8 }}>
          {o.stormIn !== null ? <T>{ms ? "Ribut petir: rancang dekat rumah kelab. Kilat atau guruh bermakna masuk sekarang." : "Storms: plan to be near the clubhouse. Lightning or thunder means go in now."}</T> : null}
          {o.rainIn !== null ? <T>{ms ? "Hujan: payung, kain kering, dan sarung tangan kedua dalam beg." : "Rain: umbrella, a dry towel, and a second glove in the bag."}</T> : null}
          {DRINK_MIN[o.band] ? <T>{ms ? `Panas: minum setiap ${DRINK_MIN[o.band]} minit dan berehat di tempat teduh.` : `Heat: drink every ${DRINK_MIN[o.band]} minutes, and wait in the shade.`}</T> : null}
          {o.stormIn === null && o.rainIn === null && !DRINK_MIN[o.band] ? <T>{ms ? "Tiada apa-apa khas. Selamat bermain." : "Nothing special. Enjoy the round."}</T> : null}
        </View>
        <Small style={{ marginTop: 14 }}>{fake ? (ms ? "Ramalan ini dibuat untuk demo." : "This forecast was made up for the demo.") : "Forecast by Open-Meteo.com (CC BY 4.0). A forecast can be wrong. The club's siren and the sky come first."}</Small>
      </Sheet>
    </>
  );
});

function Strip({ list, big }: { list: ReturnType<typeof hours>; big?: boolean }) {
  const { p } = useLook();
  return (
    <Row gap={2} style={{ marginTop: 12, justifyContent: "space-between" }}>
      {list.map((x, i) => (
        <View key={i} accessible accessibilityLabel={`${x.h} o'clock, ${x.pic}, rain ${x.rain ?? 0} percent`} style={{ flex: 1, alignItems: "center", gap: 2 }}>
          <T size={12} weight="700" muted>{i ? `${((x.h + 11) % 12) + 1}${x.h < 12 ? "am" : "pm"}` : "Now"}</T>
          <Sky pic={x.pic} size={big ? 38 : 30} />
          <View style={{ height: big ? 40 : 22, width: 8, borderRadius: 4, backgroundColor: p.surface2, justifyContent: "flex-end", overflow: "hidden" }}><View style={{ height: `${x.rain ?? 0}%`, backgroundColor: p.water }} /></View>
          <T size={12} weight="600">{`${x.rain ?? 0}%`}</T>
        </View>
      ))}
    </Row>
  );
}
