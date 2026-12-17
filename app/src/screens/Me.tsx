// NHR - Nahid Hasan Rayan
// Me.tsx: identity, themes, caddy, play settings, display, data and privacy
import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, Card, H2, H3, Row, Screen, Seg, Sheet, Small, T, Toggle, useLook } from "../ui/kit";
import { THEMES } from "../core/settings";
import { PALETTES, THEME_LABEL } from "../ui/theme";
import appJson from "../../app.json";

// NHR: me screen
export function Me() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const [del, setDel] = useState(false);
  const input = { fontSize: 17, color: p.ink, borderWidth: 1, borderColor: p.line, borderRadius: 12, padding: 12, minHeight: 48, backgroundColor: p.surface } as const;
  return (
    <Screen>
      <H2>Me</H2>
      <H3>How others see you</H3>
      <Small>Real name or alias, your choice. MyCaddy never asks for proof of identity.</Small>
      <TextInput accessibilityLabel="Real name" placeholder="Real name" placeholderTextColor={p.muted} value={s.identity.real} maxLength={24} onChangeText={(t) => void app.update({ identity: { ...s.identity, real: t } })} style={[input, { marginTop: 6 }]} />
      <TextInput accessibilityLabel="Alias" placeholder="Alias" placeholderTextColor={p.muted} value={s.identity.alias} maxLength={24} onChangeText={(t) => void app.update({ identity: { ...s.identity, alias: t } })} style={[input, { marginTop: 6 }]} />
      <Seg label="Shown name" options={[["alias", "Show alias"], ["real", "Show real name"]]} value={s.identity.useAlias ? "alias" : "real"} onChange={(v) => void app.update({ identity: { ...s.identity, useAlias: v === "alias" } })} />
      <H3>Theme</H3>
      <Row style={{ flexWrap: "wrap" }}>
        {THEMES.map((t) => (
          <Card key={t} onPress={() => void app.update({ theme: t })} tone={s.theme === t ? "selected" : undefined} style={{ width: 96, padding: 8, alignItems: "center" }}>
            <View style={{ width: 60, height: 32, borderRadius: 8, flexDirection: "row", overflow: "hidden" }}><View style={{ flex: 1, backgroundColor: PALETTES[t].bg }} /><View style={{ flex: 1, backgroundColor: PALETTES[t].accent }} /></View>
            <Small center>{THEME_LABEL[t]}</Small>
          </Card>
        ))}
      </Row>
      <H3>Caddy</H3>
      <TextInput accessibilityLabel="Caddy name" value={s.caddyName} maxLength={20} onChangeText={(t) => void app.update({ caddyName: t || "Bayu" })} style={input} />
      <Small>Your language</Small>
      <Seg label="Your language" options={[["en", "English"], ["ms", "Bahasa Melayu"]]} value={s.lang} onChange={(v) => void app.update({ lang: v })} />
      <Small>Your human caddie's language</Small>
      <Seg label="Caddie language" options={[["ms", "Bahasa Melayu"], ["en", "English"]]} value={s.caddieLang} onChange={(v) => void app.update({ caddieLang: v })} />
      <Small>Talk level</Small>
      <Seg label="Talk level" options={[["auto", "Automatic"], ["full", "Full"], ["brief", "Brief"], ["silent", "Only when asked"]]} value={s.talk} onChange={(v) => void app.update({ talk: v })} />
      <Toggle label="Speak out loud" value={s.speak} onChange={(v) => void app.update({ speak: v })} />
      <Toggle label="Pre-shot routine cue" value={s.routine} onChange={(v) => void app.update({ routine: v })} />
      <H3>Play</H3>
      <Seg label="Mode" options={[["learn", "Learn"], ["relax", "Relax"], ["play", "Play"], ["practice", "Practice"], ["competition", "Competition"]]} value={s.mode} onChange={(v) => void app.update({ mode: v })} />
      <Small>Handicap index</Small>
      <Row>
        <Button kind="alt" title="−" label="Lower handicap" onPress={() => void app.update({ handicapIndex: Math.max(-10, s.handicapIndex - 1) })} />
        <T size={24} weight="800" style={{ minWidth: 60, textAlign: "center" }}>{s.handicapIndex}</T>
        <Button kind="alt" title="+" label="Higher handicap" onPress={() => void app.update({ handicapIndex: Math.min(54, s.handicapIndex + 1) })} />
      </Row>
      <Seg label="Units" options={[["m", "Metres"], ["yd", "Yards"]]} value={s.units} onChange={(v) => void app.update({ units: v })} />
      <H3>Alerts</H3>
      <Toggle label="Safety: lightning, heat, daylight" hint="Always on" value disabled onChange={() => {}} />
      <Toggle label="Pace of play" value={s.alerts.pace} onChange={(v) => void app.update({ alerts: { ...s.alerts, pace: v } })} />
      <Toggle label="Insights from my history" value={s.alerts.insights} onChange={(v) => void app.update({ alerts: { ...s.alerts, insights: v } })} />
      <Toggle label="First-tee reminder about monkeys" value={s.alerts.wildlife} onChange={(v) => void app.update({ alerts: { ...s.alerts, wildlife: v } })} />
      <H3>Display and battery</H3>
      <Seg label="Text size" options={[[1, "Normal"], [1.15, "Large"], [1.3, "Larger"]]} value={s.textScale} onChange={(v) => void app.update({ textScale: v })} />
      <Toggle label="Battery saver" hint="Plain map" value={s.saver} onChange={(v) => void app.update({ saver: v })} />
      <Toggle label="Demo mode" hint="Simulated GPS walk, for showing the app indoors" value={s.demoGps} onChange={(v) => void app.update({ demoGps: v })} />
      <H3>Data and privacy</H3>
      <Card><T weight="800">What leaves the phone</T><Small>Nothing. There is no account, no analytics and no server in a solo round. Location is used on the phone and never stored.</Small></Card>
      <Button kind="alt" title="Export my data" onPress={() => void app.exportAll()} />
      <Button kind="danger" title="Delete everything" onPress={() => setDel(true)} />
      <Small>Course map © OpenStreetMap contributors (ODbL). Ditches traced by BSCT from imagery. Not certified for competition use.</Small>
      <Small>{`MyCaddy version ${appJson.expo.version}`}</Small>
      <Sheet open={del} onClose={() => setDel(false)}>
        <H2>Delete everything?</H2>
        <T>Scores, shots, your twin, practice, recall cards and settings are removed, along with the encryption key. This cannot be undone.</T>
        <Button kind="danger" title="Delete" onPress={async () => { await app.wipe(); setDel(false); }} />
        <Button kind="alt" title="Keep my data" onPress={() => setDel(false)} />
      </Sheet>
    </Screen>
  );
}
