// NHR - Nahid Hasan Rayan
// Conversation.tsx: talk with the caddy from any screen; it listens, answers out loud, and keeps listening until thanked
import React, { useEffect, useRef, useState } from "react";
import { AppState, Pressable, TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, H2, IconButton, Row, Sheet, Small, T, Toggle, useField, useLook } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { whyText } from "../core/listen";
import { fresh, turn, voiceHelp, type DialogContext, type SpeakerGuess } from "../core/dialog";
import { shownName } from "../core/settings";
import { RETRY, useVoiceHandlers, useVoiceHub } from "../voiceHub";

type Phase = "idle" | "listening" | "thinking" | "speaking" | "unavailable";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
// NHR: the caddy stops listening on its own after two silent turns in a row
const MAX_MISSES = 2;

// NHR: conversation sheet, plus hands-free listening for the caddy's name while the sheet is closed
export function Conversation() {
  const app = useApp();
  const hub = useVoiceHub();
  const { p } = useLook();
  const field = useField();
  const s = app.settings;
  const lang = s.lang;
  const ms = lang === "ms";
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState("");
  const [why, setWhy] = useState("");
  const [typed, setTyped] = useState("");
  const [speaker, setSpeaker] = useState<SpeakerGuess | null>(null);
  const [help, setHelp] = useState(false);
  const dialog = useRef(fresh());
  const stopMic = useRef<(() => void) | null>(null);
  const live = useRef(false);
  const misses = useRef(0);
  const lastSpeaker = useRef<SpeakerGuess | null>(null);
  const speaking = useRef(false);
  const readyAt = useRef(0);
  const usedSeed = useRef(0);

  const players = app.round && !app.round.ended ? app.round.players : [{ id: "p1", name: shownName(s), me: true }];
  const holeNo = app.round && !app.round.ended ? app.round.current : 1;
  const ctx = (): DialogContext => ({
    players,
    clubs: app.models.map((m) => m.club),
    par: app.course.cards.find((c) => c.hole === holeNo)?.par ?? 4,
    hole: holeNo,
    lang,
    caddyName: s.caddyName,
    inRound: !!app.round && !app.round.ended,
    speaker: lastSpeaker.current,
  });

  // NHR: words that help the recogniser: the caddy's name, players, clubs, numbers and the common requests
  const hints = () => [s.caddyName, ...players.map((x) => x.name), "how far", "what club", "hazards", "why", "lay up", "next hole", "scorecard", "par", "birdie", "bogey", "four", "five", "six", "three", "yes", "no", "thanks", "thunder", "flash", ...app.models.map((m) => m.club)];

  // NHR: of the recogniser's guesses, the first that means something to the caddy
  const pick = (alts: string[]) => alts.find((a) => {
    const t = turn(dialog.current, a, ctx());
    return !!t.command || !!t.state.pending || !!t.end;
  }) ?? alts[0] ?? "";

  // NHR: map a voice match to a player in this round; outside a round only the name is used
  const toGuess = (name: string | null, confidence: number): SpeakerGuess | null => {
    if (!name) return null;
    const pl = players.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return { playerId: pl?.id ?? "", name, confidence };
  };

  const stopListening = () => {
    stopMic.current?.();
    stopMic.current = null;
  };

  // NHR: one turn: the words go through the dialog, a command goes to whichever screen owns it, and the reply is spoken
  const respond = async (text: string) => {
    setPhase("thinking");
    setHeard("");
    app.outbox.say("me", text, "request");
    const t = turn(dialog.current, text, ctx());
    dialog.current = t.state;
    let reply = t.say ?? "";
    let recorded = false;
    if (t.command) {
      const before = app.outbox.transcript.length;
      app.outbox.mute = true;
      try {
        let r = await hub.run(t.command);
        if (r.text === RETRY) {
          await wait(500);
          r = await hub.run(t.command);
          if (r.text === RETRY) r = { text: ms ? "Buka skrin lubang dan tanya semula." : "Open the hole screen and ask again.", handled: true };
        }
        reply = r.handled ? r.text ?? "" : ms ? "Saya belum boleh buat itu di sini." : "I can't do that from here yet.";
      } finally {
        app.outbox.mute = false;
      }
      const last = app.outbox.transcript[app.outbox.transcript.length - 1];
      recorded = app.outbox.transcript.length > before && last?.text === reply;
      dialog.current = { ...dialog.current, lastSaid: reply || dialog.current.lastSaid };
    }
    if (reply && !recorded) app.outbox.say("caddy", reply, "scoring");
    if (t.end) live.current = false;
    const keep = s.voice.conversation && !t.end && live.current;
    setPhase(reply ? "speaking" : "idle");
    speaking.current = true;
    app.speak(reply, () => {
      speaking.current = false;
      if (keep && live.current) setTimeout(() => void listen(), 300);
      else setPhase("idle");
      if (t.end) setTimeout(() => hub.setOpen(false), 900);
    });
  };

  // NHR: listen once; with voice ID on, the recording is matched to a golfer and then deleted
  const listen = async () => {
    if (!live.current) return;
    stopListening();
    setWhy("");
    if (!app.mic) return (setWhy(whyText("no_service")), setPhase("unavailable"));
    if (Date.now() - readyAt.current > 60_000) {
      const r = await app.mic.ready(lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
      if (!r.ok) return (setWhy(whyText(r.why)), setPhase("unavailable"));
      readyAt.current = Date.now();
    }
    await app.voiceId.load();
    const record = s.voice.voiceId && app.voiceId.profiles.length > 0 && !!app.mic.canRecord?.();
    setPhase("listening");
    setHeard("");
    let finalText: string | null = null;
    let uri: string | null = null;
    let done = false;
    const finish = async () => {
      if (done) return;
      done = true;
      stopMic.current = null;
      if (!live.current) {
        if (uri) app.voiceId.whoSaid(uri).catch(() => {});
        return;
      }
      if (!finalText?.trim()) {
        misses.current++;
        if (misses.current >= MAX_MISSES) {
          live.current = false;
          setPhase("idle");
          setWhy(ms ? "Saya berhenti mendengar. Ketik mikrofon untuk bercakap lagi." : "I stopped listening. Tap the microphone to talk again.");
          return;
        }
        setTimeout(() => void listen(), 250);
        return;
      }
      misses.current = 0;
      if (record && uri) {
        const m = await app.voiceId.whoSaid(uri).catch(() => null);
        const g = m ? toGuess(m.name, m.confidence) : null;
        lastSpeaker.current = g;
        setSpeaker(g);
      }
      await respond(finalText);
    };
    stopMic.current = app.mic.listen(lang, hints(), {
      heard: (h) => {
        setHeard(h.alternatives[0] ?? "");
        if (h.final) finalText = pick(h.alternatives);
      },
      audio: (u) => {
        uri = u;
      },
      ended: () => void finish(),
      failed: (w) => {
        if (w !== "no-speech" && w !== "speech-timeout") setWhy(whyText(w));
        void finish();
      },
    }, { record });
  };

  // NHR: opening the sheet starts a conversation; closing it stops the microphone and the voice
  useEffect(() => {
    if (!hub.open) {
      live.current = false;
      stopListening();
      app.stopSpeaking();
      dialog.current = fresh();
      setPhase("idle");
      return;
    }
    live.current = true;
    misses.current = 0;
    const sd = hub.seed;
    if (sd && sd.n !== usedSeed.current) {
      usedSeed.current = sd.n;
      void respond(sd.text);
    } else void listen();
  }, [hub.open, hub.seed?.n]);

  // NHR: commands only the conversation can answer
  useVoiceHandlers({
    whoami: () => {
      if (!s.voice.voiceId || !app.voiceId.profiles.length) return ms ? 'ID suara dimatikan. Kata "belajar suara saya" untuk menyediakannya.' : 'Voice ID is off. Say "learn my voice" to set it up.';
      const g = lastSpeaker.current;
      if (!g) return ms ? "Saya tidak pasti suara siapa itu." : "I could not tell whose voice that was.";
      return ms ? `Saya rasa anda ${g.name}, ${Math.round(g.confidence * 100)} peratus pasti.` : `I think you are ${g.name}, ${Math.round(g.confidence * 100)} percent sure.`;
    },
    help: () => {
      setHelp(true);
      const list = voiceHelp(lang, s.caddyName);
      return `${ms ? "Anda boleh kata" : "You can say"} ${list.slice(0, 4).join(", ")}. ${ms ? "Senarai penuh ada di skrin." : "The full list is on the screen."}`;
    },
  }, 2);

  // NHR: hands-free: listen for the caddy's name while the sheet is closed and the app is on screen
  useEffect(() => {
    if (hub.open || !s.voice.handsFree || !app.mic || !s.onboarded) return;
    let on = true;
    let stop: (() => void) | null = null;
    let active = AppState.currentState === "active";
    const wake = [s.caddyName.toLowerCase(), "caddy", "kedi"];
    const loop = async () => {
      if (!on) return;
      if (!active || speaking.current) return void setTimeout(loop, 1500);
      const r = await app.mic!.ready(lang).catch(() => ({ ok: false as const }));
      if (!r.ok || !on) return;
      let text = "";
      stop = app.mic!.listen(lang, [s.caddyName, "caddy", "hey"], {
        heard: (h) => {
          if (h.final) text = h.alternatives.find((a) => wake.some((w) => a.toLowerCase().includes(w))) ?? "";
        },
        ended: () => {
          stop = null;
          if (!on) return;
          if (text) hub.openWith(text);
          else setTimeout(loop, 400);
        },
        failed: () => {
          stop = null;
          if (on) setTimeout(loop, 1500);
        },
      });
    };
    const sub = AppState.addEventListener("change", (st) => {
      active = st === "active";
      if (!active) {
        stop?.();
        stop = null;
      }
    });
    void loop();
    return () => {
      on = false;
      stop?.();
      sub.remove();
    };
  }, [hub.open, s.voice.handsFree, s.caddyName, lang, s.onboarded]);

  const send = () => {
    const t = typed.trim();
    setTyped("");
    if (!t) return;
    stopListening();
    live.current = true;
    void respond(t);
  };

  const lines = app.outbox.transcript.slice(-6);
  const title = phase === "listening" ? (ms ? "Mendengar" : "Listening") : phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : phase === "speaking" ? (ms ? "Bercakap" : "Speaking") : phase === "unavailable" ? (ms ? "Taip sahaja" : "Type instead") : s.caddyName;

  return (
    <Sheet open={hub.open} onClose={() => hub.setOpen(false)}>
      <Row gap={14}>
        <Pressable accessibilityRole="button" accessibilityLabel={phase === "listening" ? title : "Listen again"} onPress={() => { app.stopSpeaking(); live.current = true; misses.current = 0; void listen(); }} style={{ width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: phase === "listening" ? p.accent : p.surface2 }}>
          <Icon name={phase === "speaking" ? "sound" : "mic"} size={30} color={phase === "listening" ? p.onAccent : p.ink} width={2.4} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H2>{title}</H2>
          <Small>{why || (phase === "listening" ? (ms ? 'Cuba "berapa jauh" atau "saya dapat empat"' : 'Try "how far?" or "I got a four"') : ms ? "Suara diproses di telefon ini sahaja." : "Speech stays on this phone.")}</Small>
        </View>
      </Row>
      {speaker ? (
        <View accessibilityLabel={`Voice match ${speaker.name}, ${Math.round(speaker.confidence * 100)} percent`} style={{ marginTop: 10, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: p.surface }}>
          <T size={15} weight="600">{`${ms ? "Suara" : "Voice"}: ${speaker.name}, ${Math.round(speaker.confidence * 100)}%`}</T>
        </View>
      ) : null}
      <View style={{ marginTop: 12, gap: 8 }}>
        {lines.map((l, i) => {
          const me = l.who === "me";
          return (
            <View key={`${l.ts}-${i}`} style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "88%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: me ? p.accent : p.surface }}>
              <T size={17} color={me ? p.onAccent : undefined}>{l.text}</T>
            </View>
          );
        })}
        {heard ? <View style={{ alignSelf: "flex-end", maxWidth: "88%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1.5, borderColor: p.accent }}><T size={17}>{heard}</T></View> : null}
      </View>
      {help ? <View style={{ marginTop: 12 }}>{voiceHelp(lang, s.caddyName).map((h, i) => <Small key={i}>{h}</Small>)}</View> : null}
      <Row style={{ marginTop: 14 }}>
        <TextInput accessibilityLabel="Type to the caddy" placeholder={ms ? "berapa jauh, kayu apa, saya lima" : "how far, what club, I got a four"} placeholderTextColor={field.placeholderTextColor} value={typed} onChangeText={setTyped} onSubmitEditing={send} style={[field.style, { flex: 1 }]} />
        <IconButton tone="filled" name="send" label="Send" onPress={send} />
      </Row>
      <Toggle label={ms ? "Terus mendengar" : "Keep listening"} hint={ms ? 'Selepas setiap jawapan. Kata "terima kasih" untuk tamat.' : 'After each answer. Say "thanks" to finish.'} value={s.voice.conversation} onChange={(v) => void app.update({ voice: { ...s.voice, conversation: v } })} />
      <Row style={{ marginTop: 6 }}>
        <Button flex={1} kind="alt" title={ms ? "Apa boleh saya kata?" : "What can I say?"} onPress={() => setHelp((x) => !x)} />
        <Button flex={1} kind="alt" title={ms ? "Selesai" : "Done"} onPress={() => hub.setOpen(false)} />
      </Row>
    </Sheet>
  );
}
