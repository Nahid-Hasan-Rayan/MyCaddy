// NHR - Nahid Hasan Rayan
// MemoryView.tsx: everything the caddy has kept, in plain words, each with its own delete button
import React, { useState } from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { Button, H2, H3, IconButton, Row, Sheet, Small, T, useLook } from "../ui/kit";
import { emptyMemory, factText } from "../core/memory";

// NHR: memory sheet
export function MemoryView(props: { open: boolean; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <MemoryViewBody {...props} /> : null;
}

function MemoryViewBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const [sure, setSure] = useState(false);
  const m = app.memory;
  const lang = app.settings.lang;
  const ms = lang === "ms";
  const words = Object.entries(m.words).filter(([, w]) => w.n >= 2);
  const line = (key: string, text: string, small: string, remove: () => void) => (
    <Row key={key} style={{ minHeight: 56, borderBottomWidth: 1, borderBottomColor: p.line, justifyContent: "space-between" }}>
      <View style={{ flex: 1, paddingVertical: 8 }}><T>{text}</T>{small ? <Small>{small}</Small> : null}</View>
      <IconButton name="minus" label={`Forget: ${text}`} onPress={remove} />
    </Row>
  );
  const day = (ts: number) => new Date(ts).toLocaleDateString();
  return (
    <Sheet open={open} onClose={() => { setSure(false); onClose(); }}>
      <H2>{ms ? "Apa yang saya ingat" : "What I remember"}</H2>
      <Small>{ms ? "Disimpan secara tersulit di telefon ini. Butiran kesihatan dan kata laluan tidak disimpan." : "Kept encrypted on this phone. Health details and passwords are not kept."}</Small>
      <H3>{ms ? "Tentang anda" : "About you"}</H3>
      {m.facts.length ? [...m.facts].reverse().map((f) => line(`${f.kind}-${f.subject}`, factText(f, lang).replace(/^./, (c) => c.toUpperCase()), day(f.ts), () => app.learn((x) => ({ ...x, facts: x.facts.filter((y) => !(y.kind === f.kind && y.subject === f.subject)) })))) : <T muted>{ms ? 'Cuba "saya suka badminton".' : 'Try "I like badminton" or "my goal is to break 90".'}</T>}
      <H3>{ms ? "Nota" : "Notes"}</H3>
      {m.notes.length ? [...m.notes].reverse().slice(0, 60).map((n) => line(n.id, n.text, `${day(n.ts)}${n.hole ? `, ${ms ? "lubang" : "hole"} ${n.hole}` : ""}`, () => app.learn((x) => ({ ...x, notes: x.notes.filter((y) => y.id !== n.id) })))) : <T muted>{ms ? 'Cuba "ingat saya letak kereta di B2".' : 'Try "remember I parked at B2".'}</T>}
      {words.length ? <H3>{ms ? "Perkataan anda" : "Your own words"}</H3> : null}
      {words.map(([k, w]) => line(k, `"${k}"`, w.means, () => app.learn((x) => ({ ...x, words: Object.fromEntries(Object.entries(x.words).filter(([y]) => y !== k)) }))))}
      <Small style={{ marginTop: 16 }}>{ms ? `${m.journal.length} perbualan terkini juga disimpan.` : `The latest ${m.journal.length} exchanges are kept too.`}</Small>
      {sure ? (
        <Row style={{ marginTop: 12 }}>
          <Button flex={1} kind="alt" title={ms ? "Simpan" : "Keep"} onPress={() => setSure(false)} />
          <Button flex={1} kind="danger" title={ms ? "Lupakan semua" : "Forget everything"} onPress={() => { app.learn(() => emptyMemory()); setSure(false); }} />
        </Row>
      ) : <Button style={{ marginTop: 12 }} kind="ghost" title={ms ? "Lupakan semua" : "Forget everything"} onPress={() => setSure(true)} />}
    </Sheet>
  );
}
