// NHR - Nahid Hasan Rayan
// WakeSetup.tsx: the golfer tries the caddy's name a few times and sees what was heard; where the phone writes the name as words, its spelling is learned
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { useVoiceHub } from "../voiceHub";
import { Button, Card, H2, Row, Sheet, Small, T, useLook } from "../ui/kit";
import { Orb } from "../ui/motion";
import { radius } from "../ui/theme";
import { whyText } from "../core/listen";
import { callToLearn } from "../core/calls";
import { calledIn } from "../core/mishear";
import { lastListen, silentWhy, voiceReport } from "../core/voiceLog";
import { selfTest, type Check } from "../core/selfTest";
import { teachName, WAYS } from "../core/teachName";
import appJson from "../../app.json";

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
  const [state, setState] = useState<"idle" | "opening" | "open">("idle");
  const [level, setLevel] = useState(0);
  const gone = useRef(false);
  const [note, setNote] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const slow = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // NHR: this page needs the microphone, so the conversation rests meanwhile
  useEffect(() => {
    hub.setHold(true);
    gone.current = false;
    return () => {
      gone.current = true;
      clearTimeout(slow.current);
      stop.current?.();
      hub.setHold(false);
    };
  }, []);

  // NHR: one try: the golfer is told to speak only once the microphone is really open; the second way of listening is tried by itself
  const listen = async (long = true, again = false): Promise<void> => {
    if (!app.mic) return setNote(whyText("no_service"));
    setNote("");
    setLive("");
    setLevel(0);
    setState("opening");
    const r = await app.mic.ready(s.lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
    if (gone.current) return;
    if (!r.ok) return (setState("idle"), setNote(whyText(r.why)));
    // NHR: with the app's own ears the name is known by its sound, so there is no spelling to learn
    const bySound = !!app.mic.knowsName?.();
    let known = false;
    let text = "";
    let done = false;
    const end = () => {
      if (done || gone.current) return;
      done = true;
      clearTimeout(slow.current);
      stop.current?.();
      stop.current = null;
      setState("idle");
      setLive("");
      if (bySound && (known || text.trim())) return setTries((l) => [...l, { heard: [...(known ? [`Hey ${name}`] : []), ...(text.trim() ? [text.trim()] : [])].join(", "), ok: known, note: known ? "I heard you call me." : `I heard words, but not my name. Start with "Hey ${name}", a little louder.` }]);
      if (!text.trim()) {
        if (!again) return void setTimeout(() => !gone.current && void listen(!long, true), 500);
        return setNote(silentWhy(lastListen(), name));
      }
      const c = callToLearn(text, name);
      setTries((l) => [...l, { heard: text.trim(), ok: c.ok, note: c.why }]);
      if (c.learn) void app.update((x) => ({ voice: { ...x.voice, heardAs: [...new Set([...x.voice.heardAs, c.learn!])].slice(-8) } }));
    };
    const wait = (ms: number) => {
      clearTimeout(slow.current);
      slow.current = setTimeout(end, ms);
    };
    const open = () => {
      if (done) return;
      setState("open");
      app.haptic();
      wait(8000);
    };
    // NHR: a phone that never says its microphone is open is taken to be open after a moment
    wait(9000);
    const late = setTimeout(open, 2500);
    stop.current = app.mic.listen(s.lang, [`Hey ${name}`, name, `${name} how far`, "how far"], {
      open: () => (clearTimeout(late), open()),
      level: setLevel,
      name: () => {
        clearTimeout(late);
        known = true;
        text = "";
        app.haptic();
        setLive(`Hey ${name}`);
        wait(4500);
      },
      alone: (ways) => (clearTimeout(late), (text = ways?.[0] ?? text), end()),
      // NHR: the name read from the written words counts just as much
      aside: (h) => {
        const hit = calledIn(h.alternatives[0] ?? "", name);
        if (hit) known = true;
        else if (!known) return;
        text = hit ? hit.slice(name.length).replace(/^[^\p{L}\p{N}]+/u, "") : h.alternatives[0] ?? text;
        setLive([`Hey ${name}`, text].filter(Boolean).join(", "));
        if (h.final && text) end();
        else wait(h.final ? 2200 : 4500);
      },
      heard: (h) => {
        clearTimeout(late);
        text = h.alternatives[0] || text;
        setLive(known ? `Hey ${name}, ${text}` : text);
        if (h.final) end();
        else wait(bySound ? 4500 : 1800);
      },
      ended: () => (clearTimeout(late), end()),
      failed: () => (clearTimeout(late), end()),
    }, { continuous: long, sure: true, ...(bySound ? { how: "wait" as const } : {}) });
  };

  const [checks, setChecks] = useState<Check[] | null>(null);
  const [testing, setTesting] = useState(false);
  // NHR: the caddy tests itself: microphone, hearing, and going quiet when told
  const test = async () => {
    if (!app.mic) return setNote(whyText("no_service"));
    setNote("");
    setChecks(null);
    setTesting(true);
    const r = await app.mic.ready("en").catch(() => ({ ok: false as const, why: "no_service" as const }));
    const l = r.ok ? await selfTest({ mic: app.mic, speak: app.speak, stop: app.stopSpeaking, wait: (ms) => new Promise((f) => setTimeout(f, ms)) }).catch(() => null) : null;
    if (gone.current) return;
    setTesting(false);
    if (l) setChecks(l);
    else setNote(r.ok ? "The check could not finish. Try again." : whyText(r.why));
  };

  // NHR: the caddy learns how this golfer says its name
  const [taught, setTaught] = useState(!!app.mic?.taught?.());
  const [lesson, setLesson] = useState<{ n: number; open: boolean } | "learning" | null>(null);
  const learn = async () => {
    if (!app.mic?.teach) return;
    setNote("");
    setChecks(null);
    const r = await app.mic.ready("en").catch(() => ({ ok: false as const, why: "no_service" as const }));
    if (gone.current) return;
    if (!r.ok) return setNote(whyText(r.why));
    const t = await teachName({
      mic: { listen: (...a) => (stop.current = app.mic!.listen(...a)), teach: app.mic.teach },
      ask: (n, open) => {
        if (gone.current) return;
        if (open) app.haptic();
        setLesson({ n, open });
      },
      level: (x) => !gone.current && setLevel(x),
      learning: () => !gone.current && setLesson("learning"),
      remove: app.dropSound,
      wait: (ms) => new Promise((f) => setTimeout(f, ms)),
      gone: () => gone.current,
    });
    if (gone.current) return;
    setLesson(null);
    setTaught(!!app.mic.taught?.());
    if (t.ok) void app.update((x) => ({ voice: { ...x.voice, handsFree: true, wakeAsked: true } }));
    setNote(t.ok ? `Learned. ${t.fits} of ${WAYS.length} sounded alike, and the recordings are deleted. Now tap Listen and try it.` : t.why === "silent" ? "I could not hear you. Hold the phone closer, or check Mic access in the phone's quick settings." : `Those did not sound alike enough, so nothing was changed. Find a quieter place and say only "Hey ${name}" each time.`);
  };

  const share = async () => {
    const about = await app.mic?.about?.().catch(() => []) ?? [];
    void app.shareText(voiceReport([`MyCaddy ${appJson.expo.version} voice check`, ...(checks ?? []).map((c) => `${c.name}: ${c.ok ? "ok" : "PROBLEM"}. ${c.say}`), ...about, `Spellings heard: ${tries.map((t) => `"${t.heard}"`).join(", ") || "none"}`]));
  };

  const busy = state !== "idle" || testing || lesson !== null;
  const good = tries.filter((t) => t.ok).length;
  return (
    <Sheet page open={open} onClose={onClose}>
      <H2>{`Try saying "Hey ${name}"`}</H2>
      <T muted>{`Tap Listen, wait for the buzz, then say "Hey ${name}, how far?". You see what I heard each time. No sound is kept.`}</T>
      <View style={{ alignItems: "center", marginTop: 26, marginBottom: 18 }}><Orb phase={state === "open" || (lesson && lesson !== "learning" && lesson.open) ? "listening" : state === "opening" || lesson ? "thinking" : "idle"} size={84} /></View>
      <View accessible accessibilityLabel="Sound level" style={{ height: 8, borderRadius: 4, marginBottom: 14, backgroundColor: p.surface2 }}><View style={{ height: 8, borderRadius: 4, backgroundColor: p.accent, width: `${state === "open" || lesson ? Math.max(0, Math.min(100, (level + 2) * 9)) : 0}%` }} /></View>
      <T center weight="700" size={20}>{lesson === "learning" ? "Learning. A few seconds." : lesson ? (lesson.open ? `Say "Hey ${name}", ${WAYS[lesson.n]}` : `${lesson.n + 1} of ${WAYS.length}. Wait for the buzz`) : testing ? "Testing. Please stay quiet." : state === "opening" ? "Wait..." : busy ? live || `Now say "Hey ${name}, how far?"` : good >= TRIES ? "Ready" : `${good} of ${TRIES}`}</T>
      {tries.slice(-4).map((t, i) => (
        <View key={i} style={{ marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: p.surface }}>
          <T weight="600">{`Heard "${t.heard}"`}</T>
          <Small color={t.ok ? undefined : p.danger}>{t.note}</Small>
        </View>
      ))}
      {checks?.map((c) => <View key={c.name} style={{ marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: p.surface }}><T weight="700" color={c.ok ? undefined : p.danger}>{`${c.name}: ${c.ok ? "good" : "problem"}`}</T><Small>{c.say}</Small></View>)}
      {note ? <Card tone={note.startsWith("Learned") ? undefined : "warn"}><T>{note}</T></Card> : null}
      <Row style={{ marginTop: 18 }}>
        <Button flex={1} icon="mic" busy={busy} title={good >= TRIES ? "Once more" : "Listen"} kind={good >= TRIES ? "alt" : "primary"} onPress={() => void listen()} />
        <Button flex={1} kind={good >= TRIES ? "primary" : "alt"} title={good ? "Done" : "Close"} onPress={() => { if (good) void app.update((x) => ({ voice: { ...x.voice, handsFree: true, wakeAsked: true } })); onClose(); }} />
      </Row>
      {app.mic?.teach ? (
        <Card>
          <T weight="700">{taught ? `${name} knows your voice` : `Teach ${name} your voice`}</T>
          <Small>{`Say "Hey ${name}" six times. The phone learns how you say it, keeps only numbers, and deletes the sound. Do it once where it is quiet. By starting you agree to this use of your own voice.`}</Small>
          <Button style={{ marginTop: 12 }} icon="mic" kind={taught ? "alt" : "primary"} disabled={busy} title={taught ? "Teach it again" : "Start, about 30 seconds"} onPress={() => void learn()} />
        </Card>
      ) : null}
      {s.lang === "en" ? <Button style={{ marginTop: 10 }} kind="alt" disabled={busy} title="Test everything (10 seconds)" onPress={() => void test()} /> : null}
      <Button style={{ marginTop: 10 }} kind="ghost" title="Share the voice check" onPress={() => void share()} />
      {s.voice.heardAs.length || taught ? <Button style={{ marginTop: 10 }} kind="ghost" title="Forget what you learned" onPress={() => { setTries([]); app.mic?.unteach?.(); setTaught(false); void app.update((x) => ({ voice: { ...x.voice, heardAs: [] } })); }} /> : null}
    </Sheet>
  );
}
