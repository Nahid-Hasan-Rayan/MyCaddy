// NHR - Nahid Hasan Rayan
// WakeSetup.tsx: the golfer says the caddy's name a few times, sees what the phone heard, and the phone's spelling is learned
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { useVoiceHub } from "../voiceHub";
import { Button, Card, H2, Row, Sheet, Small, T, useLook } from "../ui/kit";
import { Orb } from "../ui/motion";
import { radius } from "../ui/theme";
import { whyText } from "../core/listen";
import { callToLearn } from "../core/calls";

const TRIES = 3;

// NHR: name setup sheet
export function WakeSetup(props: { open: boolean; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <WakeSetupBody {...props} /> : null;
}

function WakeSetupBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { p } = useLook();
  const s = app.settings;
  const name = s.caddyName;
  const [tries, setTries] = useState<{ heard: string; ok: boolean; note: string }[]>([]);
  const [live, setLive] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const slow = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // NHR: this page needs the microphone, so the conversation rests meanwhile
  useEffect(() => {
    hub.setHold(true);
    return () => {
      clearTimeout(slow.current);
      stop.current?.();
      hub.setHold(false);
    };
  }, []);

  const listen = async () => {
    if (!app.mic) return setNote(whyText("no_service"));
    setNote("");
    setLive("");
    setBusy(true);
    const r = await app.mic.ready(s.lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
    if (!r.ok) return (setBusy(false), setNote(whyText(r.why)));
    let text = "";
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      clearTimeout(slow.current);
      stop.current?.();
      stop.current = null;
      setBusy(false);
      setLive("");
      if (!text.trim()) return setNote("I heard nothing. Hold the phone a hand's width away and try again.");
      const c = callToLearn(text, name);
      setTries((l) => [...l, { heard: text.trim(), ok: c.ok, note: c.why }]);
      if (c.learn) void app.update((x) => ({ voice: { ...x.voice, calls: [...new Set([...x.voice.calls, c.learn!])].slice(-8) } }));
    };
    stop.current = app.mic.listen(s.lang, [name, "N H R"], {
      heard: (h) => {
        text = h.alternatives[0] ?? text;
        setLive(text);
        if (h.final) end();
      },
      ended: end,
      failed: end,
    });
    slow.current = setTimeout(end, 7000);
  };

  const good = tries.filter((t) => t.ok).length;
  return (
    <Sheet open={open} onClose={onClose}>
      <H2>{`Teach me how you say ${name}`}</H2>
      <T muted>{`Tap Listen and say "${name}" the way you will on the course. Phones spell three letters in odd ways, so I learn the way yours writes it. Only the spelling is kept, on this phone, never the sound.`}</T>
      <View style={{ alignItems: "center", marginTop: 26, marginBottom: 18 }}><Orb phase={busy ? "listening" : "idle"} size={84} /></View>
      <T center weight="700" size={20}>{busy ? live || `Say "${name}"` : good >= TRIES ? "Ready" : `${good} of ${TRIES}`}</T>
      {tries.slice(-4).map((t, i) => (
        <View key={i} style={{ marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: p.surface }}>
          <T weight="600">{`Heard "${t.heard}"`}</T>
          <Small color={t.ok ? undefined : p.danger}>{t.note}</Small>
        </View>
      ))}
      {note ? <Card tone="warn"><T>{note}</T></Card> : null}
      <Row style={{ marginTop: 18 }}>
        <Button flex={1} icon="mic" busy={busy} title={good >= TRIES ? "Once more" : "Listen"} kind={good >= TRIES ? "alt" : "primary"} onPress={() => void listen()} />
        <Button flex={1} kind={good >= TRIES ? "primary" : "alt"} title={good ? "Done" : "Close"} onPress={() => { if (good) void app.update((x) => ({ voice: { ...x.voice, handsFree: true, wakeAsked: true } })); onClose(); }} />
      </Row>
      {s.voice.calls.length ? <Button style={{ marginTop: 10 }} kind="ghost" title="Forget what you learned" onPress={() => { setTries([]); void app.update((x) => ({ voice: { ...x.voice, calls: [] } })); }} /> : null}
    </Sheet>
  );
}
