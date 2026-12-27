// NHR - Nahid Hasan Rayan
// Lab.tsx: the Shot Lab: the perfect shot for each club at the golfer's own speed, any swing to try, and flights to read
import { useVoiceHandlers } from "../voiceHub";
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, PanResponder, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { useApp } from "../state";
import { Badge, Button, Card, Fold, H1, H2, H3, Num, Row, Seg, Small, T, Track, useLook } from "../ui/kit";
import { Rise, useMayPlay } from "../ui/motion";
import { radius } from "../ui/theme";
import { FlightView } from "./FlightView";
import { SwingView } from "./SwingView";
import { TracerView } from "./TracerView";
import { CAUSES, hitMany, launch, mastery, PURE, shotTwin, whatHelps, type Cause, type Delivery, type Flight, type Rest, type Skills } from "../engine";
import { CALM, CAUSE_TEXT, clues, dayText, FIXES, forHand, howTo, labShot, nextQuestion, PRESETS, pricePerDegree, readShot, type Day, type Hand, type Question } from "../core/lab";
import { show } from "../core/settings";
import { learnedSoFar } from "../core/twin";

type Part = "perfect" | "try" | "read";
// NHR: balls drawn on the picture
const CLOUD = 60;

// NHR: a slider with a middle: it snaps to zero, moves by a step with the buttons, and says when the finger has left
export function Dial({ label, value, max, step, unit, ends, none = "Middle", onChange, onDone }: { label: string; value: number; max: number; step: number; unit: string; ends: [string, string]; none?: string; onChange: (v: number) => void; onDone: () => void }) {
  const { p } = useLook();
  const [w, setW] = useState(1);
  const now = useRef({ w, value, onChange, onDone, from: 0 });
  Object.assign(now.current, { w, value, onChange, onDone });
  const put = (x: number) => {
    const n = now.current;
    const raw = ((x / n.w) * 2 - 1) * max;
    const v = Math.max(-max, Math.min(max, Math.round(raw / step) * step));
    const snapped = Math.abs(v) < step * 1.5 ? 0 : v;
    if (snapped !== n.value) n.onChange(snapped);
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    // NHR: a finger that goes up or down is scrolling the page
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderTerminationRequest: (_e, g) => Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
    onPanResponderGrant: (e) => { now.current.from = e.nativeEvent.locationX; },
    onPanResponderMove: (_e, g) => { if (Math.abs(g.dx) > 3) put(now.current.from + g.dx); },
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) <= 3 && Math.abs(g.dy) <= 6) put(now.current.from); now.current.onDone(); },
  })).current;
  const nudge = (k: number) => { onChange(Math.max(-max, Math.min(max, Number((value + k * step).toFixed(2))))); setTimeout(onDone, 0); };
  const at = ((value / max + 1) / 2) * w;
  const said = value === 0 ? none : `${Math.abs(value)}${unit} ${value < 0 ? ends[0].toLowerCase() : ends[1].toLowerCase()}`;
  return (
    <View style={{ paddingVertical: 6 }}>
      <Row style={{ justifyContent: "space-between" }}><T weight="600">{label}</T><T weight="700" color={value ? p.accent : p.muted}>{said}</T></Row>
      <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: said }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === "increment" ? 1 : -1)}
        onLayout={(e) => setW(Math.max(1, e.nativeEvent.layout.width))} style={{ height: 48, justifyContent: "center" }}>
        <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: p.surface2 }} />
        <View pointerEvents="none" style={{ position: "absolute", left: Math.min(at, w / 2), width: Math.abs(at - w / 2), height: 8, borderRadius: 4, backgroundColor: p.accent }} />
        <View pointerEvents="none" style={{ position: "absolute", left: w / 2 - 1, width: 2, height: 18, backgroundColor: p.muted }} />
        <View pointerEvents="none" style={{ position: "absolute", left: Math.max(0, Math.min(w - 30, at - 15)), width: 30, height: 30, borderRadius: 15, backgroundColor: p.accent, borderWidth: 3, borderColor: p.surface }} />
      </View>
      <Row style={{ justifyContent: "space-between" }}><Small>{ends[0]}</Small><Small>{ends[1]}</Small></Row>
    </View>
  );
}

// NHR: the club head from above at impact: the grey arrow is the path, the bar is the face, the red line is where the ball starts
function Impact({ d, start, play }: { d: Delivery; start: number; play: number }) {
  const { p } = useLook();
  const may = useMayPlay(play);
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!may.current()) return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [play]);
  // NHR: angles are drawn three times larger, or nobody would see them
  const turn = (deg: number, len: number, from: [number, number]): [number, number] => { const a = (deg * 3 * Math.PI) / 180; return [from[0] + Math.sin(a) * len, from[1] - Math.cos(a) * len]; };
  const B: [number, number] = [60, 58];
  const a = turn(d.path, 40, B), b = turn(d.path, -48, B), go = turn(start, 50, B);
  const move = (n: 0 | 1) => v.interpolate({ inputRange: [0, 0.55, 1], outputRange: [b[n] - B[n], 0, a[n] - B[n]] });
  const gone = (n: 0 | 1) => v.interpolate({ inputRange: [0, 0.55, 0.85, 1], outputRange: [0, 0, go[n] - B[n], go[n] - B[n]] });
  return (
    <View accessible accessibilityLabel={`At impact, seen from above. Face ${Math.abs(d.face)} degrees ${d.face >= 0 ? "right" : "left"}, path ${Math.abs(d.path)} degrees ${d.path >= 0 ? "right" : "left"}.`} style={{ width: 120 }}>
      <View style={{ width: 120, height: 116, borderRadius: 14, overflow: "hidden", backgroundColor: p.rough }}>
        <Svg width={120} height={116} viewBox="0 0 120 116" style={{ position: "absolute" }}>
          <Line x1={60} y1={6} x2={60} y2={110} stroke={p.ink} strokeOpacity={0.25} strokeDasharray="3 5" />
          <Line x1={b[0]} y1={b[1]} x2={a[0]} y2={a[1]} stroke={p.muted} strokeWidth={2} strokeDasharray="1 4" strokeLinecap="round" />
          <Line x1={B[0]} y1={B[1]} x2={go[0]} y2={go[1]} stroke={p.pin} strokeWidth={2.5} strokeLinecap="round" />
        </Svg>
        <Animated.View style={{ position: "absolute", left: 53, top: 51, width: 14, height: 14, borderRadius: 7, backgroundColor: "#ffffff", borderWidth: 1.5, borderColor: p.ink, transform: [{ translateX: gone(0) }, { translateY: gone(1) }] }} />
        <Animated.View style={{ position: "absolute", left: 30, top: 65, width: 60, height: 14, transform: [{ translateX: move(0) }, { translateY: move(1) }, { rotate: `${d.face * 3}deg` }, { translateX: -d.toe * 0.9 }] }}>
          <View style={{ height: 14, borderRadius: 5, borderBottomLeftRadius: 9, borderBottomRightRadius: 9, backgroundColor: p.ink }} />
        </Animated.View>
      </View>
      <Small center>From above</Small>
    </View>
  );
}

const Fact = ({ n, unit, name }: { n: number | string; unit?: string; name: string }) => <View style={{ minWidth: 70 }}><Row gap={4} style={{ alignItems: "baseline" }}><Num size={30}>{n}</Num>{unit ? <Small>{unit}</Small> : null}</Row><Small>{name}</Small></View>;

// NHR: lab screen; locked during a round, as Rule 4.3a allows no shot simulation then
export function Lab() {
  const app = useApp();
  const [part, setPart] = useState<Part>("perfect");
  if (app.simLocked) {
    return (
      <View>
        <H1>Shot Lab</H1>
        <Card><T weight="700">Not during a round</T><Small>The Rules of Golf (Rule 4.3a) do not allow shot simulation during a round. The lab opens again when you end it.</Small>{app.round?.demo ? null : <Button style={{ marginTop: 12 }} kind="alt" icon="play" title="Try it in demo mode" onPress={() => app.setGuide(true)} />}</Card>
      </View>
    );
  }
  return (
    <View>
      <Track label="Lab section" options={[["perfect", "Perfect"], ["try", "Try it"], ["read", "Read it"]]} value={part} onChange={setPart} />
      {part === "read" ? <Read /> : <Bench free={part === "try"} />}
      <Small style={{ marginTop: 18 }}>The flight is worked out from gravity, drag, spin and wind. Carry was within 2% of 11 published tour averages that it was not fitted to. Off-centre hits, bounce and roll are rough rules. Real balls, slopes and weather differ.</Small>
    </View>
  );
}

// NHR: the weather, the ground and, in the lab, the lie
export function DayDials({ day, change, done, lie = true }: { day: Day; change: (part: Partial<Day>, hold?: boolean) => void; done: () => void; lie?: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      <Dial label="Wind" value={day.along} max={12} step={1} unit=" m/s" none="Calm" ends={["Against", "Helping"]} onChange={(along) => change({ along }, true)} onDone={done} />
      <Dial label="Wind across" value={day.across} max={12} step={1} unit=" m/s" none="Calm" ends={["To the left", "To the right"]} onChange={(across) => change({ across }, true)} onDone={done} />
      <T weight="600">Temperature</T>
      <Track label="Temperature" options={[["10", "10°"], ["20", "20°"], ["28", "28°"], ["34", "34°"]]} value={String(day.temperature)} onChange={(x) => change({ temperature: Number(x) })} />
      <T weight="600" style={{ marginTop: 6 }}>Ground</T>
      <Track label="Ground" options={[["soft", "Soft"], ["normal", "Normal"], ["firm", "Firm"]]} value={day.ground} onChange={(ground) => change({ ground })} />
      {lie ? <><T weight="600" style={{ marginTop: 6 }}>Lie</T><Track label="Lie" options={[["clean", "Clean"], ["rough", "Rough"], ["sand", "Sand"]]} value={day.lie} onChange={(x) => change({ lie: x })} /></> : null}
    </View>
  );
}

// NHR: the picture, with its two views; the last chosen one is kept while the lab is open
type Eye = "tv" | "plan";
let lastEye: Eye = "tv";
function Picture({ eye, ...x }: { eye: Eye; flight: Flight; pure?: Flight | null; cloud?: Rest[] | null; target: number; units: "m" | "yd"; play: number; held?: boolean; slow?: boolean; label: string }) {
  return eye === "tv" ? <TracerView {...x} /> : <FlightView {...x} />;
}

function Bench({ free }: { free: boolean }) {
  const app = useApp();
  const { p } = useLook();
  const u = app.settings.units;
  const hand: Hand = app.settings.hand === "left" ? -1 : 1;
  const [picked, setClub] = useState(app.models[0]?.club ?? "Driver");
  const club = useDeferredValue(picked);
  const m = app.models.find((x) => x.club === club) ?? app.models[0]!;
  const [d, setD] = useState<Delivery>(PURE);
  const [preset, setPreset] = useState<string | null>("pure");
  const [today, setDay] = useState<Day>(CALM);
  const [play, setPlay] = useState(0);
  const [held, setHeld] = useState(false);
  const [slow, setSlow] = useState(false);
  const [eye, setEye] = useState<Eye>(lastEye);
  lastEye = eye;
  const [swing, setSwing] = useState(0);
  const twin = useMemo(() => shotTwin(m.club, m), [m]);
  const use = free ? d : PURE;
  const day = free ? today : CALM;
  const pure = useMemo(() => labShot(twin.swing, PURE, hand), [twin, hand]);
  const calm = useMemo(() => (use === PURE ? pure : labShot(twin.swing, use, hand)), [twin, use, hand, pure]);
  const f = useMemo(() => (day === CALM ? calm : labShot(twin.swing, use, hand, day)), [twin, use, hand, day, calm]);
  const cloud = useMemo(() => (free ? null : hitMany(twin, CLOUD)), [twin, free]);
  const price = useMemo(() => (free && !held ? pricePerDegree(twin.swing, use, hand, day) : null), [free, held, twin, use, hand, day]);
  // NHR: the long questions are answered after the picture is up, so changing club never waits for them
  const [help, setHelp] = useState<ReturnType<typeof whatHelps> | null>(null);
  useEffect(() => {
    if (free) return;
    setHelp(null);
    const id = setTimeout(() => setHelp(whatHelps(twin, m.mean)), 350);
    return () => clearTimeout(id);
  }, [twin, free, m]);
  const read = readShot(twin.swing, use, calm, pure, hand);
  const start = launch(twin.swing, use, hand).side;
  const again = useCallback(() => { setHeld(false); setPlay((x) => x + 1); }, []);
  useVoiceHandlers({ shot: () => (again(), "") }, 5);
  const turn = (part: Partial<Delivery>) => { setHeld(true); setPreset(null); setD((x) => ({ ...x, ...part })); };
  const change = (part: Partial<Day>, hold = false) => { setHeld(hold); setDay((x) => ({ ...x, ...part })); if (!hold) setPlay((x) => x + 1); };
  const most = Math.max(1, ...(help?.gains.map((g) => g.gain) ?? [1]));
  const say = `${club}, ${free ? read.name : "perfect shot"}. Carry ${show(f.carry, u)}, total ${show(f.total, u)} ${u}, ${show(f.height, u)} high${Math.abs(f.side) > 2 ? `, ${show(Math.abs(f.side), u)} ${f.side > 0 ? "right" : "left"}` : ""}.`;
  const metres = (x: number) => `${Math.max(1, show(Math.abs(x), u))} ${u}`;
  return (
    <View>
      <View style={{ height: 14 }} />
      <Seg scroll label="Club" options={app.models.map((x) => [x.club, x.club] as [string, string])} value={picked} onChange={setClub} />
      {free ? <View style={{ marginTop: 10 }}><Seg scroll label="Shots to try" options={PRESETS.map((x) => [x.id, x.name] as [string, string])} value={preset} onChange={(id) => { setPreset(id); setHeld(false); setD(forHand(PRESETS.find((x) => x.id === id)!.d, hand)); setPlay((x) => x + 1); }} /></View> : null}
      <View style={{ marginTop: 14 }}><Picture eye={eye} flight={f} pure={free ? pure : null} cloud={cloud} target={Math.round(m.mean)} units={u} play={play} held={held} slow={slow} label={say} /></View>
      <Row gap={8} style={{ marginTop: 10 }}>
        <View style={{ flex: 1.35 }}><Track label="Camera" options={[["tv", "Behind"], ["plan", "Side, top"]]} value={eye} onChange={setEye} /></View>
        <View style={{ flex: 1 }}><Track label="Playing speed" options={[["1", "1x"], ["half", "Slow"]]} value={slow ? "half" : "1"} onChange={(x) => { setSlow(x === "half"); again(); }} /></View>
      </Row>
      <Button style={{ marginTop: 10 }} title="Hit it again" icon="refresh" onPress={again} />
      <Small style={{ marginTop: 8 }}>{`${free ? "The bright line is this swing, the dashed one your perfect shot." : "Yellow dots are where 60 of your own swings would finish."}${eye === "plan" ? " Height and curve are drawn at up to twice their size." : ""}`}</Small>
      <Row style={{ marginTop: 14, justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }} gap={10}>
        <Fact n={show(f.carry, u)} unit={u} name="carry" /><Fact n={show(f.total, u)} unit={u} name="with roll" /><Fact n={show(f.height, u)} unit={u} name="high" /><Fact n={`${Math.round(f.land)}°`} name="lands at" />
      </Row>
      {free ? (
        <>
          <Card style={{ marginTop: 16 }}>
            <Row gap={14} style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <H2>{read.name}</H2>
                <T style={{ marginTop: 4 }}>{read.why}</T>
              </View>
              <Impact d={use} start={start} play={play} />
            </Row>
            <T weight="700" style={{ marginTop: 10 }}>{read.fix}</T>
            {day !== CALM ? <Small style={{ marginTop: 8 }}>{dayText(f, calm, (x) => show(x, u), u)}</Small> : null}
            {price ? <Small style={{ marginTop: 8 }}>{`With this swing, one degree of face moves the ball ${metres(price.face)}, and one degree of path ${metres(price.path)} the other way.`}</Small> : null}
          </Card>
          <H3>Your swing</H3>
          <View style={{ backgroundColor: p.surface, borderRadius: radius.md, padding: 16, gap: 8 }}>
            <Dial label="Club face" none="At the target" value={d.face} max={8} step={0.5} unit="°" ends={["Left", "Right"]} onChange={(face) => turn({ face })} onDone={again} />
            <Dial label="Swing path" none="At the target" value={d.path} max={8} step={0.5} unit="°" ends={["Left", "Right"]} onChange={(path) => turn({ path })} onDone={again} />
            <Dial label="Strike across the face" value={d.toe} max={20} step={1} unit=" mm" ends={["Heel", "Toe"]} onChange={(toe) => turn({ toe })} onDone={again} />
            <Dial label="Strike height" value={d.low} max={16} step={1} unit=" mm" ends={["Heavy", "Thin"]} onChange={(low) => turn({ low })} onDone={again} />
            <Dial label="Effort" none="Normal" value={Math.round((d.speed - 1) * 100)} max={20} step={1} unit="%" ends={["Less", "More"]} onChange={(x) => turn({ speed: 1 + x / 100 })} onDone={again} />
          </View>
          <H3>The day</H3>
          <View style={{ backgroundColor: p.surface, borderRadius: radius.md, padding: 16, gap: 8 }}>
            <DayDials day={today} change={change} done={again} />
            {today !== CALM ? <Button kind="ghost" title="Back to a calm day" onPress={() => { setDay(CALM); again(); }} /> : null}
          </View>
        </>
      ) : (
        <>
          <H3>{`How to hit the ${club}`}</H3>
          <SwingView play={swing} hand={hand} slow={slow} />
          <Small style={{ marginTop: 6 }}>The dots are equal times apart, so a wide gap means speed.</Small>
          <Row gap={8} style={{ marginTop: 10 }}><Button flex={1} kind="alt" title={slow ? "Play the swing slowly" : "Play the swing"} icon="refresh" onPress={() => setSwing((x) => x + 1)} /></Row>
          <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 16, marginTop: 12 }}>
            {howTo(twin.swing).map((x, i) => (
              <Row key={x.step} gap={14} style={{ paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg, alignItems: "flex-start" }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p.accent, alignItems: "center", justifyContent: "center" }}><T size={15} weight="800" color={p.onAccent}>{String(i + 1)}</T></View>
                <View style={{ flex: 1 }}><T weight="700">{x.step}</T><T size={16}>{x.text}</T></View>
              </Row>
            ))}
          </View>
          <Fold title="What would help you most" summary="Your twin tries 200 balls for each change">
          <Row style={{ justifyContent: "space-between" }}><T weight="700">{`Your ${club}`}</T><Badge text={m.quality === "starter" ? "Estimate" : m.quality === "learning" ? "Learning" : "Reliable"} tone={m.quality === "reliable" ? "normal" : "gold"} /></Row>
          <Small style={{ marginBottom: 8 }}>{help ? `Your average ${club} finishes ${show(help.now, u)} ${u} from the target. Your twin hit 200 balls for each change.` : "Your twin is hitting balls."}</Small>
          {help?.gains.map((g, i) => (
            <Rise key={g.fix}>
              <Card tone={i === 0 && g.gain > 0.5 ? "selected" : undefined}>
                <Row style={{ justifyContent: "space-between" }}><T weight="700" style={{ flex: 1 }}>{FIXES[g.fix].name}</T><Num size={24} color={i === 0 ? p.accent : p.ink}>{g.gain < 0.5 ? "0" : metres(g.gain)}</Num></Row>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: p.surface2, marginVertical: 8 }}><View style={{ width: `${Math.max(2, Math.min(100, (Math.max(0, g.gain) / most) * 100))}%`, height: 8, borderRadius: 4, backgroundColor: i === 0 ? p.accent : p.muted }} /></View>
                {i === 0 && g.gain > 0.5 ? <T size={16}>{FIXES[g.fix].text}</T> : <Small>{g.fix === "aim" ? "Closer to the target if your usual miss went away." : "Closer to the target if it varied a quarter less."}</Small>}
              </Card>
            </Rise>
          ))}
          </Fold>
          <Fold title="What your twin has learned" summary="How close its guesses have become"><Learned /></Fold>
        </>
      )}
    </View>
  );
}

// NHR: how much smarter the twin has become: what it guessed before each logged shot, against what happened
function Learned() {
  const app = useApp();
  const { p } = useLook();
  const u = app.settings.units;
  const [l, setL] = useState<ReturnType<typeof learnedSoFar> | undefined>(undefined);
  useEffect(() => {
    const id = setTimeout(() => setL(learnedSoFar(app.settings.stated, app.data.shots)), 700);
    return () => clearTimeout(id);
  }, [app.settings.stated, app.data.shots]);
  if (l === undefined) return null;
  const n = app.data.shots.filter((s) => !s.practice).length;
  const top = l ? Math.max(...l.steps) : 1;
  return (
    <>
      <Card style={{ marginTop: 0 }}>
        {l ? (
          <>
            <T>{`Before each of ${l.shots} logged shots it guessed the distance, and missed by ${show(l.taught, u)} ${u} on average. ${l.untaught > l.taught * 1.05 ? `With the distances you gave and no learning, it would have missed by ${show(l.untaught, u)} ${u}.` : "The distances you gave were already about right."}`}</T>
            <View accessible accessibilityLabel="Average miss of the guess, oldest shots first" style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, height: 70, marginTop: 14 }}>
              {l.steps.map((s, i) => <View key={i} style={{ flex: 1, height: `${Math.max(6, (s / top) * 100)}%`, borderRadius: 4, backgroundColor: i === l.steps.length - 1 ? p.accent : p.green }} />)}
            </View>
            <Small style={{ marginTop: 6 }}>{`Average miss, ${l.block} shots at a time, oldest first. Your own spread sets the floor.`}</Small>
          </>
        ) : (
          <T>{`It starts from the distances you gave. Every shot you log teaches it about that club and, a little, about all the others. ${20 - Math.min(20, n)} more and it can show how good its guesses are.`}</T>
        )}
      </Card>
    </>
  );
}

const NONE: Skills = {};
function Read() {
  const app = useApp();
  const { p } = useLook();
  const u = app.settings.units;
  const hand: Hand = app.settings.hand === "left" ? -1 : 1;
  const skills: Skills = app.data.reading ?? NONE;
  const make = (last: Cause | null) => nextQuestion(skills, Date.now(), Math.random, last, hand);
  const [q, setQ] = useState<Question>(() => make(null));
  const [said, setSaid] = useState<Cause | null>(null);
  const [play, setPlay] = useState(0);
  const m = app.models.find((x) => x.club === q.club) ?? app.models[0]!;
  const twin = useMemo(() => shotTwin(q.club, m), [q.club, m]);
  const pure = useMemo(() => labShot(twin.swing, PURE, hand), [twin, hand]);
  const f = useMemo(() => labShot(twin.swing, q.delivery, hand), [twin, q, hand]);
  const start = launch(twin.swing, q.delivery, hand).side;
  const right = said === q.cause;
  const seen = CAUSES.filter((c) => skills[c]).length;
  const line = clues(f, start, pure, (x) => show(x, u), u);
  return (
    <View>
      <H2 style={{ marginTop: 20 }}>What caused this shot?</H2>
      <T muted>{`${q.club}. ${line}`}</T>
      <View style={{ marginTop: 12 }}><TracerView flight={f} pure={pure} target={Math.round(m.mean)} units={u} play={play} label={`${q.club}. ${line}`} /></View>
      {said ? (
        <Rise>
          <Card tone={right ? "selected" : "warn"}>
            <Row gap={14} style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}><T size={20} weight="800">{right ? "Right" : "Not this time"}</T><T weight="700">{CAUSE_TEXT[q.cause]}</T><T style={{ marginTop: 6 }}>{q.tip}</T></View>
              <Impact d={q.delivery} start={start} play={1} />
            </Row>
          </Card>
          <Button style={{ marginTop: 12 }} title="Next shot" onPress={() => { setQ(make(q.cause)); setSaid(null); setPlay((x) => x + 1); }} />
        </Rise>
      ) : (
        <View style={{ gap: 10, marginTop: 14 }}>
          {q.options.map((c) => <Button key={c} kind="alt" title={CAUSE_TEXT[c]} onPress={() => { setSaid(c); app.haptic(); void app.answerFlight(q.cause, c === q.cause); }} />)}
          <Button kind="ghost" title="Watch again" icon="refresh" onPress={() => setPlay((x) => x + 1)} />
        </View>
      )}
      <H3>What you can read</H3>
      <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 8 }}>
        {CAUSES.map((c) => {
          const k = skills[c] ? mastery(skills[c], Date.now()) : 0;
          return (
            <View key={c} accessible accessibilityLabel={`${CAUSE_TEXT[c]}, ${skills[c] ? `${Math.round(k * 100)} percent` : "not asked yet"}`} style={{ flexDirection: "row", alignItems: "center", minHeight: 40, gap: 12 }}>
              <T size={15} weight="600" style={{ flex: 1 }}>{CAUSE_TEXT[c]}</T>
              <View style={{ width: 120, height: 8, borderRadius: 4, backgroundColor: p.surface2 }}><View style={{ width: `${Math.round(k * 100)}%`, height: 8, borderRadius: 4, backgroundColor: k > 0.7 ? p.accent : p.gold }} /></View>
            </View>
          );
        })}
      </View>
      <Small style={{ marginTop: 8 }}>{seen < CAUSES.length ? "The questions follow your answers: what you miss comes back sooner, and what you know gets harder to see." : "What you learn fades after some days, so old ones come back."}</Small>
    </View>
  );
}
