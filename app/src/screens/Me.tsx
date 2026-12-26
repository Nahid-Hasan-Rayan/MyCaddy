// NHR - Nahid Hasan Rayan
// Me.tsx: identity, look, caddy, play settings, alerts, data and privacy
import React, { useState } from "react";
import { Platform, View } from "react-native";
import { useApp } from "../state";
import { useVoiceHandlers, useVoiceHub } from "../voiceHub";
import { Button, Field, Fold, Group, H1, H2, H3, IconButton, Item, Num, Row, Screen, Seg, Sheet, Small, T, Toggle, Track, useLook } from "../ui/kit";
import { ThemePicker } from "../ui/ThemePicker";
import { Mark } from "../ui/icons";
import { shownName } from "../core/settings";
import appJson from "../../app.json";
import { LegalReader } from "./Legal";
import { MAKER, type LegalKind } from "../core/legal";
import { shortDay } from "../core/dates";
import { smooth } from "../core/smooth";
import { rulesReceipt } from "../core/receipt";

// NHR: me screen
export function Me() {
  const app = useApp();
  const hub = useVoiceHub();
  const { p } = useLook();
  const s = app.settings;
  const [del, setDel] = useState(false);
  const [read, setRead] = useState<LegalKind | null>(null);
  const slow = smooth.pauses.length;
  const name = shownName(s);
  useVoiceHandlers({
    open: (c) => (c.what === "terms" || c.what === "privacy" ? (setRead(c.what), c.what === "terms" ? "Terms of use." : "Privacy notice.") : undefined),
    close: () => (read || del ? (setRead(null), setDel(false), null) : undefined),
  });
  return (
    <Screen>
      <H1>{name === "You" ? "Your settings" : name}</H1>
      <T muted>{s.online.answers ? "Kept on this phone. Questions you ask go online while online answers are on." : "Everything here stays on this phone."}</T>
      <Group title="The basics">
        <Toggle label={`Answer when I say "Hey ${s.caddyName}"`} hint="While the app is open and the screen is on. Uses more battery." value={s.voice.handsFree} onChange={(v) => void app.update({ voice: { ...s.voice, handsFree: v } })} />
        <Button kind="alt" icon="mic" style={{ marginVertical: 10 }} title={`Teach and test "Hey ${s.caddyName}"`} onPress={() => void hub.run({ do: "open", what: "name" })} />
        <Toggle label="Speak out loud" value={s.speak} onChange={(v) => void app.update({ speak: v })} />
        <Item label="Mode"><Seg label="Mode" options={[["play", "Play"], ["learn", "Learn"], ["relax", "Relax"], ["practice", "Practice"], ["competition", "Competition"]]} value={s.mode} onChange={(v) => void app.update({ mode: v })} /></Item>
        <Row style={{ justifyContent: "space-between", minHeight: 68, borderBottomWidth: 1, borderBottomColor: p.bg }}>
          <T weight="600">Handicap index</T>
          <Row><IconButton tone="filled" name="minus" label="Lower handicap" onPress={() => void app.update({ handicapIndex: Math.max(-10, s.handicapIndex - 1) })} /><Num size={30} style={{ minWidth: 46, textAlign: "center" }}>{s.handicapIndex}</Num><IconButton tone="filled" name="plus" label="Higher handicap" onPress={() => void app.update({ handicapIndex: Math.min(54, s.handicapIndex + 1) })} /></Row>
        </Row>
        <Item label="You play"><Track label="Hand" options={[["right", "Right-handed"], ["left", "Left-handed"]]} value={s.hand} onChange={(v) => void app.update({ hand: v })} /></Item>
        <Item label="Distances in"><Track label="Units" options={[["m", "Metres"], ["yd", "Yards"]]} value={s.units} onChange={(v) => void app.update({ units: v })} /></Item>
        <Item last label="Speaks to you in"><Track label="Your language" options={[["en", "English"], ["ms", "Bahasa Melayu"]]} value={s.lang} onChange={(v) => void app.update({ lang: v })} /></Item>
      </Group>
      <Fold title="How it talks and listens" summary="Voice, speed, microphone and voice ID">
        <Item label="Your name for it" hint={`Shown on screen. Say "Hey ${s.caddyName}" to wake it, whatever you call it.`}><Field label="Your name for the caddy" placeholder={s.caddyName} value={s.caddyAlias} maxLength={16} onCommit={(t) => void app.update({ caddyAlias: t })} /></Item>
        <Item label="Caddie card in" hint="For the person carrying your bag"><Track label="Caddie language" options={[["ms", "Bahasa Melayu"], ["en", "English"]]} value={s.caddieLang} onChange={(v) => void app.update({ caddieLang: v })} /></Item>
        <Item label="How much it talks" hint={s.talk === "auto" ? "Says less when you are busy" : undefined}><Seg label="Talk level" options={[["auto", "Automatic"], ["full", "Full"], ["brief", "Brief"], ["silent", "Only when asked"]]} value={s.talk} onChange={(v) => void app.update({ talk: v })} /></Item>
        <Toggle last={!app.proxyReady} label="Pre-shot routine cue" hint="One short line after club advice" value={s.routine} onChange={(v) => void app.update({ routine: v })} />
        {app.proxyReady ? <Toggle last label="Varied wording online" hint="Off by default. Sends only the club and its numbers, never in Competition" value={s.onlineWording} onChange={(v) => void app.update({ onlineWording: v })} /> : null}
        <Toggle label="Microphone stays on" hint='One tap, then talk on any screen. Say "mic off" to stop. Uses more battery.' value={s.voice.stayOn} onChange={(v) => void app.update({ voice: { ...s.voice, stayOn: v } })} />
        <Toggle label="Keep listening" hint='When the microphone does not stay on: after each answer, until you say "thanks"' value={s.voice.conversation} onChange={(v) => void app.update({ voice: { ...s.voice, conversation: v } })} />
        <Item label="Speaking voice" hint={s.lang === "ms" ? "The calm voice speaks English only, so Malay uses your phone's voice" : "Calm is the caddy's own voice. Words it never recorded, such as names, use your phone's voice."}><Track label="Speaking voice" options={[["calm", "Calm"], ["phone", "Phone's voice"]]} value={s.voice.calm ? "calm" : "phone"} onChange={(v) => void app.update((x) => ({ voice: { ...x.voice, calm: v === "calm" } }))} /></Item>
        <Button kind="alt" icon="sound" style={{ marginVertical: 10 }} title="Hear the voice" onPress={() => app.speak("One shot at a time, then.")} />
        <Item label="Speaking speed"><Track label="Speaking speed" options={[[0.85, "Slower"], [1, "Normal"], [1.15, "Faster"]]} value={[0.85, 1, 1.15].reduce((a, b) => (Math.abs(b - s.voice.rate) < Math.abs(a - s.voice.rate) ? b : a), 1)} onChange={(v) => void app.update({ voice: { ...s.voice, rate: v } })} /></Item>
        <Button kind="alt" icon="mic" style={{ marginVertical: 10 }} title="Voice ID" label="Set up voice ID so the caddy knows who is speaking" onPress={() => void hub.run({ do: "open", what: "voice" })} />
        <Small style={{ marginTop: 8 }}>Calm voice made with Kokoro (Apache 2.0). Word meanings from Potion by Minish (MIT).</Small>
      </Fold>
      <Fold title="Name on the scorecard" summary={s.identity.useAlias ? "Shows your alias" : "Shows your real name"}>
        <Item label="Show"><Track label="Shown name" options={[["alias", "Alias"], ["real", "Real name"]]} value={s.identity.useAlias ? "alias" : "real"} onChange={(v) => void app.update({ identity: { ...s.identity, useAlias: v === "alias" } })} /></Item>
        <Item last label={s.identity.useAlias ? "Alias" : "Real name"}>
          {s.identity.useAlias
            ? <Field key="alias" label="Alias" placeholder="Choose an alias" value={s.identity.alias} maxLength={24} onCommit={(t) => void app.update((x) => ({ identity: { ...x.identity, alias: t } }))} />
            : <Field key="real" label="Real name" placeholder="Your name" value={s.identity.real} maxLength={24} onCommit={(t) => void app.update((x) => ({ identity: { ...x.identity, real: t } }))} />}
        </Item>
        <Small style={{ marginTop: 8 }}>MyCaddy never asks for proof of identity.</Small>
      </Fold>
      <Fold title="Look and text size" summary="Colours for sun or shade">
        <ThemePicker />
        <View style={{ height: 12 }} />
        <Item last label="Text size"><Track label="Text size" options={[[1, "Normal"], [1.15, "Large"], [1.3, "Larger"]]} value={s.textScale} onChange={(v) => void app.update({ textScale: v })} /></Item>
      </Fold>
      <Fold title="Memory and online answers" summary={`${s.memory ? "Remembers what you tell it" : "Memory off"}, ${s.online.answers ? "online answers on" : "offline"}`}>
        <Toggle label="Remember what I tell you" hint="Notes, likes and goals, encrypted on this phone" value={s.memory} onChange={(v) => void app.update({ memory: v })} />
        <Button kind="alt" style={{ marginVertical: 10 }} title="See what I remember" onPress={() => void hub.run({ do: "open", what: "memory" })} />
        <Toggle label="Online answers" hint="Weather, look-ups and open conversation. Sends your question, never your name, location or scores. Off in Competition, except the forecast." value={s.online.answers} onChange={(v) => void app.update({ online: { ...s.online, answers: v } })} />
        <Toggle last label="Personal online answers" hint="Also sends your likes and goals with a question" value={s.online.about} disabled={!s.online.answers} onChange={(v) => void app.update({ online: { ...s.online, about: v } })} />
        <Small style={{ marginTop: 8 }}>Forecast by Open-Meteo.com (CC BY 4.0). Look-ups from Wikipedia (CC BY-SA). Online answers can be wrong.</Small>
      </Fold>
      <Fold title="Alerts" summary="Thunder, water, calls, pace and tips">
        <Toggle label="Lightning, heat and daylight" hint="Always on" value disabled onChange={() => {}} />
        {app.missed.available ? <Toggle label="Note calls and messages while I play" hint="Who and when, never what they say. Tells you only when you ask." value={s.notices} onChange={(v) => { void app.update({ notices: v }); if (v && !app.missed.granted()) app.flash("One more step: tap Allow on this phone"); }} /> : null}
        {app.missed.available && s.notices && !app.missed.granted() ? (
          <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.bg }}>
            <Button kind="alt" title="Allow on this phone" onPress={() => app.missed.openSettings()} />
            <Small style={{ marginTop: 6 }}>Switch MyCaddy on in the list that opens. If it is grey, open the phone's Settings, Apps, MyCaddy, the three dots, then Allow restricted settings.</Small>
          </View>
        ) : null}
        {app.mic?.sky ? <Toggle label="Listen for thunder and sirens" hint="During a round, while the microphone is on. Stays on this phone." value={s.alerts.sky} onChange={(v) => void app.update({ alerts: { ...s.alerts, sky: v } })} /> : null}
        <Toggle label="Water reminders" hint={s.online.answers ? "By the forecast for the course" : "By the time of day. With online answers on, by the forecast"} value={s.alerts.water} onChange={(v) => void app.update({ alerts: { ...s.alerts, water: v } })} />
        <Toggle label="Pace of play" value={s.alerts.pace} onChange={(v) => void app.update({ alerts: { ...s.alerts, pace: v } })} />
        <Toggle label="Insights from my history" value={s.alerts.insights} onChange={(v) => void app.update({ alerts: { ...s.alerts, insights: v } })} />
        <Toggle last label="First-tee reminder about monkeys" value={s.alerts.wildlife} onChange={(v) => void app.update({ alerts: { ...s.alerts, wildlife: v } })} />
      </Fold>
      <Fold title="Demo and battery" summary="Battery saver, demo walk and sample golfer">
        <Toggle label="Battery saver" hint="Draws a plain map" value={s.saver} onChange={(v) => void app.update({ saver: v })} />
        <Item label="Speed check" hint={slow ? `${slow} ${slow === 1 ? "pause" : "pauses"} since you opened the app` : "Smooth since you opened the app"}><Button kind="alt" title="Share the speed check" onPress={() => void app.shareText(smooth.report(appJson.expo.version, `Android ${Platform.Version}`))} /></Item>
        <Toggle label="Demo walk" hint="For a classroom or a field: your steps move you along the hole" value={s.demoGps} onChange={(v) => void app.update({ demoGps: v })} />
        <Toggle last={!s.demoData} label="Demo data" hint="A sample golfer fills My Game, tee insight, practice and a group round. Your own data is kept apart and comes back when you switch this off." value={s.demoData} onChange={(v) => void app.setDemoData(v).then(() => app.flash(v ? "Demo data on. Your own history is kept safe." : "Your own history is back"))} />
        {s.demoData ? <Button kind="alt" title="Reset demo data" label="Start the sample golfer again from fresh" onPress={() => void app.setDemoData(true, true).then(() => app.flash("Demo data reset"))} /> : null}
      </Fold>
      {app.round ? <Button style={{ marginTop: 12 }} kind="alt" icon="shield" title="Share rules receipt" label="Share a record of what the caddy said and held back this round" onPress={() => void app.shareText(rulesReceipt(app.outbox.log, { course: app.course.pack.name, startedAt: app.round!.startedAt, mode: s.mode === "competition" || app.round!.handicapRound ? "competition" : s.mode, distanceAllowed: s.distanceAllowed, version: appJson.expo.version, now: Date.now() }, app.outbox.tally))} /> : null}
      {app.round ? <Small style={{ marginTop: 6 }}>For a Committee or playing partner: what was given and what the Rules held back.</Small> : null}
      <Button style={{ marginTop: 18 }} icon="walk" title="Classroom demo guide" label="Open the classroom demo guide" onPress={() => app.setGuide(true)} />
      <Small style={{ marginTop: 6 }}>Shows the whole system step by step, indoors, without the course.</Small>
      <H3>Your data</H3>
      <T muted>{s.online.answers ? "In a solo round, only the questions you ask leave this phone." : "Nothing leaves this phone in a solo round."}{" "}There is no account and no analytics. Your location measures distances and is never stored.</T>
      <Button style={{ marginTop: 14 }} kind="alt" title="Export my data" onPress={() => void app.exportAll()} />
      <Button style={{ marginTop: 10 }} kind="ghost" title="Delete everything" onPress={() => setDel(true)} />
      <Row gap={10} style={{ marginTop: 10 }}>
        <Button flex={1} kind="ghost" title="Terms of Use" onPress={() => setRead("terms")} />
        <Button flex={1} kind="ghost" title="Privacy Notice" onPress={() => setRead("privacy")} />
      </Row>
      {s.legal.at ? <Small style={{ marginTop: 6 }}>{`Terms and privacy notice accepted on ${shortDay(s.legal.at, false)}`}</Small> : null}
      <Row gap={12} style={{ marginTop: 28, alignItems: "flex-start" }}>
        <Mark size={34} ink={p.accent} flag={p.pin} />
        <View style={{ flex: 1 }}><T size={14} weight="700">{`MyCaddy ${appJson.expo.version}`}</T><Small>{`Made by ${MAKER}. Course map © OpenStreetMap contributors (ODbL). Ditches traced by BSCT from imagery. Not certified for competition use.`}</Small></View>
      </Row>
      <LegalReader kind={read} onClose={() => setRead(null)} />
      <Sheet open={del} onClose={() => setDel(false)}>
        <H2>Delete everything?</H2>
        <T style={{ marginTop: 10 }}>Your scores, shots, bag, practice, recall cards, notes, voices and settings are removed, along with the encryption key. This cannot be undone.</T>
        <Button style={{ marginTop: 20 }} kind="alt" title="Keep my data" onPress={() => setDel(false)} />
        <Button style={{ marginTop: 10 }} kind="danger" title="Delete everything" onPress={async () => { await app.wipe(); setDel(false); }} />
      </Sheet>
    </Screen>
  );
}
