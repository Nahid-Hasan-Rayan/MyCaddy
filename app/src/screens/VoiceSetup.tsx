// NHR - Nahid Hasan Rayan
// VoiceSetup.tsx: voice ID: explicit consent, five short readings, a check, and delete at any time
import React, { useEffect, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { useVoiceHub } from "../voiceHub";
import { Button, Card, H2, H3, Row, Sheet, Small, T, Toggle, useField, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { whyText } from "../core/listen";
import { tidy } from "../core/assistant";
import { shownName } from "../core/settings";
import { ENROL_TAKES, features, identify, type Match, type Sound } from "../core/voiceprint";
import { MAX_VOICES } from "../voiceId";

type Step = "list" | "consent" | "takes" | "saving" | "test";

// NHR: share of the prompt's words the recogniser must hear, so each take is the sentence read live
const READ_CHECK = 0.3;

// NHR: voice setup sheet
export function VoiceSetup(props: { open: boolean; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <VoiceSetupBody {...props} /> : null;
}

function VoiceSetupBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { p } = useLook();
  const field = useField();
  const s = app.settings;
  const [step, setStep] = useState<Step>("list");
  const [name, setName] = useState(shownName(s) === "You" ? "" : shownName(s));
  const [agree, setAgree] = useState(false);
  const [k, setK] = useState(0);
  const [takes, setTakes] = useState<Sound[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [heard, setHeard] = useState("");
  const [test, setTest] = useState<Match | null>(null);
  const [, setTick] = useState(0);
  const stop = useRef<(() => void) | null>(null);
  const canRecord = !!app.mic?.canRecord?.() && app.voiceId.available;
  const names = app.round && !app.round.ended ? app.round.players.map((x) => (x.me ? shownName(s) : x.name)).filter((x) => x !== "You") : [];

  // NHR: enrolment needs the microphone, so the conversation rests while this screen is open
  useEffect(() => {
    hub.setHold(open);
    return () => hub.setHold(false);
  }, [open]);

  useEffect(() => {
    void app.voiceId.load().then(() => setTick((x) => x + 1));
    setStep("list");
    setNote("");
    setTest(null);
    return () => {
      stop.current?.();
      stop.current = null;
    };
  }, []);

  // NHR: record one take: the recogniser keeps a short file, which is read into memory and deleted straight away
  const record = async (onSound: (snd: Sound, said: string) => void) => {
    if (!app.mic) return setNote(whyText("no_service"));
    const r = await app.mic.ready(s.lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
    if (!r.ok) return setNote(whyText(r.why));
    setBusy(true);
    setNote("");
    setHeard("");
    let said = "";
    let uri: string | null = null;
    stop.current = app.mic.listen(s.lang, ENROL_TAKES[k]!.text.split(" ").slice(0, 20), {
      heard: (h) => {
        setHeard(h.alternatives[0] ?? "");
        if (h.final) said = h.alternatives[0] ?? "";
      },
      audio: (u) => {
        uri = u;
      },
      ended: async () => {
        stop.current = null;
        setBusy(false);
        if (!uri) return setNote(s.lang === "ms" ? "Tiada rakaman. Cuba lagi." : "Nothing was recorded. Try again.");
        try {
          onSound(await app.voiceId.take(uri), said);
        } catch (e) {
          setNote(String(e));
        }
      },
      failed: (w) => {
        setBusy(false);
        setNote(whyText(w));
      },
    }, { record: true });
  };

  const takeOne = () => void record((snd, said) => {
    const t = ENROL_TAKES[k]!;
    const c = app.voiceId.check(snd, t.style);
    if (!c.ok) return setNote(c.why);
    if (t.style !== "free") {
      const want = new Set(tidy(t.text).split(" "));
      const got = tidy(said).split(" ").filter((w) => want.has(w)).length;
      if (got / want.size < READ_CHECK) return setNote(s.lang === "ms" ? "Saya tidak dengar ayat itu. Baca ayat penuh di skrin." : "I did not hear that sentence. Read the whole sentence on the screen.");
    }
    const next = [...takes, snd];
    setTakes(next);
    if (k + 1 < ENROL_TAKES.length) {
      setK(k + 1);
      setNote(s.lang === "ms" ? "Bagus." : "Good.");
    } else void save(next);
  });

  const save = async (all: Sound[]) => {
    setStep("saving");
    try {
      await app.voiceId.enrol(name.trim(), all, Date.now());
      await app.update({ voice: { ...s.voice, voiceId: true } });
      setTakes([]);
      setStep("list");
      setNote(s.lang === "ms" ? `Suara ${name.trim()} disimpan. Kata "siapa saya" untuk menguji.` : `Voice learnt for ${name.trim()}. Say "who am I?" to the caddy to test it.`);
    } catch (e) {
      setStep("list");
      setNote(String((e as Error).message ?? e));
    }
  };

  const runTest = () => void record((snd) => {
    setTest(identify(app.voiceId.profiles, features(snd)));
  });

  const profiles = app.voiceId.profiles;
  return (
    <Sheet page open={open} onClose={onClose}>
      <H2>Voice ID</H2>
      {step === "list" ? (
        <>
          <T muted>The caddy can tell up to {MAX_VOICES} golfers apart by voice, so "I got a four" goes to whoever said it. A score for anyone but you is still read back before it is saved.</T>
          {!canRecord ? <Card tone="warn"><T>This phone cannot keep the short recording voice ID needs. It needs Android 13 or later with offline speech installed. Everything else works without it.</T></Card> : null}
          <Toggle label="Use voice ID" hint={profiles.length ? "Matches each spoken request to an enrolled golfer" : "Add a voice first"} value={s.voice.voiceId && profiles.length > 0} disabled={!profiles.length} onChange={(v) => void app.update({ voice: { ...s.voice, voiceId: v } })} />
          <H3>Enrolled voices</H3>
          {profiles.length ? profiles.map((x) => (
            <Row key={x.playerName} style={{ justifyContent: "space-between", minHeight: 52, borderBottomWidth: 1, borderBottomColor: p.line }}>
              <View><T weight="600">{x.playerName}</T><Small>{`${x.takes} readings, agreed ${new Date(x.createdAt).toLocaleDateString()}`}</Small></View>
              <Button kind="alt" title="Delete" label={`Delete ${x.playerName}'s voice`} onPress={() => void app.voiceId.remove(x.playerName).then(() => setTick((t) => t + 1))} />
            </Row>
          )) : <T muted>None yet.</T>}
          {note ? <T style={{ marginTop: 12 }}>{note}</T> : null}
          <Row style={{ marginTop: 16 }}>
            <Button flex={1} title="Add a voice" disabled={!canRecord || profiles.length >= MAX_VOICES} onPress={() => { setAgree(false); setK(0); setTakes([]); setNote(""); setStep("consent"); }} />
            <Button flex={1} kind="alt" title="Test it" disabled={!canRecord || !profiles.length} onPress={() => { setTest(null); setNote(""); setStep("test"); }} />
          </Row>
          <Small style={{ marginTop: 12 }}>What is kept: a small set of numbers describing each voice, in this phone's encrypted store. Recordings are deleted as soon as they are measured. Nothing is sent anywhere. Voice ID never changes advice and is never used to judge mood or health.</Small>
          <Button style={{ marginTop: 12 }} kind="alt" title="Close" onPress={onClose} />
        </>
      ) : step === "consent" ? (
        <>
          <T muted>Your voice is biometric data. Malaysian law treats it as sensitive personal data, so it is only learnt with your own clear agreement. Each golfer agrees for their own voice.</T>
          <H3>Whose voice is this?</H3>
          {names.length ? <Row style={{ flexWrap: "wrap", marginBottom: 8 }}>{names.map((n) => <Button key={n} kind={n === name ? "primary" : "alt"} title={n} onPress={() => setName(n)} />)}</Row> : null}
          <TextInput accessibilityLabel="Name for this voice" placeholder="Name, as on the scorecard" placeholderTextColor={field.placeholderTextColor} value={name} onChangeText={setName} style={field.style} maxLength={24} />
          <Toggle last label="I agree, for my own voice" hint="I can delete it here at any time, and Delete everything removes it too" value={agree} onChange={setAgree} />
          <Row style={{ marginTop: 14 }}>
            <Button flex={1} title="Start, 5 short readings" disabled={!agree || !name.trim()} onPress={() => setStep("takes")} />
            <Button flex={1} kind="alt" title="Back" onPress={() => setStep("list")} />
          </Row>
        </>
      ) : step === "takes" ? (
        <>
          <Row gap={6} style={{ marginTop: 6 }}>{ENROL_TAKES.map((_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < k ? p.accent : i === k ? p.pin : p.line }} />)}</Row>
          <T weight="700" style={{ marginTop: 14 }}>{`${k + 1} of ${ENROL_TAKES.length}: ${ENROL_TAKES[k]!.how}`}</T>
          <View style={{ marginTop: 10, padding: 16, borderRadius: radius.md, backgroundColor: p.surface }}>
            <T size={22} weight="600">{ENROL_TAKES[k]!.text}</T>
          </View>
          {heard ? <Small style={{ marginTop: 8 }}>{`Heard: "${heard}"`}</Small> : null}
          {note ? <T style={{ marginTop: 10 }}>{note}</T> : null}
          <Row style={{ marginTop: 14 }}>
            <Button flex={1} icon="mic" busy={busy} title={busy ? "Listening" : "Record"} onPress={takeOne} />
            <Button flex={1} kind="alt" title="Cancel" onPress={() => { stop.current?.(); setTakes([]); setStep("list"); }} />
          </Row>
          <Small style={{ marginTop: 10 }}>Hold the phone a hand's width away. Each reading takes about 4 seconds.</Small>
        </>
      ) : step === "saving" ? (
        <T style={{ marginTop: 14 }}>Learning the voice on this phone...</T>
      ) : (
        <>
          <T muted>Say anything for a few seconds. The caddy shows how sure it is for each enrolled voice.</T>
          <Button style={{ marginTop: 14 }} icon="mic" busy={busy} title={busy ? "Listening" : "Record a test"} onPress={runTest} />
          {test ? (
            <View style={{ marginTop: 14, gap: 8 }}>
              <T weight="700">{test.name ? `Best match: ${test.name}, ${Math.round(test.confidence * 100)}%` : "Not sure who that was"}</T>
              {test.shares.map((x) => (
                <View key={x.name}>
                  <Row style={{ justifyContent: "space-between" }}><T>{x.name}</T><T>{`${Math.round(x.share * 100)}%`}</T></Row>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: p.line }}><View style={{ width: `${Math.round(x.share * 100)}%`, height: 8, borderRadius: 4, backgroundColor: p.accent }} /></View>
                </View>
              ))}
              <Small>{`Someone else: ${Math.round(test.unknown * 100)}%. Based on ${(test.frames / 100).toFixed(1)} seconds of speech.`}</Small>
            </View>
          ) : null}
          {note ? <T style={{ marginTop: 10 }}>{note}</T> : null}
          <Button style={{ marginTop: 14 }} kind="alt" title="Back" onPress={() => setStep("list")} />
        </>
      )}
    </Sheet>
  );
}
