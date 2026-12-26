// NHR - Nahid Hasan Rayan
// Onboarding.tsx: welcome, consent, caddy setup and the golfer's clubs, timed against 3 minutes
import React, { useRef, useState } from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { useSignal } from "../live";
import { Button, Field, Group, LIFT, H1, H3, IconButton, Item, Num, Row, Screen, Small, T, Toggle, Track, useLook } from "../ui/kit";
import { ThemePicker } from "../ui/ThemePicker";
import { Icon, Mark, type IconName } from "../ui/icons";
import { CLUBS, show } from "../core/settings";
import { PHRASES } from "../core/phrases";
import { CourseMap } from "./CourseMap";
import { LegalReader } from "./Legal";
import { acceptNow, type LegalKind } from "../core/legal";

type Step = "welcome" | "consent" | "setup" | "bag";
const STEPS: Step[] = ["consent", "setup", "bag"];

// NHR: shows how far through setup the golfer is
function Progress({ step, onBack }: { step: Step; onBack: () => void }) {
  const { p } = useLook();
  const i = STEPS.indexOf(step);
  return (
    <Row style={{ marginLeft: -12, marginBottom: 12 }}>
      <IconButton name="back" label="Back" onPress={onBack} />
      <View accessible accessibilityLabel={`Step ${i + 1} of 3`} style={{ flex: 1, flexDirection: "row", gap: 6 }}>{STEPS.map((x, k) => <View key={x} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: k <= i ? p.accent : p.line }} />)}</View>
    </Row>
  );
}

function Promise_({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const { p } = useLook();
  return <Row gap={16} style={{ alignItems: "flex-start", marginTop: 22 }}><View style={{ paddingTop: 2 }}><Icon name={icon} size={26} color={p.accent} /></View><View style={{ flex: 1 }}><T weight="700">{title}</T><T muted>{text}</T></View></Row>;
}

// NHR: onboarding screen
export function Onboarding() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const [step, setStep] = useState<Step>("welcome");
  const started = useRef(Date.now());
  const [core, setCore] = useState(s.consent.core);
  const [agree, setAgree] = useState(false);
  const [heard, setHeard] = useState(false);
  const talking = useSignal(app.talking);
  const [read, setRead] = useState<LegalKind | null>(null);

  if (step === "welcome")
    return (
      <Screen lift bleed={<CourseMap paint={p.rough} pack={app.course.pack} height={320} foot={LIFT} />} footer={<Button title="Set up my caddy" onPress={() => setStep("consent")} flex={1} />}>
        <Row gap={12} style={{ marginTop: 8 }}><Mark size={44} ink={p.accent} flag={p.pin} /><T size={24} weight="800" style={{ letterSpacing: -0.4 }}>MyCaddy</T></Row>
        <T size={38} weight="800" tight style={{ marginTop: 18, letterSpacing: -1.1 }}>Know your distance, give or take.</T>
        <T muted style={{ marginTop: 12 }}>A caddy that shows how sure it is, learns how far you really hit, and keeps to the Rules.</T>
        <T muted style={{ marginTop: 12 }}>Works with no signal and no account.</T>
      </Screen>
    );

  if (step === "consent")
    return (
      <Screen footer={<Button title="Continue" disabled={!core || !agree} onPress={() => setStep("setup")} flex={1} />}>
        <Progress step={step} onBack={() => setStep("welcome")} />
        <H1>Your golf stays on your phone</H1>
        <Promise_ icon="shield" title="Stored here, encrypted" text="Scores, shots, practice and settings. Export or delete them any time." />
        <Promise_ icon="play" title="Location measures distance" text="Only while a round is open. Never stored, never sent." />
        <Promise_ icon="mic" title="It listens only when you ask" text="Tap the microphone and it stays on, with a bar on screen, until you tap Off. Speech becomes text on this phone. What you ask me to remember is encrypted here. Voice ID is optional, and keeps numbers, never recordings." />
        <View style={{ backgroundColor: p.surface, borderRadius: 14, paddingHorizontal: 14, marginTop: 28 }}>
          <Toggle label="Keep my golf data on this phone" hint="Needed to save your scores" value={core} onChange={setCore} />
          <Toggle last label="I agree to the Terms of Use and Privacy Notice" hint="I am 18 or older, or I have a parent's or guardian's permission" value={agree} onChange={setAgree} />
        </View>
        <Row gap={10} style={{ marginTop: 12 }}>
          <Button flex={1} kind="ghost" title="Terms of Use" onPress={() => setRead("terms")} />
          <Button flex={1} kind="ghost" title="Privacy Notice" onPress={() => setRead("privacy")} />
        </Row>
        <LegalReader kind={read} onClose={() => setRead(null)} />
      </Screen>
    );

  if (step === "setup")
    return (
      <Screen footer={<Button title="Next, my clubs" onPress={() => setStep("bag")} flex={1} />}>
        <Progress step={step} onBack={() => setStep("consent")} />
        <H1>Make the caddy yours</H1>
        <H3>Look</H3>
        <ThemePicker />
        <Group title="Caddy">
          <Item label="Speaks"><Track label="Language" options={[["en", "English"], ["ms", "Bahasa Melayu"]]} value={s.lang} onChange={(v) => void app.update({ lang: v })} /></Item>
          <Item label="Measures in"><Track label="Units" options={[["m", "Metres"], ["yd", "Yards"]]} value={s.units} onChange={(v) => void app.update({ units: v })} /></Item>
          <Toggle last label={`Answer when I say "Hey ${s.caddyName}"`} hint="The microphone listens for the name while the app is open. Other words are dropped, and no sound is kept. Uses more battery." value={s.voice.handsFree} onChange={(v) => void app.update((x) => ({ voice: { ...x.voice, handsFree: v } }))} />
        </Group>
        <Button style={{ marginTop: 16 }} icon="sound" kind="alt" title={talking ? "Stop" : `Hear ${s.caddyName}`} onPress={() => (talking ? app.stopSpeaking() : (setHeard(true), app.speak(PHRASES[s.lang].hello)))} />
        {heard ? <T muted center style={{ marginTop: 12 }}>{`"${PHRASES[s.lang].hello}"`}</T> : null}
        {heard ? <Small center style={{ marginTop: 6 }}>No sound? Turn up the media volume with the buttons on the side of the phone.</Small> : null}
      </Screen>
    );

  const secs = Math.round((Date.now() - started.current) / 1000);
  return (
    <Screen footer={<Button title={`Start with ${s.caddyName}`} flex={1} onPress={() => void app.update((x) => ({ onboarded: true, voice: { ...x.voice, wakeAsked: true }, consent: { core: true, lobby: false, at: Date.now() }, legal: acceptNow(Date.now()) })).then(() => app.flash(`Ready. Setup took ${secs} seconds.`))} />}>
      <Progress step={step} onBack={() => setStep("setup")} />
      <H1>How far do you hit?</H1>
      <T muted>A rough guess is fine. Your real distances take over as you log shots.</T>
      <View style={{ marginTop: 14, backgroundColor: p.surface, borderRadius: 14, paddingHorizontal: 14 }}>
        {CLUBS.map((c, i) => (
          <Row key={c} style={{ justifyContent: "space-between", minHeight: 64, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg }}>
            <T weight="600">{c}</T>
            <Row>
              <IconButton tone="filled" name="minus" label={`${c} shorter`} onPress={() => void app.update({ stated: { ...s.stated, [c]: Math.max(30, (s.stated[c] ?? 100) - 5) } })} />
              <Num size={28} style={{ minWidth: 58, textAlign: "center" }}>{show(s.stated[c] ?? 0, s.units)}</Num>
              <IconButton tone="filled" name="plus" label={`${c} longer`} onPress={() => void app.update({ stated: { ...s.stated, [c]: Math.min(350, (s.stated[c] ?? 100) + 5) } })} />
            </Row>
          </Row>
        ))}
      </View>
      <Small style={{ marginTop: 10 }}>{`In ${s.units === "m" ? "metres" : "yards"}`}</Small>
    </Screen>
  );
}
