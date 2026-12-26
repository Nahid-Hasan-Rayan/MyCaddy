// NHR - Nahid Hasan Rayan
// LogView.tsx: the written log: everything said to the caddy and every answer, by day, searchable, each line deletable
import React, { useDeferredValue, useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, H2, H3, IconButton, Row, Seg, Sheet, Small, T, useField, useLook } from "../ui/kit";
import { clock, longDay } from "../core/dates";
import { useSignal } from "../live";
import { LEFT_OUT, searchLog } from "../core/memory";

const PAGE = 40;

// NHR: log sheet
export function LogView(props: { open: boolean; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <LogViewBody {...props} /> : null;
}

function LogViewBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const ms = app.settings.lang === "ms";
  const name = app.settings.caddyName;
  const memory = useSignal(app.learned);
  const [words, setWords] = useState("");
  const [only, setOnly] = useState<"all" | "called">("all");
  const [count, setCount] = useState(PAGE);
  // NHR: typing stays quick: the list follows a moment later
  const wanted = useDeferredValue(words);
  const found = useMemo(() => searchLog(memory, { words: wanted, called: only === "called" }), [memory, wanted, only]);
  const shown = found.slice(0, count);
  const day = (ts: number) => longDay(ts, ms);
  return (
    <Sheet page open={open} onClose={onClose}>
      <H2>{ms ? "Semua yang kita cakap" : "Everything we said"}</H2>
      <Small>{ms ? "Ditulis di telefon ini sahaja, tersulit. Tiada bunyi dirakam. Kata laluan dan butiran kesihatan tidak ditulis." : "Written on this phone only, encrypted. No sound is recorded. Passwords and health details are not written down."}</Small>
      {!app.settings.memory ? <T style={{ marginTop: 12 }} weight="600">{ms ? "Ingatan dimatikan, jadi tiada yang ditulis sekarang." : "Memory is off, so nothing is being written down now."}</T> : null}
      <TextInput accessibilityLabel={ms ? "Cari dalam log" : "Search the log"} placeholder={ms ? "Cari" : "Search"} placeholderTextColor={field.placeholderTextColor} value={words} onChangeText={(t) => { setWords(t); setCount(PAGE); }} style={[field.style, { marginTop: 12 }]} />
      <View style={{ marginTop: 10 }}><Seg label="Log filter" options={[["all", ms ? "Semua" : "Everything"], ["called", ms ? `Bermula dengan "${name}"` : `Starting with "${name}"`]]} value={only} onChange={setOnly} /></View>
      {!shown.length ? <T muted style={{ marginTop: 16 }}>{words ? (ms ? "Tiada yang sepadan." : "Nothing matches.") : ms ? `Kata "${name}, berapa jauh?" dan ia ditulis di sini.` : `Say "${name}, how far?" and it is written down here.`}</T> : null}
      {shown.map((j, i) => (
        <View key={`${j.ts}-${i}`}>
          {i === 0 || day(shown[i - 1]!.ts) !== day(j.ts) ? <H3>{day(j.ts)}</H3> : null}
          <Row style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.line, alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>
              <Small>{clock(j.ts)}</Small>
              <T weight="600" muted={j.me === LEFT_OUT}>{j.me === LEFT_OUT && ms ? "Kata-kata peribadi, tidak ditulis" : j.me}</T>
              {j.caddy ? <T muted>{j.caddy}</T> : null}
            </View>
            <IconButton name="minus" label={`Delete: ${j.me}`} onPress={() => app.learn((m) => ({ ...m, journal: m.journal.filter((x) => x !== j) }))} />
          </Row>
        </View>
      ))}
      {found.length > count ? <Button style={{ marginTop: 12 }} kind="alt" title={ms ? "Tunjuk lagi" : "Show more"} onPress={() => setCount(count + PAGE)} /> : null}
      {found.length ? <Button style={{ marginTop: 12 }} kind="ghost" title={ms ? "Kongsi senarai ini" : "Share this list"} onPress={() => void app.shareText(found.slice(0, 200).reverse().map((j) => `${longDay(j.ts, false)}, ${clock(j.ts)}\nMe: ${j.me}\n${name}: ${j.caddy}`).join("\n\n"))} /> : null}
    </Sheet>
  );
}
