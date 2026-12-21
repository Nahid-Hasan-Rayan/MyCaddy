// NHR - Nahid Hasan Rayan
// Caddy.tsx: everything the caddy said as text, commands, the why, and the card for a human caddie
import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, H1, H2, IconButton, Num, Row, Screen, Sheet, Small, T, useField, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { cardNote } from "../core/caddy";
import { helpText, understand } from "../core/assistant";
import { show } from "../core/settings";

const LABEL: Record<string, string> = { club_advice: "club", layup: "lay up", distance: "distance", pace: "reminder", routine: "routine", tee_insight: "insight", safety_alert: "safety", scoring: "note", request: "you" };

// NHR: caddy screen
export function Caddy() {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const [why, setWhy] = useState(false);
  const [card, setCard] = useState(false);
  const [text, setText] = useState("");
  const lines = app.outbox.transcript.slice(-12);
  const ms = app.settings.caddieLang === "ms";
  const ms0 = app.settings.lang === "ms";
  const talk = app.outCtx().talk;
  const mode = app.round?.handicapRound ? "Handicap round, no advice" : app.settings.mode === "competition" ? "Competition, no advice" : app.quiet ? "Quiet. Safety alerts still sound" : talk === "brief" ? "Keeping it brief" : talk === "silent" ? "Speaks only when asked" : "Ready when you ask";
  const command = (raw = text) => {
    const t = raw.trim();
    if (!t) return;
    app.outbox.say("me", t, "request");
    const it = understand(t, app.round?.players ?? []);
    if (it.kind === "quiet") app.setQuiet(true);
    else if (it.kind === "resume") app.setQuiet(false);
    else if (it.kind === "why") setWhy(true);
    else if (["club", "distance", "hazards", "layup", "next", "previous", "score"].includes(it.kind)) app.outbox.say("system", app.round && !app.round.ended ? (ms0 ? "Tanya di skrin lubang, dengan butang mikrofon." : "Ask on the hole screen with the microphone button, where I can see your position.") : ms0 ? "Mulakan pusingan dahulu." : "Start a round first.", "scoring");
    else app.outbox.say("system", helpText(app.settings.lang), "scoring");
    setText("");
  };
  return (
    <Screen footer={<><TextInput accessibilityLabel="Type to the caddy" placeholder="quiet, resume, why or help" placeholderTextColor={field.placeholderTextColor} value={text} onChangeText={setText} onSubmitEditing={() => command()} style={[field.style, { flex: 1 }]} /><IconButton tone="filled" name="send" label="Send" onPress={() => command()} /></>}>
      <H1>{app.settings.caddyName}</H1>
      <T muted>{mode}</T>
      {(() => {
        const a = app.attention();
        if (a.level === "inactive") return null;
        const word = a.level === "full" ? "Full answers" : a.level === "brief" ? "Brief answers" : "Only when asked";
        return (
          <View style={{ marginTop: 14, padding: 14, borderRadius: radius.md, backgroundColor: p.surface }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T weight="700">{app.settings.talk === "auto" ? `Automatic: ${word}` : `Set to ${app.settings.talk}`}</T>
              <Num size={22}>{`${a.score ?? 0}/100`}</Num>
            </Row>
            {a.reasons.map((r, i) => <Small key={i} style={{ marginTop: 4 }}>{r}</Small>)}
            <Small style={{ marginTop: 6 }}>Load comes from what you do in the app only, never from your body.</Small>
          </View>
        );
      })()}
      <Row style={{ marginTop: 16, marginBottom: 8 }}>
        <Button flex={1} kind="alt" title="Why?" onPress={() => setWhy(true)} />
        <Button flex={1.2} kind="alt" title={app.quiet ? "Resume" : "Quiet"} onPress={() => app.setQuiet(!app.quiet)} />
        <Button flex={1.6} kind="alt" title="Caddie card" label="Card for my caddie" onPress={() => setCard(true)} />
      </Row>
      {lines.length === 0 ? <View style={{ paddingVertical: 36 }}><T weight="700">Nothing said yet</T><T muted>Tap "What club?" on the hole screen. Everything I say is also written here.</T></View> : null}
      {lines.map((l, i) => {
        const me = l.who === "me";
        return (
          <View key={i} style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "86%", marginTop: 12 }}>
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.md + 4, borderBottomLeftRadius: me ? radius.md + 4 : 4, borderBottomRightRadius: me ? 4 : radius.md + 4, backgroundColor: me ? p.accent : l.who === "system" ? p.surface2 : p.surface }}>
              <T color={me ? p.onAccent : undefined}>{l.text}</T>
            </View>
            <Small style={{ marginTop: 3, alignSelf: me ? "flex-end" : "flex-start" }}>{`${new Date(l.ts).toTimeString().slice(0, 5)}, ${LABEL[l.type] ?? l.type.replace(/_/g, " ")}`}</Small>
          </View>
        );
      })}
      {app.outbox.held.length ? <Small style={{ marginTop: 12 }}>{`${app.outbox.held.length} held while quiet`}</Small> : null}
      <Sheet open={why} onClose={() => setWhy(false)}>
        <H2>Why?</H2>
        {(app.outbox.lastWhy.length ? app.outbox.lastWhy : ["Ask for a club first. Then every number behind the answer shows here."]).map((w, i) => <T key={i} style={{ marginTop: 12 }}>{w}</T>)}
        <Button style={{ marginTop: 20 }} kind="alt" title="Close" onPress={() => setWhy(false)} />
      </Sheet>
      <Sheet open={card} onClose={() => setCard(false)}>
        <H2>{ms ? "Kad untuk kedi" : "Card for my caddie"}</H2>
        <T muted>{cardNote(app.models, ms ? "ms" : "en")}</T>
        <View style={{ marginTop: 12 }}>
          {app.models.map((m) => (
            <Row key={m.club} style={{ justifyContent: "space-between", minHeight: 50, borderBottomWidth: 1, borderBottomColor: p.line }}>
              <T size={21} weight="600">{m.count ? m.club : `${m.club} *`}</T>
              <Row gap={5} style={{ alignItems: "baseline" }}><Num size={32}>{show(m.mean, app.settings.units)}</Num><T muted>{app.settings.units}</T></Row>
            </Row>
          ))}
        </View>
        <Small style={{ marginTop: 12 }}>{ms ? "Ditunjukkan dengan persetujuan pemain." : "Shown with the golfer's consent."}</Small>
      </Sheet>
    </Screen>
  );
}
