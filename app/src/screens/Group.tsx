// NHR - Nahid Hasan Rayan
// Group.tsx: start or join a group of up to four phones; the organiser lets each player in
import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Badge, Button, H1, H2, H3, Row, Sheet, Small, T, Toggle, useField, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { explain, parseInvite, showCode } from "../core/lobby";
import { groupName } from "../core/settings";

// NHR: group sheet
export function Group(props: { open: boolean; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <GroupBody {...props} /> : null;
}

function GroupBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const L = app.lobby;
  const st = L.state;
  const s = app.settings;
  const [code, setCode] = useState("");
  const name = groupName(s);
  const consent = s.consent.lobby;
  const problem = explain(st);
  const dot = (state: string) => (state === "online" ? p.accent : state === "away" ? p.sand : p.muted);
  const link = st.link === "online" ? "Connected" : st.link === "connecting" ? "Connecting. A sleeping server takes about a minute to wake." : "Offline. Scores are kept here.";

  const consentBox = (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 12 }}>
      <Toggle last label="Share my name and scores with the group" hint="Only through the group server, kept in memory and deleted after 24 hours. Never your location." value={consent} onChange={(v) => void app.update({ consent: { ...s.consent, lobby: v } })} />
    </View>
  );

  return (
    <Sheet open={open} onClose={onClose}>
      <H1>Group round</H1>
      {st.phase === "idle" || st.phase === "denied" || st.phase === "expired" || st.phase === "failed" ? (
        <>
          <T muted>Up to four phones share one scorecard. Each player keeps their own caddy.</T>
          {problem ? <View style={{ marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: p.surface2 }}><T weight="600">{problem}</T></View> : null}
          {consentBox}
          <Button style={{ marginTop: 14 }} title="Start a group" disabled={!consent} onPress={() => void L.create(name, s.mode === "competition" ? "competition" : "play", app.round?.holes ?? 18)} />
          <H3>Or join one</H3>
          <Row>
            <TextInput accessibilityLabel="Group code or invite link" autoCapitalize="characters" placeholder="Code, for example ABC 234" placeholderTextColor={field.placeholderTextColor} value={code} onChangeText={setCode} style={[field.style, { flex: 1 }]} />
          </Row>
          <Button style={{ marginTop: 10 }} kind="alt" title="Join" disabled={!consent || !parseInvite(code)} onPress={() => { const c = parseInvite(code); if (c) void L.join(c, name); }} />
          {code && !parseInvite(code) ? <Small style={{ marginTop: 6 }}>Codes are six letters and numbers, without 0, O, 1 or I.</Small> : null}
        </>
      ) : (
        <>
          <Row style={{ justifyContent: "space-between", marginTop: 4 }}>
            <Badge text={st.role === "organiser" ? "Organiser" : "Player"} />
            <Small>{link}</Small>
          </Row>
          {st.code ? (
            <View style={{ marginTop: 14, padding: 16, borderRadius: radius.md, backgroundColor: p.surface, alignItems: "center" }}>
              <Small>Group code</Small>
              <T size={40} weight="800" style={{ letterSpacing: 4 }}>{showCode(st.code)}</T>
            </View>
          ) : null}
          {st.phase === "waiting" ? <View style={{ marginTop: 14 }}><T weight="700">Waiting for the organiser</T><Small>They see your name and choose to let you in.</Small></View> : null}
          {problem ? <View style={{ marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: p.surface2 }}><T weight="600">{problem}</T></View> : null}
          {st.role === "organiser" && L.invite ? <Button style={{ marginTop: 12 }} kind="alt" title="Invite by WhatsApp or SMS" onPress={() => void app.shareText(L.invite!)} /> : null}
          {st.requests.length ? <H3>Asking to join</H3> : null}
          {st.requests.map((r) => (
            <Row key={r.playerId} style={{ minHeight: 60, justifyContent: "space-between" }}>
              <T weight="600" style={{ flex: 1 }}>{r.name}</T>
              <Button kind="primary" title="Let in" label={`Let ${r.name} in`} onPress={() => L.approve(r.playerId, true)} />
              <Button kind="ghost" title="No" label={`Turn ${r.name} away`} onPress={() => L.approve(r.playerId, false)} />
            </Row>
          ))}
          {st.members.length ? <H3>{`Players, ${st.members.length} of 4`}</H3> : null}
          {st.members.map((m) => (
            <Row key={m.id} style={{ minHeight: 52 }} gap={12}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: dot(m.state) }} />
              <T weight="600" style={{ flex: 1 }}>{m.id === st.myId ? `${m.name} (you)` : m.name}</T>
              <Small>{m.state}</Small>
            </Row>
          ))}
          {st.role === "organiser" && st.phase === "in" ? (
            <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 12 }}>
              <Toggle last label="Lock to Competition" hint="Every phone shows distances only, no advice" value={st.lock === "competition"} onChange={(v) => L.lock(v)} />
            </View>
          ) : st.lock === "competition" ? <Small style={{ marginTop: 10 }}>The organiser locked this round to Competition.</Small> : null}
          <H2 style={{ marginTop: 18 }}>{" "}</H2>
          <Button kind="ghost" title="Leave the group" onPress={() => void L.leave()} />
          <Small style={{ marginTop: 6 }}>Leaving keeps every score on this phone.</Small>
        </>
      )}
    </Sheet>
  );
}
