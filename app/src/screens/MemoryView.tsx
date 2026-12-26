// NHR - Nahid Hasan Rayan
// MemoryView.tsx: everything the caddy has kept, in plain words, each with its own delete button
import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, H2, H3, IconButton, Row, Sheet, Small, T, useField, useLook } from "../ui/kit";
import { learnAnswer, refuseToLearn } from "../brain/learn";
import { shortDay } from "../core/dates";
import { useSignal } from "../live";
import { notKept } from "../core/dialog";
import { emptyMemory, factText } from "../core/memory";

// NHR: memory sheet
export function MemoryView(props: { open: boolean; onClose: () => void; onLog: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <MemoryViewBody {...props} /> : null;
}

function MemoryViewBody({ open, onClose, onLog }: { open: boolean; onClose: () => void; onLog: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [sure, setSure] = useState(false);
  const m = useSignal(app.learned);
  const lang = app.settings.lang;
  const ms = lang === "ms";
  const words = Object.entries(m.words).filter(([, w]) => w.n >= 2);
  const line = (key: string, text: string, small: string, remove: () => void) => (
    <Row key={key} style={{ minHeight: 56, borderBottomWidth: 1, borderBottomColor: p.line, justifyContent: "space-between" }}>
      <View style={{ flex: 1, paddingVertical: 8 }}><T>{text}</T>{small ? <Small>{small}</Small> : null}</View>
      <IconButton name="minus" label={`Forget: ${text}`} onPress={remove} />
    </Row>
  );
  const day = (ts: number) => shortDay(ts, ms);
  return (
    <Sheet page open={open} onClose={() => { setSure(false); onClose(); }}>
      <H2>{ms ? "Apa yang saya ingat" : "What I remember"}</H2>
      <Small>{ms ? "Disimpan secara tersulit di telefon ini. Butiran kesihatan dan kata laluan tidak disimpan." : "Kept encrypted on this phone. Health details and passwords are not kept."}</Small>
      <H3>{ms ? "Tentang anda" : "About you"}</H3>
      {m.facts.length ? [...m.facts].reverse().map((f) => line(`${f.kind}-${f.subject}`, factText(f, lang).replace(/^./, (c) => c.toUpperCase()), day(f.ts), () => app.learn((x) => ({ ...x, facts: x.facts.filter((y) => !(y.kind === f.kind && y.subject === f.subject)) })))) : <T muted>{ms ? 'Cuba "saya suka badminton".' : 'Try "I like badminton" or "my goal is to break 90".'}</T>}
      <H3>{ms ? "Nota" : "Notes"}</H3>
      {m.notes.length ? [...m.notes].reverse().slice(0, 60).map((n) => line(n.id, n.text, `${day(n.ts)}${n.hole ? `, ${ms ? "lubang" : "hole"} ${n.hole}` : ""}`, () => app.learn((x) => ({ ...x, notes: x.notes.filter((y) => y.id !== n.id) })))) : <T muted>{ms ? 'Cuba "ingat saya letak kereta di B2".' : 'Try "remember I parked at B2".'}</T>}
      {m.asked.length ? <H3>{ms ? "Belum saya pelajari" : "Not learned yet"}</H3> : null}
      {[...m.asked].reverse().slice(0, 20).map((x) => (
        <View key={x.ts} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.line }}>
          <Row style={{ justifyContent: "space-between" }}>
            <T style={{ flex: 1 }}>{x.q}</T>
            <IconButton name="minus" label={`Forget: ${x.q}`} onPress={() => app.learn((y) => ({ ...y, asked: y.asked.filter((z) => z.ts !== x.ts) }))} />
          </Row>
          <Row style={{ marginTop: 6 }}>
            <TextInput accessibilityLabel={`Answer: ${x.q}`} placeholder={ms ? "Taip jawapannya" : "Type the answer"} placeholderTextColor={field.placeholderTextColor} value={draft[x.ts] ?? ""} maxLength={240} onChangeText={(t) => setDraft((d) => ({ ...d, [x.ts]: t }))} style={[field.style, { flex: 1 }]} />
            <IconButton tone="filled" name="check" label={`Save the answer: ${x.q}`} disabled={!draft[x.ts]?.trim()} onPress={() => { const no = refuseToLearn(x.q, draft[x.ts]!); if (no) return app.flash(no === "safety" ? (ms ? "Nasihat keselamatan tidak boleh diubah" : "Safety advice cannot be changed") : notKept(no, lang)); app.learn((y) => learnAnswer(y, x.q, draft[x.ts]!, Date.now())); app.flash(ms ? "Terima kasih. Sekarang saya tahu." : "Thank you. Now I know."); }} />
          </Row>
        </View>
      ))}
      {m.taught.length ? <H3>{ms ? "Anda ajar saya" : "You taught me"}</H3> : null}
      {[...m.taught].reverse().map((x) => line(`t${x.ts}`, x.a, x.q, () => app.learn((y) => ({ ...y, taught: y.taught.filter((z) => z !== x) }))))}
      {m.phrases.length ? <Small style={{ marginTop: 12 }}>{ms ? `Saya juga belajar ${m.phrases.length} cara anda bertanya.` : `I have also learned ${m.phrases.length} of your own ways of asking.`}</Small> : null}
      {words.length ? <H3>{ms ? "Perkataan anda" : "Your own words"}</H3> : null}
      {words.map(([k, w]) => line(k, `"${k}"`, w.means, () => app.learn((x) => ({ ...x, words: Object.fromEntries(Object.entries(x.words).filter(([y]) => y !== k)) }))))}
      <Button style={{ marginTop: 16 }} kind="alt" title={ms ? `Semua yang kita cakap (${m.journal.length})` : `Everything we said (${m.journal.length})`} onPress={onLog} />
      {sure ? (
        <Row style={{ marginTop: 12 }}>
          <Button flex={1} kind="alt" title={ms ? "Simpan" : "Keep"} onPress={() => setSure(false)} />
          <Button flex={1} kind="danger" title={ms ? "Lupakan semua" : "Forget everything"} onPress={() => { app.learn(() => emptyMemory()); setSure(false); }} />
        </Row>
      ) : <Button style={{ marginTop: 12 }} kind="ghost" title={ms ? "Lupakan semua" : "Forget everything"} onPress={() => setSure(true)} />}
    </Sheet>
  );
}
