// NHR - Nahid Hasan Rayan
// CardPhoto.tsx: a photo of a paper scorecard becomes scores: frame the boxes, check what was read, then save; nothing is saved unseen
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Modal, PanResponder, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import Svg, { Line, Polygon } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { decode } from "jpeg-js";
import { useApp } from "../state";
import { Button, H2, IconButton, Item, Num, Row, Small, T, Toggle, Track, useLook, Credit } from "../ui/kit";
import { radius } from "../ui/theme";
import { playOrder } from "../core/course";
import { cellKey } from "../core/round";
import { CardNet, picture, project, quadOk, readBoxes, toFound, toGrey, type CardModel, type Found, type Quad } from "../core/cardRead";
import type { Photo } from "../ports";

let net: CardNet | null = null;
const reader = () => (net ??= new CardNet(require("../brain/card.json") as CardModel));

// NHR: one corner that a finger can move; it is drawn above the finger's place on the photo, and is easy to catch
function Corner({ x, y, onMove, label }: { x: number; y: number; onMove: (dx: number, dy: number, done: boolean) => void; label: string }) {
  const { p } = useLook();
  const now = useRef(onMove);
  now.current = onMove;
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => now.current(g.dx, g.dy, false),
    onPanResponderRelease: (_e, g) => now.current(g.dx, g.dy, true),
    onPanResponderTerminate: (_e, g) => now.current(g.dx, g.dy, true),
  }), []);
  return (
    <View {...pan.panHandlers} accessible accessibilityLabel={label} style={{ position: "absolute", left: x - 28, top: y - 28, width: 56, height: 56, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 3, borderColor: "#ffffff", backgroundColor: p.accent }} />
    </View>
  );
}

const NAMES = ["Top left corner", "Top right corner", "Bottom right corner", "Bottom left corner"];

// NHR: card photo sheet
export function CardPhoto(props: { open: boolean; onClose: () => void }) {
  return props.open ? <Body {...props} /> : null;
}

function Body({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const { top, bottom } = useSafeAreaInsets();
  const win = useWindowDimensions();
  const r = app.round!;
  const order = playOrder(r.holes, r.start);
  // NHR: a player in a group sends only their own scores, so only their own can be read in; the organiser keeps the card for all
  const own = app.lobby.state.phase === "in" && app.lobby.state.role === "player";
  const able = r.players.filter((x) => !own || !x.id.startsWith("lobby-"));
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [half, setHalf] = useState<0 | 1>(0);
  const [who, setWho] = useState<string[]>([able[0]!.id]);
  const [down, setDown] = useState(false);
  const [quad, setQuad] = useState<Quad | null>(null);
  const [found, setFound] = useState<Found[] | null>(null);
  const [at, setAt] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const from = useRef<Quad | null>(null);
  // NHR: the page stays still while a corner is being moved
  const [moving, setMoving] = useState(false);
  const kept = useRef<Photo | null>(null);
  kept.current = photo;
  // NHR: the photo is deleted when this screen closes, whatever happened
  useEffect(() => () => kept.current?.done(), []);

  const holes = [order.slice(0, 9), order.slice(9)][half]!.map((n) => ({ n, par: app.course.cards.find((c) => c.hole === n)?.par ?? 4 }));
  const players = able.filter((x) => who.includes(x.id));
  const cols = down ? players.length : holes.length, rows = down ? holes.length : players.length;
  const scale = photo ? Math.min((win.width - 24) / photo.width, (win.height * 0.46) / photo.height) : 1;

  // NHR: a first guess in the middle of the photo, as wide as the boxes usually are
  useEffect(() => {
    if (!photo) return;
    const w = photo.width, h = photo.height;
    const wide = down ? Math.min(0.8, 0.14 * cols) : 0.84, tall = down ? 0.8 : Math.min(0.7, (0.84 * w * rows) / cols / h);
    const x0 = ((1 - wide) / 2) * w, x1 = w - x0, y0 = ((1 - tall) / 2) * h, y1 = h - y0;
    setQuad([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]);
  }, [photo?.uri, down, cols, rows]);

  const get = async (how: "take" | "pick") => {
    setNote("");
    setBusy(true);
    const x = await app.camera?.[how]().catch(() => "failed" as const);
    setBusy(false);
    if (x === "denied") return setNote("The camera is not allowed. Choose a photo instead, or allow it in the phone's settings.");
    if (x === "failed") return setNote("That photo could not be opened. Try another one.");
    if (!x) return;
    photo?.done();
    setPhoto(x);
  };

  const read = async () => {
    if (!photo || !quad) return;
    if (!quadOk(quad, cols, rows)) return setNote("The corners cross, or the boxes are too small. Take the photo closer, and put one dot on each corner.");
    setNote("");
    setBusy(true);
    try {
      // NHR: the screen shows that it is reading before the work begins
      await new Promise((f) => setTimeout(f, 60));
      const pad = 24;
      const x0 = Math.max(0, Math.floor(Math.min(...quad.map((c) => c.x)) - pad)), y0 = Math.max(0, Math.floor(Math.min(...quad.map((c) => c.y)) - pad));
      const x1 = Math.min(photo.width, Math.ceil(Math.max(...quad.map((c) => c.x)) + pad)), y1 = Math.min(photo.height, Math.ceil(Math.max(...quad.map((c) => c.y)) + pad));
      const img = decode(await photo.jpeg({ originX: x0, originY: y0, width: x1 - x0, height: y1 - y0 }), { useTArray: true, maxMemoryUsageInMB: 256 });
      const k = img.width / (x1 - x0);
      const q = quad.map((c) => ({ x: (c.x - x0) * k, y: (c.y - y0) * k })) as Quad;
      const list = toFound(readBoxes(toGrey(img.data, img.width, img.height), q, cols, rows, reader()), holes, players.map((x) => x.id), down);
      setFound(list);
      setAt(Math.max(0, list.findIndex((f) => f.look)));
    } catch {
      setNote("That photo could not be read. Try again in better light.");
    } finally {
      setBusy(false);
    }
  };

  const put = (strokes: number | null) => {
    if (!found) return;
    const next = found.map((f, i) => (i === at ? { ...f, strokes, look: false } : f));
    setFound(next);
    const more = next.findIndex((f, i) => f.look && i > at);
    setAt(more >= 0 ? more : next.some((f) => f.look) ? next.findIndex((f) => f.look) : at);
  };
  const left = found?.filter((f) => f.look).length ?? 0;
  const had = (f: Found) => app.cards.get(cellKey(f.playerId, f.hole))?.strokes ?? null;
  const fresh = found?.filter((f) => f.strokes != null && had(f) !== f.strokes) ?? [];
  const over = fresh.filter((f) => had(f) != null).length;

  const save = async () => {
    setBusy(true);
    for (const f of fresh) {
      const was = app.cards.get(cellKey(f.playerId, f.hole))?.putts ?? null;
      await app.score(f.playerId, f.hole, f.strokes, { source: "photo", putts: was != null && was < f.strokes! ? was : null });
    }
    setBusy(false);
    app.flash(`${fresh.length} ${fresh.length === 1 ? "score" : "scores"} saved from the photo`);
    if (half === 0 && order.length > 9) {
      setFound(null);
      setHalf(1);
    } else onClose();
  };

  const sel = found?.[at];
  const lines = quad ? (() => {
    const f = project(quad.map((c) => ({ x: c.x * scale, y: c.y * scale })) as Quad);
    return [...Array.from({ length: cols + 1 }, (_, i) => [f(i / cols, 0), f(i / cols, 1)] as const), ...Array.from({ length: rows + 1 }, (_, i) => [f(0, i / rows), f(1, i / rows)] as const)];
  })() : [];

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: top }}>
        <Row style={{ paddingHorizontal: 18, minHeight: 60, justifyContent: "space-between" }}>
          <H2>{found ? "Check the scores" : "Read a paper card"}</H2>
          <IconButton name="close" label="Close" onPress={onClose} />
        </Row>
        {found && sel ? (
          <>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 18 }}>
              <T muted>{left ? `Check ${left} ${left === 1 ? "box" : "boxes"} marked in red. Tap any box to change it.` : "Compare the totals with the card, then save."}</T>
              {players.map((pl) => {
                const mine = found.map((f, i) => ({ f, i })).filter((x) => x.f.playerId === pl.id);
                const total = mine.reduce((a, x) => a + (x.f.strokes ?? 0), 0);
                return (
                  <View key={pl.id} style={{ marginTop: 16 }}>
                    <Row style={{ justifyContent: "space-between" }}><T weight="700">{pl.name}</T><T weight="700">{`Total ${total}`}</T></Row>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                      {mine.map(({ f, i }) => (
                        <Pressable key={f.hole} accessibilityRole="button" accessibilityLabel={`${pl.name}, hole ${f.hole}, ${f.strokes ?? "empty"}${f.look ? ", please check" : ""}`} onPress={() => setAt(i)} style={{ width: "18.5%", alignItems: "center", paddingVertical: 6, borderRadius: radius.sm, backgroundColor: p.surface, borderWidth: 2, borderColor: i === at ? p.accent : f.look ? p.danger : p.surface }}>
                          <Small>{`${f.hole}`}</Small>
                          <Image accessibilityIgnoresInvertColors source={{ uri: picture(f.seen) }} style={{ width: 34, height: 34, borderRadius: 4 }} />
                          <Num size={26} color={f.look ? p.danger : p.ink}>{f.strokes ?? "–"}</Num>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })}
              {note ? <Small color={p.danger}>{note}</Small> : null}
              <Credit line />
            </ScrollView>
            <View style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12 + bottom, backgroundColor: p.surface }}>
              <Row gap={12}>
                <Image source={{ uri: picture(sel.seen) }} style={{ width: 64, height: 64, borderRadius: 8 }} />
                <View style={{ flex: 1 }}><T weight="700">{`Hole ${sel.hole}, par ${sel.par}`}</T><Small>{`${players.find((x) => x.id === sel.playerId)?.name ?? ""}${had(sel) != null ? `, already ${had(sel)} on the card` : ""}`}</Small></View>
              </Row>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Set ${n}`} onPress={() => put(n)} style={{ width: "15%", minHeight: 48, flexGrow: 1, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: sel.strokes === n ? p.accent : p.surface2 }}><Num size={22} color={sel.strokes === n ? p.onAccent : p.ink}>{n}</Num></Pressable>)}
                <Pressable accessibilityRole="button" accessibilityLabel="Leave empty" onPress={() => put(null)} style={{ width: "15%", minHeight: 48, flexGrow: 1, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: p.surface2 }}><T size={14} weight="700">Empty</T></Pressable>
              </View>
              {over ? <Small style={{ marginTop: 8 }}>{`${over} of these ${over === 1 ? "replaces a score" : "replace scores"} already on the card. The old value stays in its history.`}</Small> : null}
              <Row style={{ marginTop: 10 }}>
                <Button flex={1} kind="alt" title="Back" onPress={() => setFound(null)} />
                <Button flex={1.6} busy={busy} disabled={!!left || !fresh.length} title={left ? `${left} to check` : fresh.length ? `Save ${fresh.length}` : "Nothing new"} onPress={() => void save()} />
              </Row>
            </View>
          </>
        ) : (
          <>
            <ScrollView scrollEnabled={!moving} contentContainerStyle={{ paddingHorizontal: photo ? 12 : 18, paddingBottom: 18 }}>
              {photo && quad ? (
                <>
                  <Small style={{ paddingHorizontal: 6 }}>Put the four dots on the corners of the score boxes only. Leave out the par row and the totals.</Small>
                  <View style={{ alignSelf: "center", marginTop: 10, width: photo.width * scale, height: photo.height * scale }}>
                    <Image source={{ uri: photo.uri }} style={{ width: photo.width * scale, height: photo.height * scale, borderRadius: 6 }} />
                    <Svg pointerEvents="none" style={{ position: "absolute", left: 0, top: 0 }} width={photo.width * scale} height={photo.height * scale}>
                      <Polygon points={quad.map((c) => `${c.x * scale},${c.y * scale}`).join(" ")} fill={p.accent} fillOpacity={0.12} />
                      {lines.map(([a, b], i) => <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={p.accent} strokeWidth={1.5} />)}
                    </Svg>
                    {quad.map((c, i) => (
                      <Corner key={i} label={NAMES[i]!} x={c.x * scale} y={c.y * scale} onMove={(dx, dy, done) => {
                        from.current ??= quad;
                        if (moving === done) setMoving(!done);
                        const s = from.current[i]!;
                        const to = { x: Math.max(0, Math.min(photo.width, s.x + dx / scale)), y: Math.max(0, Math.min(photo.height, s.y + dy / scale)) };
                        setQuad((q) => q!.map((o, k) => (k === i ? to : o)) as Quad);
                        if (done) from.current = null;
                      }} />
                    ))}
                  </View>
                </>
              ) : (
                <>
                  <T muted>Lay the card flat in good light, and fill the photo with it. The app reads the handwriting on your phone, and you check every score before it is saved.</T>
                  <Small style={{ marginTop: 8 }}>The photo is never sent anywhere, and the app's copy is deleted when you close this.</Small>
                </>
              )}
              {note ? <Small color={p.danger} style={{ marginTop: 10 }}>{note}</Small> : null}
              <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 14 }}>
                {order.length > 9 ? <Item label="Which holes?"><Track label="Holes" options={[[0, `${order[0]} to ${order[8]}`], [1, `${order[9]} to ${order[17]}`]]} value={half} onChange={setHalf} /></Item> : null}
                {able.length > 1 ? <Item label="Whose scores are in the frame?" hint={down ? "In the order of the columns, from the left" : "In the order of the rows, from the top"}>{able.map((x) => <Toggle key={x.id} last label={x.name} value={who.includes(x.id)} onChange={(v) => setWho((l) => (v ? [...l, x.id] : l.length > 1 ? l.filter((k) => k !== x.id) : l))} />)}</Item> : null}
                <Item last label="How is the card printed?"><Track label="Card layout" options={[["across", "Holes across"], ["down", "Holes down"]]} value={down ? "down" : "across"} onChange={(v) => setDown(v === "down")} /></Item>
              </View>
              <Credit line />
            </ScrollView>
            <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 + bottom }}>
              {photo ? <Button busy={busy} title="Read the scores" onPress={() => void read()} /> : null}
              <Row style={{ marginTop: photo ? 10 : 0 }}>
                <Button flex={1} kind={photo ? "alt" : "primary"} busy={busy && !photo} title={photo ? "New photo" : "Take a photo"} onPress={() => void get("take")} />
                <Button flex={1} kind="alt" title="Choose a photo" onPress={() => void get("pick")} />
              </Row>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
