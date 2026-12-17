// NHR - Nahid Hasan Rayan
// Caddy.tsx: everything the caddy said as text, commands, the why, and the card for a human caddie
import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, Card, H2, Row, Screen, Sheet, Small, T, useLook } from "../ui/kit";
import { cardNote } from "../core/caddy";
import { show } from "../core/settings";

const LABEL: Record<string, string> = { club_advice: "club", layup: "lay up", distance: "distance", pace: "reminder", routine: "routine", tee_insight: "insight", safety_alert: "safety", scoring: "note", request: "you" };

// NHR: caddy screen
export function Caddy() {
  const app = useApp();
  const { p } = useLook();
  const [why, setWhy] = useState(false);
  const [card, setCard] = useState(false);
  const [text, setText] = useState("");
  const lines = app.outbox.transcript.slice(-12);
  const ms = app.settings.caddieLang === "ms";
  const command = () => {
    const t = text.trim().toLowerCase();
    if (!t) return;
    app.outbox.say("me", text.trim(), "request");
    if (/quiet|diam/.test(t)) app.setQuiet(true);
    else if (/resume|talk|cakap/.test(t)) app.setQuiet(false);
    else if (/why|kenapa/.test(t)) setWhy(true);
    else app.outbox.say("system", "Try: quiet, resume, why. Scores go in the Scorecard.", "scoring");
    setText("");
  };
  return (
    <Screen>
      <Row style={{ justifyContent: "space-between" }}><H2>{app.settings.caddyName}</H2><Small>{`${app.round?.handicapRound ? "handicap round" : app.settings.mode} · talk ${app.outCtx().talk}`}</Small></Row>
      {lines.length === 0 ? <Small>Ask on the hole screen. Everything I say also appears here as text.</Small> : null}
      {lines.map((l, i) => (
        <View key={i} style={{ alignSelf: l.who === "me" ? "flex-end" : "flex-start", maxWidth: "88%", marginVertical: 4, padding: 12, borderRadius: 16, backgroundColor: l.who === "me" ? p.ink : l.who === "system" ? p.surface2 : p.surface, borderWidth: l.who === "me" ? 0 : 1, borderColor: p.line }}>
          <T color={l.who === "me" ? p.bg : undefined}>{l.text}</T>
          <Small>{`${new Date(l.ts).toTimeString().slice(0, 5)} · ${LABEL[l.type] ?? l.type.replace(/_/g, " ")}`}</Small>
        </View>
      ))}
      {app.outbox.held.length ? <Small>{`${app.outbox.held.length} message(s) held while quiet.`}</Small> : null}
      <Row style={{ flexWrap: "wrap", marginTop: 8 }}>
        <Button kind="alt" title="Why?" onPress={() => setWhy(true)} />
        <Button kind="alt" title={app.quiet ? "Resume" : "Quiet"} onPress={() => app.setQuiet(!app.quiet)} />
        <Button kind="alt" title="Card for my caddie" onPress={() => setCard(true)} />
      </Row>
      <Row style={{ marginTop: 8 }}>
        <TextInput accessibilityLabel="Type to the caddy" placeholder="quiet, resume, why" placeholderTextColor={p.muted} value={text} onChangeText={setText} onSubmitEditing={command} style={{ flex: 1, fontSize: 17, color: p.ink, borderWidth: 1, borderColor: p.line, borderRadius: 12, padding: 12, minHeight: 48 }} />
        <Button title="Send" onPress={command} />
      </Row>
      <Sheet open={why} onClose={() => setWhy(false)}>
        <H2>Why</H2>
        {(app.outbox.lastWhy.length ? app.outbox.lastWhy : ["Ask for a club first."]).map((w, i) => <T key={i} style={{ marginVertical: 4 }}>{`• ${w}`}</T>)}
        <Small>Every number came from the engine. The number guard blocks any spoken number that is not in these facts.</Small>
      </Sheet>
      <Sheet open={card} onClose={() => setCard(false)}>
        <H2>{ms ? "Kad untuk kedi" : "Card for my caddie"}</H2>
        <Small>{cardNote(app.models, ms ? "ms" : "en")}</Small>
        {app.models.map((m) => (
          <Row key={m.club} style={{ justifyContent: "space-between", minHeight: 44 }}>
            <T size={20} weight="800">{m.count ? m.club : `${m.club} *`}</T>
            <T size={22} weight="800">{`${show(m.mean, app.settings.units)} ${app.settings.units}`}</T>
          </Row>
        ))}
        <Card><Small>{ms ? "Ditunjukkan dengan persetujuan pemain." : "Shown with the golfer's consent."}</Small></Card>
      </Sheet>
    </Screen>
  );
}
