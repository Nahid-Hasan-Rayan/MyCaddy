// NHR - Nahid Hasan Rayan
// Leaders.tsx: the running board for a group on one phone: places, tokens won, and one tap to share the result
import React from "react";
import { View } from "react-native";
import { useApp } from "../state";
import { Button, H1, H3, Num, Row, Screen, Small, T, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { playOrder } from "../core/course";
import { cellKey } from "../core/round";
import { parText, playTokens, resultText, standings } from "../core/leaders";

// NHR: the board and the tokens, worked out from the scorecard each time, so a corrected score is right here too
export function useBoard() {
  const app = useApp();
  const r = app.round;
  if (!r) return null;
  const order = playOrder(r.holes, r.start);
  const strokes = (id: string, h: number) => app.cards.get(cellKey(id, h))?.strokes ?? null;
  const rows = standings(r.players, order, (h) => app.course.cards.find((c) => c.hole === h)?.par ?? 4, strokes);
  const tokens = playTokens(r.players, order, strokes);
  return { rows, tokens, share: () => void app.shareText(resultText(app.course.pack.name, rows, tokens)) };
}

// NHR: the board itself, used on its own page and after the round
export function Board({ b }: { b: NonNullable<ReturnType<typeof useBoard>> }) {
  const { p } = useLook();
  return (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 14 }}>
      {b.rows.map((r, i) => (
        <View key={r.id} accessible accessibilityLabel={`${r.place == null ? "No scores yet" : `${r.tied ? "Tied " : ""}${r.place}`}, ${r.name}, ${r.holes ? `${r.strokes} strokes, ${parText(r.toPar)} after ${r.holes}` : ""}, ${r.tokens} tokens`} style={{ flexDirection: "row", alignItems: "center", minHeight: 68, borderTopWidth: i ? 1 : 0, borderTopColor: p.bg, gap: 10 }}>
          <Num size={24} color={r.place === 1 ? p.accent : p.muted} style={{ width: 40 }}>{r.place == null ? "–" : `${r.tied ? "T" : ""}${r.place}`}</Num>
          <View style={{ flex: 1 }}><T weight="700" numberOfLines={1}>{r.name}</T><Small>{r.holes ? `${r.strokes} after ${r.holes} ${r.holes === 1 ? "hole" : "holes"}` : "No scores yet"}</Small></View>
          <View style={{ alignItems: "center", minWidth: 58 }}><Num size={24}>{r.tokens}</Num><Small>{r.tokens === 1 ? "token" : "tokens"}</Small></View>
          <Num size={32} style={{ minWidth: 54, textAlign: "right" }}>{r.holes ? parText(r.toPar) : "–"}</Num>
        </View>
      ))}
    </View>
  );
}

// NHR: leaders screen
export function Leaders() {
  const app = useApp();
  const b = useBoard();
  if (!b) return null;
  const last = b.tokens.holes.slice(-4).reverse();
  const name = (id: string) => app.round!.players.find((x) => x.id === id)?.name ?? "";
  return (
    <Screen footer={<Button flex={1} kind="alt" title="Share the result" onPress={b.share} />}>
      <H1>Leaderboard</H1>
      <T muted>{b.tokens.carried ? `The next hole is worth ${b.tokens.carried + 1} tokens.` : "Every hole is worth one token."}</T>
      <Board b={b} />
      {last.length ? <H3>Last holes</H3> : null}
      {last.map((h) => <Row key={h.hole} style={{ justifyContent: "space-between", minHeight: 40 }}><T>{`Hole ${h.hole}`}</T><T weight="600">{h.winner ? `${name(h.winner)}, ${h.worth} ${h.worth === 1 ? "token" : "tokens"}` : "Tied, carried over"}</T></Row>)}
      <Small style={{ marginTop: 14 }}>The lowest score alone wins the hole. A tie carries its token to the next one. A hole counts once everyone has a score. Tokens are points, not money.</Small>
    </Screen>
  );
}
