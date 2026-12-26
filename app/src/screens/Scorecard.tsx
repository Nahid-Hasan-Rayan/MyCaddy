// NHR - Nahid Hasan Rayan
// Scorecard.tsx: the card with out and in totals, the score sheet, and typed scores with read-back
import React, { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useApp } from "../state";
import { Button, Card, Fold, H2, IconButton, Num, Row, Screen, Seg, Sheet, Small, T, Track, useField, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { playOrder, playingHandicap } from "../core/course";
import { cellKey, scoreName } from "../core/round";
import { parseScore } from "../core/voice";
import { CardPhoto } from "./CardPhoto";
import { PHRASES } from "../core/phrases";
import { matchState, netDoubleBogey, stablefordPoints, strokesReceived, summarise } from "../engine";

// NHR: which player and hole the score sheet is open for
export interface Cell {
  pid: string;
  hole: number;
}

// NHR: a score with the usual card marks: round for under par, square for over
function Mark({ strokes, par }: { strokes: number; par: number }) {
  const { p } = useLook();
  const d = strokes - par;
  const c = d < 0 ? p.danger : p.ink;
  const ring = (inset: number) => <View key={inset} style={{ position: "absolute", top: inset, left: inset, right: inset, bottom: inset, borderWidth: 1.5, borderColor: c, borderRadius: d < 0 ? 20 : 4 }} />;
  return (
    <View style={{ width: 38, height: 38, alignItems: "center", justifyContent: "center" }}>
      {d !== 0 ? ring(0) : null}
      {Math.abs(d) > 1 ? ring(3.5) : null}
      <Num size={22} color={c}>{strokes}</Num>
    </View>
  );
}

// NHR: score one hole in two or three taps; the old value stays in the history
// NHR: with everyone set, saving one score opens the next player who has none on this hole, so one phone scores the whole group
export function ScoreSheet({ cell, onClose, everyone }: { cell: Cell | null; onClose: () => void; everyone?: boolean }) {
  const app = useApp();
  const [then, setThen] = useState<Cell | null>(null);
  const now = cell && then?.hole === cell.hole ? then : cell;
  const close = () => (setThen(null), onClose());
  const saved = (pid: string) => {
    const l = app.round?.players.filter((x) => !x.id.startsWith("lobby-")) ?? [];
    const i = l.findIndex((x) => x.id === pid);
    const next = everyone && cell ? [...l.slice(i + 1), ...l.slice(0, i)].find((x) => !app.cards.get(cellKey(x.id, cell.hole))) : undefined;
    if (next) setThen({ pid: next.id, hole: cell!.hole });
    else close();
  };
  return <Sheet open={!!cell} onClose={close}>{now ? <ScoreForm key={`${now.pid}:${now.hole}`} cell={now} onClose={() => saved(now.pid)} /> : null}</Sheet>;
}

function ScoreForm({ cell, onClose }: { cell: Cell; onClose: () => void }) {
  const app = useApp();
  const { p, scale } = useLook();
  const r = app.round!;
  const now = app.cards.get(cellKey(cell.pid, cell.hole));
  const card = app.course.cards.find((c) => c.hole === cell.hole)!;
  const ph = playingHandicap(app.course, r.tee, app.settings.handicapIndex);
  const [v, setV] = useState<number | null>(now?.strokes ?? null);
  const [putts, setPutts] = useState<number>(now?.putts ?? -1);
  const who = r.players.find((x) => x.id === cell.pid)!;
  const first = Math.max(1, card.par - 2);
  const cap = netDoubleBogey(card, ph);
  return (
    <>
      <H2>{`Hole ${cell.hole}, ${who.name}`}</H2>
      <Small>{`Par ${card.par}. You receive ${strokesReceived(ph, card.strokeIndex)} ${strokesReceived(ph, card.strokeIndex) === 1 ? "stroke" : "strokes"} here.${v ? ` Stableford ${stablefordPoints(card, ph, v)}.` : ""}`}</Small>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
        {Array.from({ length: 6 }, (_, i) => first + i).map((n) => {
          const on = v === n;
          return (
            <Pressable key={n} accessibilityRole="radio" aria-checked={on} accessibilityState={{ selected: on }} accessibilityLabel={`${n}, ${scoreName(n, card.par)}`} onPress={() => setV(n)} style={{ width: "31%", flexGrow: 1, minHeight: 82, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: on ? p.accent : p.surface }}>
              <Num size={36} color={on ? p.onAccent : p.ink}>{n}</Num>
              <T size={14} weight="600" color={on ? p.onAccent : p.muted}>{scoreName(n, card.par)}</T>
            </Pressable>
          );
        })}
      </View>
      <Row style={{ justifyContent: "space-between", marginTop: 12 }}>
        <T weight="600">Other score</T>
        <Row><IconButton tone="filled" name="minus" label="One fewer" disabled={!v || v <= 1} onPress={() => setV((v ?? card.par) - 1)} /><Num size={28 * Math.min(scale, 1)} style={{ minWidth: 40, textAlign: "center" }}>{v ?? "–"}</Num><IconButton tone="filled" name="plus" label="One more" disabled={(v ?? 0) >= 15} onPress={() => setV((v ?? card.par) + 1)} /></Row>
      </Row>
      <T weight="600" style={{ marginTop: 14, marginBottom: 8 }}>Putts, if you count them</T>
      <Track label="Putts" options={[[-1, "Skip"], [0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"]]} value={putts} onChange={setPutts} />
      <Button style={{ marginTop: 18 }} title={v ? `Save ${v}` : "Choose a score"} disabled={!v} onPress={async () => { await app.score(cell.pid, cell.hole, v, { putts: putts < 0 ? null : putts }); onClose(); }} />
      <Row style={{ marginTop: 10 }}>
        <Button flex={1} kind="alt" title="Not recorded" onPress={async () => { await app.score(cell.pid, cell.hole, null); onClose(); }} />
        <Button flex={1} kind="alt" title={`Picked up (${cap})`} onPress={async () => { await app.score(cell.pid, cell.hole, cap, { pickup: true }); onClose(); }} />
      </Row>
      {now?.history.length ? <View style={{ marginTop: 16 }}><T weight="600">Changes</T>{now.history.map((e) => <Small key={e.id}>{`${new Date(e.ts).toTimeString().slice(0, 5)}  ${e.strokes ?? "not recorded"}, ${e.kind.replace(/_/g, " ")}, ${e.editor}`}</Small>)}</View> : null}
    </>
  );
}

// NHR: scorecard screen
export function Scorecard({ onEnd, onGroup }: { onEnd: () => void; onGroup: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const r = app.round!;
  const order = playOrder(r.holes, r.start);
  const ph = playingHandicap(app.course, r.tee, app.settings.handicapIndex);
  const [cell, setCell] = useState<Cell | null>(null);
  const [ending, setEnding] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [said, setSaid] = useState("");
  const [readback, setReadback] = useState<{ pid: string; n: number; text: string } | null>(null);
  const cardOf = (n: number) => app.course.cards.find((c) => c.hole === n)!;
  const strokesOf = (pid: string, n: number) => app.cards.get(cellKey(pid, n))?.strokes ?? null;
  const scoresFor = (pid: string) => new Map(order.map((n) => [n, strokesOf(pid, n)] as [number, number | null]));
  const cards = order.map(cardOf);
  const sum = summarise(cards, scoresFor("p1"), ph);
  const match = r.format === "match" && r.players[1] ? matchState(cards, scoresFor("p1"), scoresFor(r.players[1].id), ph, ph) : null;
  const conflict = [...app.cards.entries()].find(([, c]) => c.conflict);
  const halves = [order.slice(0, 9), order.slice(9)].filter((h) => h.length);
  const toPar = !sum.holes ? "–" : sum.toPar === 0 ? "E" : `${sum.toPar > 0 ? "+" : "−"}${Math.abs(sum.toPar)}`;
  const many = r.players.length > 2;
  return (
    <Screen footer={<Button flex={1} kind="alt" title="End round" onPress={() => setEnding(true)} />}>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <View>
          <Num size={64} color={p.ink} label={`${toPar} to par`}>{toPar}</Num>
          <Small>{sum.holes ? `to par after ${sum.holes} ${sum.holes === 1 ? "hole" : "holes"}` : "No scores yet. Tap a hole to start."}</Small>
        </View>
        <View style={{ alignItems: "flex-end", flexShrink: 1, paddingLeft: 12 }}>
          <T weight="700" style={{ textAlign: "right" }}>{match ? (match.played ? (match.up === 0 ? "All square" : `${match.up > 0 ? "You" : r.players[1]!.name} ${Math.abs(match.up)} up`) : "Match play") : r.format === "stableford" ? `${sum.points} points` : sum.holes ? `${sum.gross} gross, ${sum.net} net` : "Stroke play"}</T>
          <Small style={{ textAlign: "right" }}>{`Playing handicap ${ph}`}</Small>
        </View>
      </Row>
      {conflict ? (
        <Card tone="warn">
          <T weight="700">Two scores for one hole</T>
          <Small>Both are kept until you choose.</Small>
          <Row style={{ marginTop: 10 }}>{conflict[1].history.filter((e) => conflict[1].conflict!.includes(e.id)).map((e) => <Button key={e.id} flex={1} kind="alt" title={`${e.strokes ?? "NR"} from ${e.editor}`} onPress={() => void app.resolve(e.playerId, e.hole, e.id)} />)}</Row>
        </Card>
      ) : null}
      {halves.map((half, k) => (
        <View key={k} style={{ backgroundColor: p.surface, borderRadius: radius.md, marginTop: 16, overflow: "hidden" }}>
          <Row gap={0} style={{ paddingHorizontal: 14, minHeight: 40, backgroundColor: p.surface2 }}>
            <Small style={{ width: 46 }}>Hole</Small><Small style={{ width: 38 }}>Par</Small><Small style={{ width: 38 }}>SI</Small>
            {r.players.map((pl) => <View key={pl.id} style={{ flex: 1, alignItems: "center" }}><T size={14} weight="700" numberOfLines={1}>{pl.name}</T></View>)}
          </Row>
          {half.map((n) => {
            const c = cardOf(n);
            return (
              <Row key={n} gap={0} style={{ paddingHorizontal: 14, minHeight: 52, borderBottomWidth: 1, borderBottomColor: p.bg }}>
                <View style={{ width: 46 }}><Num size={22} color={n === r.current ? p.accent : p.ink}>{n}</Num></View>
                <T style={{ width: 38 }} muted>{c.par}</T><T style={{ width: 38 }} muted>{c.strokeIndex}</T>
                {r.players.map((pl) => {
                  const x = app.cards.get(cellKey(pl.id, n));
                  return (
                    <Pressable key={pl.id} accessibilityRole="button" accessibilityLabel={`${pl.name}, hole ${n}, ${x == null ? "no score" : x.strokes ?? "not recorded"}`} onPress={() => setCell({ pid: pl.id, hole: n })} style={{ flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center" }}>
                      {x?.conflict ? <T weight="800" color={p.danger}>!</T> : x == null ? <View style={{ minWidth: many ? 38 : 64, height: 38, borderRadius: 19, backgroundColor: n === r.current ? p.accent : p.surface2, alignItems: "center", justifyContent: "center" }}><T size={15} weight="700" color={n === r.current ? p.onAccent : p.muted}>{many ? "+" : "Add"}</T></View> : x.strokes == null ? <T weight="700" muted>NR</T> : <Mark strokes={x.strokes} par={c.par} />}
                    </Pressable>
                  );
                })}
              </Row>
            );
          })}
          <Row gap={0} style={{ paddingHorizontal: 14, minHeight: 48 }}>
            <T weight="700" style={{ width: 46 }}>{half[0] === 1 ? "Out" : "In"}</T><T weight="700" style={{ width: 76 }}>{half.reduce((a, n) => a + cardOf(n).par, 0)}</T>
            {r.players.map((pl) => { const t = half.map((n) => strokesOf(pl.id, n)).filter((x): x is number => x != null); return <View key={pl.id} style={{ flex: 1, alignItems: "center" }}><Num size={22}>{t.length ? t.reduce((a, b) => a + b, 0) : "–"}</Num></View>; })}
          </Row>
        </View>
      ))}
      <Fold title="Type a score" summary={`For example "${r.players[1]?.name ?? "me"} lima" or "me five"`}>
        <Row>
          <TextInput accessibilityLabel="Score phrase" placeholder="me five" value={said} onChangeText={setSaid} placeholderTextColor={field.placeholderTextColor} style={[field.style, { flex: 1 }]} />
          <Button title="Check" onPress={() => {
            const res = parseScore(said, r.players);
            if (!res.ok) return app.flash(res.reason === "no_number" ? "No score in that. Try \"me five\"." : res.reason === "no_player" ? "No player by that name" : res.reason === "ambiguous" ? "More than one player matches" : "Scores run from 1 to 20");
            const who = r.players.find((x) => x.id === res.playerId)!;
            const text = PHRASES[app.settings.lang].readback(who.me ? "You" : who.name, res.strokes, r.current);
            setReadback({ pid: res.playerId, n: res.strokes, text });
            app.send({ type: "scoring", text, facts: [res.strokes, r.current] });
          }} />
        </Row>
      </Fold>
      {app.lobby.state.phase === "in" || app.lobby.state.phase === "waiting" ? null : <Button style={{ marginTop: 14 }} kind="alt" title="Score on several phones" label="Group round" onPress={onGroup} />}
      {app.camera ? <Button style={{ marginTop: 10 }} kind="alt" title="Read a paper card" label="Read scores from a photo of a paper scorecard" onPress={() => setPhoto(true)} /> : null}
      <CardPhoto open={photo} onClose={() => setPhoto(false)} />
      {sum.holes ? <Small style={{ marginTop: 12 }}>{`Adjusted gross ${sum.adjustedGross}. This is not an official handicap score.`}</Small> : null}
      <Sheet open={!!readback} onClose={() => setReadback(null)}>
        <H2>Is this right?</H2>
        <T size={20} style={{ marginVertical: 12 }}>{readback?.text}</T>
        <Row><Button flex={1} kind="alt" title="No" onPress={() => setReadback(null)} /><Button flex={1} title="Yes, save" onPress={async () => { if (readback) await app.score(readback.pid, r.current, readback.n, { source: "voice" }); setReadback(null); setSaid(""); }} /></Row>
      </Sheet>
      <Sheet open={ending} onClose={() => setEnding(false)}>
        <H2>End this round?</H2>
        <T muted style={{ marginVertical: 12 }}>{sum.holes < order.length ? `${order.length - sum.holes} holes have no score. They stay not recorded, never zero.` : "Every hole has a score."}</T>
        <Row><Button flex={1} kind="alt" title="Keep playing" onPress={() => setEnding(false)} /><Button flex={1} title="End round" onPress={async () => { setEnding(false); await app.endRound(); onEnd(); }} /></Row>
      </Sheet>
      <ScoreSheet cell={cell} onClose={() => setCell(null)} />
    </Screen>
  );
}
