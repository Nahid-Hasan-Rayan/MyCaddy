// NHR - Nahid Hasan Rayan
// RestScreen.tsx: a black screen with one number on it while nobody touches the phone; black costs this kind of screen nothing, so the phone stays cool
import React, { useEffect, useRef, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import { useApp } from "../state";
import { useSignal } from "../live";
import { useVoiceHub, useVoiceStatus } from "../voiceHub";
import { clock } from "../core/dates";
import { mayRest } from "../core/cool";
import { restWish } from "../ui/rest";
import { Num, T } from "../ui/kit";

// NHR: the last time a finger touched the app
let touchedAt = Date.now();
// NHR: called for every touch, before the button under it
export const touched = (): void => void (touchedAt = Date.now());

// NHR: rest screen; sheet is true while another sheet is open
export function RestScreen({ sheet }: { sheet: boolean }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { phase, line } = useVoiceStatus();
  const talking = useSignal(app.talking);
  const glance = useSignal(hub.glance);
  const words = useSignal(hub.words);
  const [on, setOn] = useState(false);
  const [now, setNow] = useState(Date.now());
  const s = app.settings, ms = s.lang === "ms";
  const at = useRef({ rest: false, asked: false });
  const c = { on: s.restScreen, keptAwake: hub.live || s.voice.handsFree, busy: talking || phase === "thinking", sheet: sheet || hub.open, alert: !!app.alert, warm: app.warm };
  const latest = useRef(c);
  latest.current = c;
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now(), rest = at.current.asked || AppState.currentState === "active" && mayRest({ ...latest.current, idleMs: t - touchedAt });
      if (rest !== at.current.rest && (rest || !latest.current.busy)) setOn((at.current.rest = rest));
      if (at.current.rest) setNow((old) => (Math.floor(old / 60_000) === Math.floor(t / 60_000) ? old : t));
    }, 3000);
    return () => clearInterval(id);
  }, []);
  // NHR: talking with the caddy keeps the screen on as a touch does; a screen that is already dark stays dark
  useEffect(() => {
    if ((words || talking || phase === "thinking") && !at.current.rest) touched();
  }, [words, talking, phase]);
  const wish = useSignal(restWish);
  useEffect(() => {
    if (!wish.n) return;
    touchedAt = wish.dark ? 0 : Date.now();
    setOn((at.current.rest = at.current.asked = wish.dark));
  }, [wish]);
  // NHR: a warning or an open sheet always takes the screen back
  const dark = on && !c.alert && (!c.sheet || at.current.asked);
  if (!dark) return null;
  const say = talking ? app.saying() : words ? `"${words}"` : phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : line;
  // NHR: the picture moves a little every minute, so nothing burns into the screen
  const m = Math.floor(now / 60_000) % 6;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={ms ? "Skrin berehat. Ketik untuk kembali." : "The screen is resting. Tap to come back."} onPress={() => { touched(); at.current.rest = at.current.asked = false; setOn(false); }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", paddingHorizontal: 34 }}>
      <View style={{ alignItems: "center", transform: [{ translateY: m * 7 - 18 }, { translateX: (m % 3) * 6 - 6 }] }}>
        <T size={15} color="#8b9a93">{glance?.top ?? clock(now)}</T>
        <Num size={glance ? 108 : 64} color="#cfe0d8">{glance ? glance.big : clock(now)}</Num>
        {glance ? <T size={17} color="#8b9a93">{glance.small}</T> : null}
        <View style={{ height: 74, justifyContent: "center" }}><T center size={16} color="#a9bab2" numberOfLines={3}>{say}</T></View>
        <T center size={13} color="#6f7f78">{`${ms ? `Kata "Hey ${s.caddyName}"` : `Say "Hey ${s.caddyName}"`}${ms ? ", atau ketik" : ", or tap"}`}</T>
      </View>
    </Pressable>
  );
}
