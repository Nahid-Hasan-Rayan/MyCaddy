// NHR - Nahid Hasan Rayan
// Onboarding.tsx: welcome, consent, caddy setup and the golfer's clubs, timed against 3 minutes
import React, { useRef, useState } from "react";
import { TextInput, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useApp } from "../state";
import { Button, Card, H1, H3, Row, Screen, Seg, Small, T, Toggle, useLook } from "../ui/kit";
import { CLUBS, THEMES, show } from "../core/settings";
import { PALETTES, THEME_LABEL } from "../ui/theme";
import { PHRASES } from "../core/phrases";

type Step = "welcome" | "consent" | "setup" | "bag";

// NHR: onboarding screen
export function Onboarding() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const [step, setStep] = useState<Step>("welcome");
  const started = useRef(Date.now());
  const [core, setCore] = useState(s.consent.core);

  if (step === "welcome")
    return (
      <Screen footer={<Button title="Get started" onPress={() => setStep("consent")} flex={1} />}>
        <Svg width={84} height={84} viewBox="0 0 120 120" style={{ marginTop: 24 }}>
          <Circle cx={60} cy={60} r={56} fill={p.accent} />
          <Path d="M50 92V28l30 12-30 12" stroke={p.onAccent} strokeWidth={6} fill="none" strokeLinejoin="round" />
          <Circle cx={50} cy={94} r={5} fill="#d23b2f" />
        </Svg>
        <T size={34} weight="800" style={{ marginTop: 16, letterSpacing: -0.6 }}>Your caddy.{"\n"}Your game.{"\n"}Your phone.</T>
        <T style={{ marginTop: 12 }}>A caddy that talks you round, learns how you really play, and never breaks the Rules.</T>
        <Card><T weight="800">Made for Malaysian golf</T><Small>Lightning and heat safety first. Bahasa Melayu for you and your caddie. Works with no signal.</Small></Card>
        <Small>No account. Nothing leaves your phone.</Small>
      </Screen>
    );

  if (step === "consent")
    return (
      <Screen footer={<Button title="Continue" disabled={!core} onPress={() => setStep("setup")} flex={1} />}>
        <H1>What stays on your phone</H1>
        <Card><T weight="800">Stored here, encrypted</T><Small>Scores, shots, your twin, practice and settings. Export or delete any time.</Small></Card>
        <Card><T weight="800">Location</T><Small>Measures distances on the phone while a round is open. Never stored, never sent.</Small></Card>
        <Card><T weight="800">Voice</T><Small>The caddy speaks through the phone. MyCaddy does not record audio.</Small></Card>
        <Toggle label="Keep my golf data on this phone" value={core} onChange={setCore} />
      </Screen>
    );

  if (step === "setup")
    return (
      <Screen footer={<Button title="Next: your clubs" onPress={() => setStep("bag")} flex={1} />}>
        <H1>Make your caddy yours</H1>
        <Small>Caddy name</Small>
        <TextInput accessibilityLabel="Caddy name" value={s.caddyName} maxLength={20} onChangeText={(t) => void app.update({ caddyName: t || "Bayu" })} style={{ fontSize: 17, color: p.ink, borderWidth: 1, borderColor: p.line, borderRadius: 12, padding: 12, backgroundColor: p.surface, minHeight: 48 }} />
        <H3>Look</H3>
        <Row style={{ flexWrap: "wrap" }}>
          {THEMES.map((t) => (
            <Card key={t} onPress={() => void app.update({ theme: t })} tone={s.theme === t ? "selected" : undefined} style={{ width: 96, padding: 8, alignItems: "center" }}>
              <View style={{ width: 60, height: 32, borderRadius: 8, flexDirection: "row", overflow: "hidden", borderWidth: 1, borderColor: p.line }}>
                <View style={{ flex: 1, backgroundColor: PALETTES[t].bg }} /><View style={{ flex: 1, backgroundColor: PALETTES[t].accent }} />
              </View>
              <Small center>{THEME_LABEL[t]}</Small>
            </Card>
          ))}
        </Row>
        <H3>Your language</H3>
        <Seg label="Language" options={[["en", "English"], ["ms", "Bahasa Melayu"]]} value={s.lang} onChange={(v) => void app.update({ lang: v })} />
        <H3>How much it talks</H3>
        <Seg label="Talk level" options={[["auto", "Automatic"], ["full", "Full"], ["brief", "Brief"], ["silent", "Only when asked"]]} value={s.talk} onChange={(v) => void app.update({ talk: v })} />
        <H3>Units</H3>
        <Seg label="Units" options={[["m", "Metres"], ["yd", "Yards"]]} value={s.units} onChange={(v) => void app.update({ units: v })} />
        <Button kind="alt" title={`Hear ${s.caddyName}`} onPress={() => app.send({ type: "routine", text: PHRASES[s.lang].routine, facts: [], asked: true })} />
      </Screen>
    );

  const secs = Math.round((Date.now() - started.current) / 1000);
  return (
    <Screen footer={<Button title={`Start using ${s.caddyName}`} flex={1} onPress={() => void app.update({ onboarded: true, consent: { core: true, lobby: false, at: Date.now() } }).then(() => app.flash(`Setup done in ${secs} s.`))} />}>
      <H1>How far do you hit?</H1>
      <Small>Your best guess is the starting point. The caddy then learns your real numbers from the shots you log.</Small>
      {CLUBS.map((c) => (
        <Row key={c} style={{ justifyContent: "space-between", minHeight: 52 }}>
          <T>{c}</T>
          <Row>
            <Button kind="alt" title="−" label={`${c} shorter`} onPress={() => void app.update({ stated: { ...s.stated, [c]: Math.max(30, (s.stated[c] ?? 100) - 5) } })} />
            <T weight="800" style={{ minWidth: 70, textAlign: "center" }}>{show(s.stated[c] ?? 0, s.units)} {s.units}</T>
            <Button kind="alt" title="+" label={`${c} longer`} onPress={() => void app.update({ stated: { ...s.stated, [c]: Math.min(350, (s.stated[c] ?? 100) + 5) } })} />
          </Row>
        </Row>
      ))}
      <Small>Setup time so far: {secs} s. Target under 3 minutes.</Small>
    </Screen>
  );
}
