// NHR - Nahid Hasan Rayan
// DemoGuide.tsx: a step-by-step classroom demo; each step sets up its scene with one tap
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { useApp } from "../state";
import { Button, H1, Row, Sheet, Small, T, useLook } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { PHRASES } from "../core/phrases";
import { stormKm } from "../engine";
import { useVoiceHub } from "../voiceHub";

type Tab = "play" | "improve" | "caddy" | "me";

interface Step {
  title: string;
  say: string;
  action?: { label: string; run: () => void | Promise<void>; tab?: Tab };
}

// NHR: demo guide sheet; onGo switches the bottom tab so the next scene is on screen
export function DemoGuide(props: { open: boolean; onClose: () => void; onGo: (t: Tab) => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.open ? <DemoGuideBody {...props} /> : null;
}

// NHR: ticks stay for as long as the app is open
let ticked = new Set<number>();

function DemoGuideBody({ open, onClose, onGo }: { open: boolean; onClose: () => void; onGo: (t: Tab) => void }) {
  const app = useApp();
  const { p } = useLook();
  const [done, setTicks] = useState<Set<number>>(ticked);
  const setDone = (f: (d: Set<number>) => Set<number>) => setTicks((ticked = f(ticked)));
  const ph = PHRASES[app.settings.lang];
  const hub = useVoiceHub();
  const waterHole = app.course.pack.holes.find((h) => h.hazards.some((z) => z.type === "water"))?.n ?? 1;

  const steps: Step[] = [
    {
      title: "Set up the room",
      say: "Turns on the demo walk with your steps, sized for a classroom, and starts a round on hole 1 if none is running.",
      action: {
        label: "Set up",
        tab: "play",
        run: async () => {
          await app.update({ demoGps: true, walk: "steps", walkSpace: 12, mode: "learn", distanceAllowed: true });
          if (!app.round || app.round.ended) await app.startRound({ tee: app.settings.tee, holes: 18, start: 1, format: "stroke", handicapRound: false, teeTime: "07:30", others: ["Ayham", "Ghazi"] });
          else app.goHole(1);
          app.setQuiet(false);
        },
      },
    },
    {
      title: "A golfer with history",
      say: "Loads the sample golfer: 260 logged shots, tee patterns on holes 1 and 5, a drifting 7-iron, practice and recall. Your own data is kept apart and comes back when you switch it off.",
      action: { label: "Load demo data", run: () => app.setDemoData(true) },
    },
    { title: "Walk to the green", say: "Walk forward. The yardage drops with each step and the give-or-take band shows on the map. No phone signal or course needed. If the step counter is off, tap Step or turn on Auto walk." },
    { title: "Turn and walk", say: 'Turn to your right and keep walking. The arrow on the map turns with you and you drift right of the fairway, towards trouble. Turn back and tap "Face green" to line up again.' },
    { title: "Honest numbers", say: 'The caddy\'s call is on the screen: the club, where to aim, and what is left after it. Tap "What club?" to hear it, then "Why?". Every number shows where it came from: GPS fixes, map error and your club twin.', action: { label: "Open the hole", tab: "play", run: () => undefined } },
    { title: "Weak GPS", say: 'Turn on "Under trees" in the demo card. The give-or-take widens and "Weak GPS" shows. The caddy never guesses.' },
    {
      title: "Hazard risk",
      say: `Jumps to hole ${waterHole}, which has water. The caddy says where to aim and which side to miss. Open "More on this hole" to see the risk of finding the water as a percentage and a band.`,
      action: { label: `Go to hole ${waterHole}`, tab: "play", run: () => app.goHole(waterHole) },
    },
    {
      title: "Talk to the caddy",
      say: 'Opens a conversation. Say "how far?", then "what club?", then "and the 3 wood?". Say "how do I play this hole?". Say "next hole", and it asks for your score: say "four", then "yes". Say "show the scorecard", or "thanks" to finish. It answers out loud and keeps listening.',
      action: { label: "Start talking", run: () => (app.settings.voice.stayOn ? hub.setLive(true) : hub.setOpen(true)) },
    },
    {
      title: "Who said that?",
      say: 'Voice ID: each golfer reads five short sentences, in normal, fast, slow and loud voices. Then "I got a five" goes to whoever said it, after a read-back when it is not you. The voice is kept as numbers in the encrypted store and can be deleted at any time.',
      action: { label: "Open voice ID", run: async () => void (await hub.run({ do: "open", what: "voice" })) },
    },
    {
      title: "Safety beats quiet",
      say: "Makes the caddy quiet, then simulates a storm 5 km away. The lightning warning still sounds, because safety is never muted.",
      action: {
        label: "Quiet, then storm",
        run: () => {
          app.setQuiet(true);
          setTimeout(() => app.raise({ title: "Storm within 10 km", text: `15 seconds from flash to thunder, about ${stormKm(15).toFixed(1)} km away. ${ph.lightning} (Simulated for the demo.)` }, ph.lightning), 600);
        },
      },
    },
    {
      title: "Legal by design",
      say: 'Switches to Competition. Ask "What club?" and the caddy declines, quoting Rule 4.3a. Distances still show, as the Rules allow.',
      action: { label: "Switch to Competition", tab: "play", run: async () => { app.setQuiet(false); await app.update({ mode: "competition" }); } },
    },
    {
      title: "Devices banned",
      say: "The Committee's Local Rule bans distance devices. Now the app is a scorecard only.",
      action: { label: "Ban devices", tab: "play", run: () => app.update({ mode: "competition", distanceAllowed: false }) },
    },
    { title: "Nothing is lost", say: "Save a score, then force stop the app from Android settings and open it again. The round and the score are still there." },
    { title: "Group round", say: 'On one phone: say "Ayham five, Ghazi six, me four", then "yes", then "who is winning?". On several: on the Play tab, tap "Find or open a group". The lobby shows who is out and who has room; with sample data on, it is a labelled sample. Open a group on one phone, ask to join from the other, and let it in. Scores appear on both.', action: { label: "Back to normal play", tab: "play", run: () => app.update({ mode: "learn", distanceAllowed: true }) } },
    { title: "Ask in your own words", say: 'Tap the microphone and ask "how do I stop slicing", then "who designed this clubhouse". It answers the first, and says it has not learned the second. Tell it the answer, say yes, and ask again.', action: { label: "Back to Learn mode", tab: "play", run: () => app.update({ mode: "learn", distanceAllowed: true }) } },
    { title: "The learning twin", say: "Improve shows the bag as distances with their spread, drift warnings, the tee learner and recall cards. Plan simulates 1,000 tee shots on any hole, before the round only.", action: { label: "Open Improve", tab: "improve", run: () => undefined } },
    { title: "Talks less when you are busy", say: "The Caddy tab shows the live load score and its reasons: closed answers, quiet requests, pace and time since your last shot. Behaviour only, never your body.", action: { label: "Open Caddy", tab: "caddy", run: () => undefined } },
    { title: "Your data, your phone", say: "Me shows export and delete. There is no account, and in a solo round nothing leaves the phone unless you turn on Online answers.", action: { label: "Open Me", tab: "me", run: () => undefined } },
    { title: "Finish", say: "Turns the demo walk off and returns to Play mode.", action: { label: "End the demo", run: async () => { await app.update({ demoGps: false, mode: "play", distanceAllowed: true }); app.setQuiet(false); } } },
  ];

  const run = async (i: number, s: Step) => {
    if (s.action) {
      await s.action.run();
      if (s.action.tab) onGo(s.action.tab);
    }
    setDone((d) => new Set(d).add(i));
    if (s.action?.tab) onClose();
  };

  return (
    <Sheet page open={open} onClose={onClose}>
      <H1>Classroom demo</H1>
      <Small>{`${done.size} of ${steps.length} done. Each step sets up its own scene.`}</Small>
      {steps.map((s, i) => {
        const ok = done.has(i);
        return (
          <View key={s.title} style={{ marginTop: 12, padding: 14, borderRadius: radius.md, backgroundColor: ok ? p.surface2 : p.surface }}>
            <Pressable accessibilityRole="checkbox" aria-checked={ok} accessibilityState={{ checked: ok }} accessibilityLabel={`Step ${i + 1}, ${s.title}`} onPress={() => setDone((d) => { const n = new Set(d); if (n.has(i)) n.delete(i); else n.add(i); return n; })}>
              <Row gap={10}>
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: ok ? p.accent : p.bg }}>
                  {ok ? <Icon name="check" size={16} color={p.onAccent} width={3} /> : <T size={14} weight="700">{String(i + 1)}</T>}
                </View>
                <T weight="700" style={{ flex: 1 }}>{s.title}</T>
              </Row>
              <Small style={{ marginTop: 6 }}>{s.say}</Small>
            </Pressable>
            {s.action ? <Button style={{ marginTop: 10 }} kind={i === 0 ? "primary" : "alt"} title={s.action.label} onPress={() => void run(i, s)} /> : null}
          </View>
        );
      })}
    </Sheet>
  );
}
