// NHR - Nahid Hasan Rayan
// Rounds.tsx: past rounds with their cards, statistics with the data behind them, the estimate for each hole, and optional check-ins
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useApp } from "../state";
import { Button, Card, Fold, H1, H2, H3, IconButton, Num, Row, Sheet, Small, T, Toggle, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { estimateScore } from "../engine";
import { playingHandicap } from "../core/course";
import { shortDay } from "../core/dates";
import { golfStats, holeForecast, type PastRound } from "../core/history";
import { ENDS, FEELINGS, idea, isEmpty, patterns, trial, type CheckIn, type Feeling } from "../core/checkin";
import { parText } from "../core/leaders";

// NHR: four short scales; every one can be left empty, and a second tap on a number clears it
export function CheckInForm({ when, start, onDone }: { when: CheckIn["when"]; start?: CheckIn; onDone: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const [r, setR] = useState<CheckIn["ratings"]>(start?.ratings ?? {});
  const save = async () => {
    const c: CheckIn = start ? { ...start, ratings: r } : { id: randomUUID(), ts: Date.now(), when, round: when === "after" ? app.data.past[app.data.past.length - 1]?.id ?? null : null, ratings: r };
    if (!isEmpty(c)) await app.saveCheckIn(c);
    onDone();
  };
  return (
    <>
      <H2>{when === "before" ? "How do you feel before you play?" : "How did it feel?"}</H2>
      <Small>Your own rating, for this round only. Skip any you like. It never changes a score or any advice.</Small>
      {FEELINGS.map((f: Feeling) => (
        <View key={f} style={{ marginTop: 16 }}>
          <Row style={{ justifyContent: "space-between" }}><T weight="700">{f[0]!.toUpperCase() + f.slice(1)}</T><Small>{`1 ${ENDS[f][0]}, 5 ${ENDS[f][1]}`}</Small></Row>
          <View accessibilityRole="radiogroup" accessibilityLabel={f} style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
            {[1, 2, 3, 4, 5].map((n) => {
              const on = r[f] === n;
              return <Pressable key={n} accessibilityRole="radio" aria-checked={on} accessibilityState={{ selected: on }} accessibilityLabel={`${f} ${n}`} onPress={() => setR((x) => ({ ...x, [f]: on ? undefined : n }))} style={{ flex: 1, minHeight: 52, borderRadius: radius.sm + 2, alignItems: "center", justifyContent: "center", backgroundColor: on ? p.accent : p.surface }}><Num size={22} color={on ? p.onAccent : p.ink}>{n}</Num></Pressable>;
            })}
          </View>
        </View>
      ))}
      <Row style={{ marginTop: 20 }}><Button flex={1} kind="alt" title="Skip" onPress={onDone} /><Button flex={1.4} title="Save" disabled={isEmpty({ ratings: r })} onPress={() => void save()} /></Row>
    </>
  );
}

// NHR: tap a score to correct it; the round, its totals and the estimate follow, and the old score stays in the history
function PastCard({ r }: { r: PastRound }) {
  const app = useApp();
  const [fix, setFix] = useState<{ id: string; name: string; hole: number; v: number | null } | null>(null);
  const { p } = useLook();
  const par = (h: number) => app.course.pack.name === r.course ? app.course.cards.find((c) => c.hole === h)?.par ?? null : null;
  return (
    <>
      <H2>{r.course.split(" Golf")[0]!}</H2>
      <Small>{`${shortDay(r.ts, false)}, ${r.tee} tees, ${r.order.length} holes`}</Small>
      <View style={{ backgroundColor: p.surface, borderRadius: radius.md, marginTop: 14, paddingHorizontal: 14 }}>
        <Row gap={0} style={{ minHeight: 40 }}><Small style={{ width: 48 }}>Hole</Small><Small style={{ width: 40 }}>Par</Small>{r.players.map((x) => <View key={x.id} style={{ flex: 1, alignItems: "center" }}><T size={14} weight="700" numberOfLines={1}>{x.name}</T></View>)}</Row>
        {r.order.map((h, i) => <Row key={h} gap={0} style={{ minHeight: 34, borderTopWidth: 1, borderTopColor: p.bg }}><T style={{ width: 48 }} weight="600">{String(h)}</T><T style={{ width: 40 }} muted>{String(par(h) ?? "-")}</T>{r.players.map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`Correct ${x.name}, hole ${h}, ${r.strokes[x.id]?.[i] ?? "no score"}`} onPress={() => setFix({ id: x.id, name: x.name, hole: h, v: r.strokes[x.id]?.[i] ?? null })} style={{ flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center" }}><Num size={18} color={fix?.id === x.id && fix.hole === h ? p.accent : p.ink}>{r.strokes[x.id]?.[i] ?? "–"}</Num></Pressable>)}</Row>)}
      </View>
      {fix ? (
        <View style={{ backgroundColor: p.surface2, borderRadius: radius.md, padding: 14, marginTop: 12 }}>
          <T weight="700">{`${fix.name}, hole ${fix.hole}`}</T>
          <Row style={{ justifyContent: "center", marginVertical: 8 }} gap={18}>
            <IconButton tone="filled" name="minus" label="One fewer" disabled={!fix.v || fix.v <= 1} onPress={() => setFix({ ...fix, v: (fix.v ?? 5) - 1 })} />
            <Num size={40}>{fix.v ?? "–"}</Num>
            <IconButton tone="filled" name="plus" label="One more" disabled={(fix.v ?? 0) >= 20} onPress={() => setFix({ ...fix, v: (fix.v ?? (par(fix.hole) ?? 4) - 1) + 1 })} />
          </Row>
          <Row><Button flex={1} kind="alt" title="Cancel" onPress={() => setFix(null)} /><Button flex={1.4} title="Save the correction" disabled={fix.v === null} onPress={() => { void app.amendPast(r.id, fix.id, fix.hole, fix.v); setFix(null); }} /></Row>
        </View>
      ) : null}
      <Small style={{ marginTop: 8 }}>Tap a score to correct it. A dash means no score was saved, and is never counted as zero.</Small>
    </>
  );
}

// NHR: rounds page
export function Rounds() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const past = app.data.past;
  const [open, setOpen] = useState<PastRound | null>(null);
  const [edit, setEdit] = useState<CheckIn | null>(null);
  const parOf = (h: number) => app.course.cards.find((c) => c.hole === h)?.par ?? 4;
  const g = golfStats(past, parOf);
  const ph = playingHandicap(app.course, s.tee, s.handicapIndex);
  const est = estimateScore(app.course.cards, ph, app.data.rounds.filter((r) => r.holes === 18).map((r) => r.gross).slice(-8));
  const holes = holeForecast(app.course.cards, ph, past, app.course.pack.name);
  const total = (r: PastRound, id: string) => { const l = (r.strokes[id] ?? []).filter((x): x is number => x != null); return { n: l.length, sum: l.reduce((a, b) => a + b, 0) }; };
  const gross = new Map(past.filter((r) => r.order.length === 18).map((r) => [r.id, total(r, r.players.find((x) => x.me)?.id ?? "p1")] as const).filter(([, t]) => t.n === 18).map(([id, t]) => [id, t.sum]));
  const checks = app.data.checkins;
  const tests = FEELINGS.flatMap((f) => { const t = trial(checks, gross, f); return t ? [{ f, ...t }] : []; });
  const stat = (label: string, v: string, from: string) => <View key={label} style={{ width: "47%", flexGrow: 1, backgroundColor: p.surface, borderRadius: radius.md, padding: 14 }}><Num size={32}>{v}</Num><T size={15} weight="600">{label}</T><Small>{from}</Small></View>;
  return (
    <View>
      <H1>Your rounds</H1>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
        {stat("Average score", g.average ? g.average.value.toFixed(1) : "–", g.average ? `${g.average.of} full ${g.average.of === 1 ? "round" : "rounds"}${g.spread ? `, give or take ${g.spread.toFixed(1)}` : ""}` : "Needs a full round")}
        {stat("Putts a round", g.putts ? g.putts.value.toFixed(1) : "–", g.putts ? `${g.putts.of} ${g.putts.of === 1 ? "hole" : "holes"} with putts` : "Add putts to a score")}
        {stat("Greens on time", g.greens ? `${Math.round(g.greens.value * 100)}%` : "–", g.greens ? `${g.greens.of} ${g.greens.of === 1 ? "hole" : "holes"} with putts` : "Worked out from putts")}
        {stat("Fairways hit", g.fairways ? `${Math.round(g.fairways.value * 100)}%` : "–", g.fairways ? `${g.fairways.of} logged tee shots` : "Log your tee shots")}
      </View>
      <Fold title={`Next round: about ${est.expected}`} summary={`Most likely ${est.low} to ${est.high}. An estimate, not a score`}>
        <Small>{est.basis === "handicap" ? `Fewer than 3 full rounds, so this comes from your playing handicap of ${ph}.` : `From your last ${est.rounds} full rounds and your handicap.`} Check-ins are not used in it.</Small>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>{holes.map((h) => <View key={h.hole} style={{ width: "33%", paddingVertical: 6 }}><T weight="700">{`${h.hole}: ${h.expected.toFixed(1)}`}</T><Small>{`par ${h.par}, ${h.rounds} ${h.rounds === 1 ? "round" : "rounds"}`}</Small></View>)}</View>
      </Fold>
      <H3>Past rounds</H3>
      {past.length === 0 ? <T muted>End a round and it is kept here, with every player's card.</T> : null}
      {past.length ? <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14 }}>{[...past].reverse().slice(0, 30).map((r, i) => {
        const me = r.players.find((x) => x.me)?.id ?? "p1", t = total(r, me);
        const known = r.course === app.course.pack.name;
        const over = t.sum - r.order.reduce((a, h, k) => a + (r.strokes[me]?.[k] != null ? parOf(h) : 0), 0);
        return (
          <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`Round on ${shortDay(r.ts, false)}, ${t.sum} after ${t.n} holes`} onPress={() => setOpen(r)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", minHeight: 64, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ flex: 1 }}><T weight="700">{shortDay(r.ts, false)}</T><Small>{`${r.course.split(" Golf")[0]}${r.players.length > 1 ? `, with ${r.players.filter((x) => !x.me).map((x) => x.name).join(", ")}` : ""}${t.n < r.order.length ? `. ${r.order.length - t.n} holes not scored` : ""}`}</Small></View>
            <Num size={26}>{t.n ? t.sum : "–"}</Num>{t.n && known ? <T muted style={{ minWidth: 44, textAlign: "right" }}>{parText(over)}</T> : null}
          </Pressable>
        );
      })}</View> : null}
      <H3>How you felt</H3>
      <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14 }}><Toggle last label="Ask me before and after a round" hint="Focus, confidence, stress and tiredness, 1 to 5. Kept only on this phone. I agree to it being stored." value={s.checkins} onChange={(v) => void app.update({ checkins: v })} /></View>
      {s.checkins || checks.length ? <>
        <Card>{patterns(checks, gross).map((x, i) => <T key={i} style={{ marginTop: i ? 10 : 0 }}>{x}</T>)}{tests.map((t) => <Small key={t.f} style={{ marginTop: 8 }}>{`Test on ${t.rounds} later rounds: the estimate missed by ${t.without.toFixed(1)} strokes without ${t.f}, and ${t.with.toFixed(1)} with it.`}</Small>)}</Card>
        {idea(checks[checks.length - 1]) ? <Small style={{ marginTop: 8 }}>{idea(checks[checks.length - 1])}</Small> : null}
        {[...checks].reverse().slice(0, 10).map((c) => (
          <Row key={c.id} style={{ justifyContent: "space-between", minHeight: 60 }}>
            <View style={{ flex: 1 }}><T weight="600">{`${shortDay(c.ts, false)}, ${c.when} play`}</T><Small>{FEELINGS.filter((f) => c.ratings[f] != null).map((f) => `${f} ${c.ratings[f]}`).join(", ")}</Small></View>
            <Button kind="ghost" title="Edit" label={`Edit check-in of ${shortDay(c.ts, false)}`} onPress={() => setEdit(c)} />
            <Button kind="ghost" title="Delete" label={`Delete check-in of ${shortDay(c.ts, false)}`} onPress={() => void app.dropCheckIn(c.id)} />
          </Row>
        ))}
        <Small style={{ marginTop: 8 }}>These are your own words about one day, not a measurement or a diagnosis. They are never asked for or shown during play.</Small>
      </> : null}
      <Sheet open={!!open} onClose={() => setOpen(null)}>{open ? <PastCard r={past.find((x) => x.id === open.id) ?? open} /> : null}<Button style={{ marginTop: 16 }} kind="alt" title="Close" onPress={() => setOpen(null)} /></Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)}>{edit ? <CheckInForm key={edit.id} when={edit.when} start={edit} onDone={() => setEdit(null)} /> : null}</Sheet>
    </View>
  );
}
