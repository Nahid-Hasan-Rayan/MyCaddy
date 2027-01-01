// NHR - Nahid Hasan Rayan
// Caddy.tsx: everything the caddy said as text, commands, the why, and the card for a human caddie
import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, Card, Fold, H1, H2, IconButton, Num, Row, Screen, Sheet, Small, T, useField, useLook } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { clock, shortDay } from "../core/dates";
import { cardNote } from "../core/caddy";
import { caddyLabel, show } from "../core/settings";
import { useSignal } from "../live";
import { useVoiceHub } from "../voiceHub";

const LABEL: Record<string, string> = { club_advice: "club", layup: "lay up", distance: "distance", pace: "reminder", routine: "routine", tee_insight: "insight", safety_alert: "safety", scoring: "note", request: "you" };

// NHR: things to say when nothing has been said yet; each one works without a round
const STARTERS = ["Introduce yourself", "Explain the app", "How do I break 90?", "What happens if I lose my ball?", "What should I work on?"];

// NHR: caddy screen
export function Caddy() {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const [why, setWhy] = useState(false);
  const [card, setCard] = useState(false);
  const [text, setText] = useState("");
  const hub = useVoiceHub();
  useSignal(app.lines);
  const lines = app.outbox.transcript.slice(-12);
  // NHR: the card for the caddie has its own language; everything else follows the app
  const ms = app.settings.caddieLang === "ms";
  const ms0 = app.settings.lang === "ms";
  const talk = app.outCtx().talk;
  const mode = app.round?.handicapRound ? "Handicap round, no advice" : app.settings.mode === "competition" ? "Competition, no advice" : app.quiet ? "Quiet. Safety alerts still sound" : talk === "brief" ? "Keeping it brief" : talk === "silent" ? "Speaks only when asked" : "Ready when you ask";
  // NHR: typed words go to the same conversation as speech, so typing and talking behave alike
  const command = (raw = text) => {
    const t = raw.trim();
    if (!t) return;
    setText("");
    hub.openWith(t, true);
  };
  return (
    <Screen follow={app.outbox.transcript.length} footer={<><TextInput accessibilityLabel="Type to the caddy" placeholder="Ask me anything" placeholderTextColor={field.placeholderTextColor} value={text} onChangeText={setText} onSubmitEditing={() => command()} style={[field.style, { flex: 1, minWidth: 0 }]} /><IconButton tone="filled" name="send" label="Send" disabled={!text.trim()} onPress={() => command()} /><IconButton tone="filled" name="mic" label="Talk to the caddy" onPress={() => hub.setOpen(true)} /></>}>
      <H1>{caddyLabel(app.settings)}</H1>
      <T muted>{mode}</T>
      {(() => {
        const a = app.attention();
        if (a.level === "inactive") return null;
        const word = a.level === "full" ? "Full answers" : a.level === "brief" ? "Brief answers" : "Only when asked";
        return (
          <Fold title={app.settings.talk === "auto" ? `Automatic: ${word}` : `Set to ${app.settings.talk}`} summary={`How busy you seem: ${a.score ?? 0} of 100`}>
            {a.reasons.map((r, i) => <Small key={i} style={{ marginTop: 4 }}>{r}</Small>)}
            <Small style={{ marginTop: 6 }}>Load comes from what you do in the app only, never from your body.</Small>
          </Fold>
        );
      })()}
      <Row style={{ marginTop: 16, marginBottom: 8 }}>
        <Button flex={1} kind="alt" title="Why?" onPress={() => setWhy(true)} />
        <Button flex={1.2} kind="alt" title={app.quiet ? "Resume" : "Quiet"} onPress={() => app.setQuiet(!app.quiet)} />
        <Button flex={1.6} kind="alt" title="Caddie card" label="Card for my caddie" onPress={() => setCard(true)} />
      </Row>
      {app.settings.reminders.map((x) => (
        <Card key={x.id}>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <T weight="700">{x.hole !== null ? (ms0 ? `Lubang ${x.hole}` : `Hole ${x.hole}`) : `${new Date(x.at!).toDateString() === new Date().toDateString() ? "" : `${shortDay(x.at!, ms0)}, `}${clock(x.at!)}`}</T>
              <Small>{x.what || (x.kind === "timer" ? (ms0 ? "Pemasa" : "Timer") : x.kind === "alarm" ? (ms0 ? "Penggera" : "Alarm") : ms0 ? "Peringatan" : "Reminder")}</Small>
            </View>
            <Button kind="ghost" title={ms0 ? "Batal" : "Cancel"} label={ms0 ? "Batalkan peringatan ini" : "Cancel this reminder"} onPress={() => void app.update((o) => ({ reminders: o.reminders.filter((y) => y.id !== x.id) }))} />
          </Row>
        </Card>
      ))}
      {lines.length === 0 ? (
        <View style={{ paddingTop: 18 }}>
          <T weight="700">Try one of these</T>
          <T muted style={{ marginBottom: 4 }}>Tap it, type it or say it. Everything I say is also written here.</T>
          {STARTERS.map((x) => (
            <Card key={x} label={x} onPress={() => hub.openWith(x, true)}><Row style={{ justifyContent: "space-between" }}><T weight="600" style={{ flex: 1 }}>{x}</T><Icon name="next" size={18} color={p.muted} /></Row></Card>
          ))}
        </View>
      ) : null}
      {lines.map((l, i) => {
        const me = l.who === "me";
        return (
          <View key={i} style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "86%", marginTop: 12 }}>
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.md + 4, borderBottomLeftRadius: me ? radius.md + 4 : 4, borderBottomRightRadius: me ? 4 : radius.md + 4, backgroundColor: me ? p.accent : l.who === "system" ? p.surface2 : p.surface }}>
              <T color={me ? p.onAccent : undefined}>{l.text}</T>
            </View>
            <Small style={{ marginTop: 3, alignSelf: me ? "flex-end" : "flex-start" }}>{`${clock(l.ts)}, ${LABEL[l.type] ?? l.type.replace(/_/g, " ")}`}</Small>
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
