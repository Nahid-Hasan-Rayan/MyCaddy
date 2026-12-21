// NHR - Nahid Hasan Rayan
// Listen.tsx: the caddy listens once, shows what it heard, and hands the words back; typing always works
import React, { useEffect, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, H2, IconButton, Row, Sheet, Small, T, useField, useLook } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { hints, whyText } from "../core/listen";
import { understand } from "../core/assistant";
import type { Player } from "../core/round";

type Phase = "starting" | "listening" | "unavailable" | "missed";

// NHR: listen sheet; the first guess that means something wins, otherwise the top guess is passed on
export function Listen({ open, onClose, onText, players }: { open: boolean; onClose: () => void; onText: (text: string) => void; players: Player[] }) {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const lang = app.settings.lang;
  const [phase, setPhase] = useState<Phase>("starting");
  const [heard, setHeard] = useState("");
  const [why, setWhy] = useState("");
  const [typed, setTyped] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const done = useRef(false);

  const finish = (text: string) => {
    if (done.current) return;
    done.current = true;
    stop.current?.();
    stop.current = null;
    onText(text);
    onClose();
  };

  const start = async () => {
    done.current = false;
    setHeard("");
    setPhase("starting");
    if (!app.mic) return (setWhy(whyText("no_service")), setPhase("unavailable"));
    const r = await app.mic.ready(lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
    if (!r.ok) return (setWhy(whyText(r.why)), setPhase("unavailable"));
    setPhase("listening");
    stop.current = app.mic.listen(lang, [...hints(players, lang), "how far", "what club", "why", "hazards", "lay up", "next hole"], {
      heard: (h) => {
        setHeard(h.alternatives[0] ?? "");
        if (!h.final) return;
        const pick = h.alternatives.find((a) => understand(a, players).kind !== "unknown") ?? h.alternatives[0] ?? "";
        if (pick.trim()) finish(pick);
        else setPhase("missed");
      },
      ended: () => setPhase((x) => (x === "listening" ? "missed" : x)),
      failed: (w) => (setWhy(whyText(w)), setPhase("missed")),
    });
  };

  useEffect(() => {
    if (open) void start();
    return () => {
      stop.current?.();
      stop.current = null;
    };
  }, [open]);

  const send = () => {
    if (typed.trim()) finish(typed.trim());
    setTyped("");
  };

  return (
    <Sheet open={open} onClose={() => { stop.current?.(); onClose(); }}>
      <Row gap={14}>
        <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: phase === "listening" ? p.accent : p.surface2 }}>
          <Icon name="mic" size={30} color={phase === "listening" ? p.onAccent : p.ink} width={2.4} />
        </View>
        <View style={{ flex: 1 }}>
          <H2>{phase === "listening" ? "Listening" : phase === "starting" ? "Getting ready" : phase === "missed" ? "Did not catch that" : "Type instead"}</H2>
          <Small>{phase === "listening" ? (lang === "ms" ? 'Cuba "berapa jauh" atau "saya lima"' : 'Try "how far", "what club" or "me five"') : why || "Speech stays on this phone."}</Small>
        </View>
      </Row>
      {heard ? <View style={{ marginTop: 14, padding: 14, borderRadius: radius.md, backgroundColor: p.surface }}><T size={20} weight="600">{`"${heard}"`}</T></View> : null}
      {phase === "missed" ? <Button style={{ marginTop: 14 }} title="Try again" icon="mic" onPress={() => void start()} /> : null}
      <Row style={{ marginTop: 16 }}>
        <TextInput accessibilityLabel="Type to the caddy" placeholder={lang === "ms" ? "berapa jauh, kayu apa, saya lima" : "how far, what club, me five"} placeholderTextColor={field.placeholderTextColor} value={typed} onChangeText={setTyped} onSubmitEditing={send} style={[field.style, { flex: 1 }]} />
        <IconButton tone="filled" name="send" label="Send" onPress={send} />
      </Row>
    </Sheet>
  );
}
