// NHR - Nahid Hasan Rayan
// DemoBar.tsx: the presenter's bar: one scene after the other, each set up by itself, with the words for the room and the question for the caddy
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useApp } from "../state";
import { Button, H1, Row, Sheet, Small, T, useLook } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { spokenScroll } from "../ui/spokenScroll";
import { SCENES, stepTo, type Scene } from "../core/tour";
import { groupName } from "../core/settings";
import { RETRY, useVoiceHub } from "../voiceHub";
import type { Command, Tab } from "../core/dialog";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
  return { go, start, finish, ask };
}
export type Scenes = ReturnType<typeof useScenes>;

// NHR: the bar itself; it stays small, and folds away to one line when the screen is needed
export const DemoBar = memo(function DemoBar({ scenes, onList }: { scenes: Scenes; onList: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const [small, setSmall] = useState(false);
  if (app.tour === null) return null;
  const at = app.tour, s = SCENES[at]!, last = at === SCENES.length - 1;
  const Key = ({ name, label, onPress, off }: { name: "back" | "next"; label: string; onPress: () => void; off?: boolean }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={onPress} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: name === "next" ? p.accent : p.surface2, opacity: off ? 0.35 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <Icon name={name} size={22} color={name === "next" ? p.onAccent : p.ink} width={2.6} />
    </Pressable>
  );
  return (
    <View style={{ marginHorizontal: 10, marginBottom: 8, borderRadius: radius.lg, backgroundColor: p.surface, borderWidth: 1.5, borderColor: p.gold, paddingTop: 5, paddingBottom: 7, paddingHorizontal: 8, elevation: 4 }}>
      <Row gap={8}>
        <Key name="back" label="Previous scene" off={at === 0} onPress={() => scenes.go(stepTo(at, -1))} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Demo scene ${at + 1} of ${SCENES.length}, ${s.title}. ${small ? "Show the notes" : "Hide the notes"}`} onPress={() => setSmall(!small)} style={{ flex: 1, minHeight: 48, justifyContent: "center" }}>
          <T size={12} weight="700" color={p.gold}>{`DEMO ${at + 1} OF ${SCENES.length}, SIMULATED`}</T>
          <T size={16} weight="800" numberOfLines={1} tight>{s.title}</T>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="All scenes" onPress={onList} style={{ width: 44, height: 48, alignItems: "center", justifyContent: "center" }}><Icon name="list" size={22} color={p.ink} /></Pressable>
        {last ? <Button title="Finish" onPress={() => void scenes.finish()} /> : <Key name="next" label="Next scene" onPress={() => scenes.go(stepTo(at, 1))} />}
      </Row>
      <View style={{ height: 3, borderRadius: 2, backgroundColor: p.surface2, marginTop: 5, marginHorizontal: 6 }}><View style={{ width: `${((at + 1) / SCENES.length) * 100}%`, height: 3, borderRadius: 2, backgroundColor: p.gold }} /></View>
      {small ? null : (
        <View style={{ paddingHorizontal: 6, paddingTop: 6 }}>
          <T size={14} tight>{s.show}</T>
          {s.ask || s.command ? (
            <Row gap={8} style={{ marginTop: 4 }}>
              {s.ask ? <View style={{ flex: 1 }}><T size={14} weight="700" tight numberOfLines={2}>{`Say "Hey Mango, ${s.ask}"`}</T></View> : <View style={{ flex: 1 }} />}
              {s.command ? <Pressable accessibilityRole="button" accessibilityLabel={`Ask it for me: ${s.button}`} onPress={() => void scenes.ask(s.command!)} style={({ pressed }) => ({ minHeight: 40, borderRadius: 20, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: p.surface2, opacity: pressed ? 0.8 : 1 })}><T size={14} weight="700">{s.button}</T></Pressable> : null}
            </Row>
          ) : null}
        </View>
      )}
    </View>
  );
});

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
      <T muted>{app.tour === null ? `${SCENES.length} scenes with a sample golfer, a simulated position, a group and a forecast. Works anywhere, without a course or a signal. Your own round and history are put away first and come back at the end.` : "Tap a scene to go straight to it."}</T>
      {app.tour === null ? <Button style={{ marginTop: 16 }} busy={busy} title="Start the demo" onPress={() => void run(scenes.start)} /> : <Button style={{ marginTop: 16 }} kind="alt" title="Finish the demo" onPress={() => void run(scenes.finish)} />}
      <View style={{ marginTop: 16, backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14 }}>
        {SCENES.map((s, i) => (
          <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`Scene ${i + 1}, ${s.title}`} onPress={() => void run(async () => { if (app.tour === null) await scenes.start(); scenes.go(i); })} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: app.tour === i ? p.accent : p.surface2 }}><T size={14} weight="800" color={app.tour === i ? p.onAccent : p.ink}>{String(i + 1)}</T></View>
            <View style={{ flex: 1 }}><T weight="700">{s.title}</T><Small>{s.show}</Small></View>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}
