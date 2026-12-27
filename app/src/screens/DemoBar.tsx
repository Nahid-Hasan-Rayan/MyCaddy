// NHR - Nahid Hasan Rayan
// DemoBar.tsx: the presenter's bar: one scene after the other, each set up by itself, with the words for the room and the question for the caddy
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useApp } from "../state";
import { Button, H1, Row, Sheet, T, useLook } from "../ui/kit";
import { Icon, type IconName } from "../ui/icons";
import { spokenScroll } from "../ui/spokenScroll";
import { SCENES, stepTo, type Scene } from "../core/tour";
import { groupName } from "../core/settings";
import { signal, useSignal } from "../live";
import { RETRY, useVoiceHub } from "../voiceHub";
import type { Command, Tab } from "../core/dialog";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// NHR: whether the demo is running by itself
export const playing = signal(false);

// NHR: carries out one scene; it always starts from the same place, whatever the room has tapped since
export function useScenes(setTab: (t: Tab) => void, closeTop: () => boolean) {
  const app = useApp();
  const hub = useVoiceHub();
  const now = useRef({ app, hub });
  now.current = { app, hub };
  const turn = useRef(0);

  const ask = useCallback(async (c: Command) => {
    const { app, hub } = now.current;
    app.stopSpeaking();
    app.outbox.mute = true;
    let r: { text: string | null; handled: boolean } = { text: null, handled: false };
    try {
      r = await hub.run(c);
      for (let k = 0; r.text === RETRY && k < 4; k++) {
        await wait(350);
        r = await now.current.hub.run(c);
      }
    } finally {
      now.current.app.outbox.mute = false;
    }
    if (r.text && r.text !== RETRY) {
      now.current.app.speak(r.text);
      if (!now.current.app.settings.speak) now.current.app.flash(r.text);
    }
  }, []);

  const play = useCallback(async (s: Scene) => {
    const mine = ++turn.current, a = () => now.current.app, still = () => mine === turn.current;
    a().stopSpeaking();
    a().dismiss();
    closeTop();
    now.current.hub.setOpen(false);
    await now.current.hub.run({ do: "close" });
    a().allClear();
    now.current.hub.setStatus({ phase: now.current.hub.live ? "listening" : "idle", line: "" });
    a().setQuiet(false);
    a().demo.field.auto = false;
    await a().update({ mode: s.act === "competition" ? "competition" : "learn", distanceAllowed: true, demoGps: true });
    if (!still()) return;
    setTab(s.tab);
    if (s.view) now.current.hub.requestView(s.tab, s.view);
    const n = s.hole;
    if (n && a().round) {
      if (a().round!.current !== n) a().goHole(n);
      else if (s.act !== "none" && s.act !== "board") {
        a().demo.field.walk.restart();
        a().fixes.reset();
        a().poke();
      }
    }
    await wait(450);
    if (!still()) return;
    // NHR: a page that was scrolled in an earlier scene starts at its top again
    spokenScroll("top");
    if (s.act === "walk") {
      a().demo.field.auto = true;
      a().poke();
    } else if (s.act === "pinpoint") void a().pinpoint();
    else if (s.act === "rain" || s.act === "thunder") a().demoScene(s.act);
    else if (s.act === "listen") {
      if (a().mic) now.current.hub.setLive(true);
      else now.current.hub.setOpen(true);
    } else if (s.act === "lobby") await now.current.hub.run({ do: "group", act: "find" });
    else if (s.act === "board") {
      // NHR: the leaders are worth showing with a group; one is opened quietly if the lobby scene was left out
      const L = a().lobby;
      if (L.state.phase === "idle") void L.create(groupName(a().settings), "play", 18, a().course.pack.id, { course: a().course.pack.id, teeOff: null, size: 4, guests: 1, tag: "relaxed" });
      await wait(200);
      if (still()) await now.current.hub.run({ do: "leaders" });
    }
  }, []);

  // NHR: whoever is still waiting at the door when the lobby scene is over is let in, so the leaders have a full group
  const L = app.lobby;
  const past = app.tour !== null && SCENES[app.tour]!.act !== "lobby";
  useEffect(() => {
    if (past && L.state.phase === "in" && L.state.role === "organiser") for (const r of L.state.requests) L.approve(r.playerId, true);
  }, [past, L.state.requests, L.state.phase]);

  const go = useCallback((n: number) => {
    now.current.app.setTour(n);
    void play(SCENES[n]!);
  }, [play]);
  const heard = useRef(false);
  const start = useCallback(async () => {
    // NHR: the caddy listens from the first scene on, and afterwards the microphone is as it was before
    heard.current = now.current.hub.live;
    if (now.current.app.mic) now.current.hub.setLive(true);
    await now.current.app.startTour();
    await play(SCENES[0]!);
  }, [play]);
  const finish = useCallback(async () => {
    turn.current++;
    closeTop();
    now.current.hub.setOpen(false);
    if (!heard.current) now.current.hub.setLive(false);
    await now.current.hub.run({ do: "close" });
    await now.current.app.endTour();
    setTab("play");
    now.current.app.flash("Demo finished. Everything of yours is back.");
  }, []);
  // NHR: the demo by itself: each scene is shown, asked about, given time to be heard, and followed by the next. Anything the presenter does takes it back
  const showing = useRef(0);
  const hold = useCallback(() => { showing.current++; playing.set(false); }, []);
  const alone = useCallback(async () => {
    const mine = ++showing.current, on = () => mine === showing.current;
    const pause = async (ms: number) => { for (let t = 0; t < ms && on(); t += 200) await wait(200); };
    const quiet = async () => { for (let t = 0; t < 30_000 && on() && now.current.app.talking.get(); t += 200) await wait(200); };
    if (now.current.app.tour === null) await start();
    if (!on()) return;
    playing.set(true);
    for (;;) {
      await pause(4000);
      const at = now.current.app.tour;
      if (!on() || at === null) break;
      const s = SCENES[at]!;
      await quiet();
      if (on() && s.command) await ask(s.command);
      await pause(1500);
      await quiet();
      await pause(s.command ? 2500 : 4500);
      if (!on()) break;
      if (at === SCENES.length - 1) return playing.set(false);
      go(stepTo(at, 1));
    }
  }, [start, ask, go]);
  return { go: useCallback((n: number) => { hold(); go(n); }, [go]), start: useCallback(() => { hold(); return start(); }, [start]), finish: useCallback(() => { hold(); return finish(); }, [finish]), ask, alone, hold };
}
export type Scenes = ReturnType<typeof useScenes>;

// NHR: the bar itself: one line, so the app is what the room sees; the notes for the presenter open with a tap
export const DemoBar = memo(function DemoBar({ scenes, onList }: { scenes: Scenes; onList: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const [notes, setNotes] = useState(false);
  const running = useSignal(playing);
  if (app.tour === null) return null;
  const at = app.tour, s = SCENES[at]!, last = at === SCENES.length - 1;
  const Key = ({ name, label, onPress, off, strong }: { name: IconName; label: string; onPress: () => void; off?: boolean; strong?: boolean }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={onPress} style={({ pressed }) => ({ width: 44, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", opacity: off ? 0.25 : pressed ? 0.6 : 1 })}>
      <Icon name={name} size={strong ? 24 : 21} color={strong ? p.accent : p.muted} width={strong ? 2.8 : 2.4} />
    </Pressable>
  );
  return (
    <View style={{ marginHorizontal: 10, marginBottom: 6, borderRadius: 24, backgroundColor: p.surface, overflow: "hidden", elevation: 2 }}>
      {notes ? (
        <View style={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 4 }}>
          <T size={15}>{s.show}</T>
          {s.ask ? <T size={15} weight="700" style={{ marginTop: 6 }}>{`Say "Hey Mango, ${s.ask}"`}</T> : null}
          <Row gap={8} style={{ marginTop: 10 }}>
            {s.command ? <Chip label={`Ask it for me: ${s.button}`} title={s.button!} onPress={() => void scenes.ask(s.command!)} /> : null}
            <Chip label="All scenes" title="All scenes" onPress={onList} />
          </Row>
        </View>
      ) : null}
      <Row gap={0} style={{ paddingHorizontal: 4 }}>
        <Key name="back" label="Previous scene" off={at === 0} onPress={() => scenes.go(stepTo(at, -1))} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Demo scene ${at + 1} of ${SCENES.length}, ${s.title}. Simulated. ${notes ? "Hide the notes" : "Show the notes"}`} aria-expanded={notes} onPress={() => setNotes(!notes)} style={{ flex: 1, minHeight: 52, justifyContent: "center" }}>
          <T size={16} weight="700" numberOfLines={1} tight>{s.title}</T>
          <T size={12} muted numberOfLines={1}>{`Demo ${at + 1} of ${SCENES.length}, simulated`}</T>
        </Pressable>
        <Key name={running ? "pause" : "run"} label={running ? "Pause the demo" : "Play the demo by itself"} off={last && !running} onPress={() => (running ? scenes.hold() : void scenes.alone())} />
        {last ? <Pressable accessibilityRole="button" accessibilityLabel="Finish" onPress={() => void scenes.finish()} style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 18, marginRight: 6, borderRadius: 20, justifyContent: "center", backgroundColor: p.accent, opacity: pressed ? 0.8 : 1 })}><T size={15} weight="700" color={p.onAccent}>Finish</T></Pressable> : <Key strong name="next" label="Next scene" onPress={() => scenes.go(stepTo(at, 1))} />}
      </Row>
      <View style={{ height: 2, backgroundColor: p.surface2 }}><View style={{ width: `${((at + 1) / SCENES.length) * 100}%`, height: 2, backgroundColor: p.accent }} /></View>
    </View>
  );
});

function Chip({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  const { p } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={({ pressed }) => ({ minHeight: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: "center", backgroundColor: p.surface2, opacity: pressed ? 0.7 : 1 })}><T size={14} weight="700">{title}</T></Pressable>;
}

// NHR: every scene in a list: start here, or jump to any of them
export function SceneList({ open, onClose, scenes }: { open: boolean; onClose: () => void; scenes: Scenes }) {
  const app = useApp();
  const { p } = useLook();
  const [busy, setBusy] = useState(false);
  if (!open) return null;
  const run = async (f: () => void | Promise<void>) => {
    setBusy(true);
    onClose();
    try {
      await f();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet page open onClose={onClose}>
      <H1>{app.tour === null ? "Show MyCaddy" : "All scenes"}</H1>
      <T muted>{app.tour === null ? `${SCENES.length} scenes with a sample golfer. Works anywhere, without a signal. Your own round is put away and comes back.` : "Tap a scene to go straight to it."}</T>
      {app.tour === null ? <Button style={{ marginTop: 16 }} busy={busy} title="Start the demo" onPress={() => void run(scenes.start)} /> : <Button style={{ marginTop: 16 }} kind="alt" title="Finish the demo" onPress={() => void run(scenes.finish)} />}
      {app.tour === null ? <Button style={{ marginTop: 10 }} kind="alt" icon="run" title="Let it run by itself" onPress={() => void run(async () => void scenes.alone())} /> : null}
      <View style={{ marginTop: 8 }}>
        {SCENES.map((s, i) => (
          <View key={s.id}>
            {s.part ? <T size={14} weight="700" color={p.accent} style={{ marginTop: 20, marginBottom: 2 }}>{s.part}</T> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={`Scene ${i + 1}, ${s.title}`} onPress={() => void run(async () => { if (app.tour === null) await scenes.start(); scenes.go(i); })} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 52, opacity: pressed ? 0.6 : 1 })}>
              <T size={15} weight="700" color={app.tour === i ? p.accent : p.muted} style={{ width: 24 }}>{String(i + 1)}</T>
              <T weight={app.tour === i ? "800" : "500"} color={app.tour === i ? p.accent : p.ink} style={{ flex: 1 }}>{s.title}</T>
            </Pressable>
          </View>
        ))}
      </View>
    </Sheet>
  );
}
