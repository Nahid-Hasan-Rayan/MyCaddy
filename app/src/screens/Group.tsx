// NHR - Nahid Hasan Rayan
// Group.tsx: play together on several phones: the lobby board, a private group by code, and an open group that strangers can ask to join
import React, { useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../state";
import { useLobbyBoard } from "../lobby";
import { Badge, Button, Field, H1, H3, Item, Num, Row, Sheet, Small, T, Toggle, Track, useField, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { TEE_IN, about, boardLines, explain, isFull, parseInvite, reaching, shownOnBoard, showCode, teeOffAt } from "../core/lobby";
import { groupName, shownName } from "../core/settings";
import { sampleBoard } from "../core/demoData";
import { TAGS, type BoardEntry, type Listing, type Tag } from "../../../contracts/src";

// NHR: group page
export type GroupPage = "find" | "start";

// NHR: group sheet
export function Group(props: { page: GroupPage | null; onPage: (p: GroupPage) => void; onClose: () => void }) {
  // NHR: nothing is built until the sheet is opened
  return props.page ? <GroupBody {...props} page={props.page} /> : null;
}

function Note({ children }: { children: string }) {
  const { p } = useLook();
  return <View style={{ marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: p.surface2 }}><T weight="600">{children}</T></View>;
}

function GroupBody({ page, onPage, onClose }: { page: GroupPage; onPage: (p: GroupPage) => void; onClose: () => void }) {
  const app = useApp();
  const st = app.lobby.state;
  const out = st.phase === "idle" || st.phase === "denied" || st.phase === "expired" || st.phase === "failed";
  const problem = explain(st);
  return (
    <Sheet page open onClose={onClose}>
      <H1>Play together</H1>
      {problem ? <Note>{problem}</Note> : null}
      {reaching(st) ? (
        <>
          <Note>{st.role === "organiser" ? "Starting your group" : "Asking to join"}</Note>
          <Small style={{ marginTop: 10 }}>The group server sleeps when nobody is playing, so the first time can take about a minute. You can close this and carry on. It keeps trying.</Small>
          <Button style={{ marginTop: 14 }} kind="alt" title="Cancel" onPress={() => void app.lobby.leave()} />
        </>
      ) : out ? (
        <>
          <View style={{ marginTop: 14 }}><Track label="Group page" options={[["find", "Lobby"], ["start", "Start or join"]]} value={page} onChange={onPage} /></View>
          {page === "find" ? <Lobby onStart={() => onPage("start")} /> : <Begin />}
        </>
      ) : <Inside />}
    </Sheet>
  );
}

// NHR: one switch, and a name if there is none yet, shown wherever a golfer is about to share for the first time
function Share() {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  // NHR: decided once, so the box does not vanish while the golfer is typing
  const [nameless] = useState(shownName(s) === "You");
  return (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 14 }}>
      {nameless ? <View style={{ paddingTop: 14 }}><Field label="Your name in the group" placeholder="Your name or nickname" maxLength={24} value={s.identity.useAlias ? s.identity.alias : s.identity.real} onCommit={(t) => void app.update({ identity: { ...s.identity, [s.identity.useAlias ? "alias" : "real"]: t.trim() } })} /></View> : null}
      <Toggle last label="Share my name and scores with the group" hint="Only through the group server, kept in memory and deleted within 24 hours. Never your location." value={s.consent.lobby} onChange={(v) => void app.update({ consent: { ...s.consent, lobby: v } })} />
    </View>
  );
}

// NHR: groups this golfer does not want to see again, until the app is closed
const hidden = new Set<string>();

function Lobby({ onStart }: { onStart: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const s = app.settings;
  const sample = useMemo(() => (s.demoData || app.demo.simulated ? sampleBoard(Date.now()) : null), [s.demoData, app.demo.simulated]);
  const b = useLobbyBoard(true, app.board, sample);
  const [picked, setPicked] = useState<BoardEntry | null>(null);
  // NHR: kept from the start, so the switch stays in place after it is turned on
  const [ask] = useState(!s.consent.lobby || shownName(s) === "You");
  const [, redraw] = useState(0);
  if (b.kind === "loading") return <><T muted style={{ marginTop: 18 }}>{b.slow ? "Waking the group server. This can take a minute." : "Looking for groups"}</T><Button style={{ marginTop: 14 }} kind="alt" title="Start your own instead" onPress={onStart} /></>;
  if (b.kind === "failed") return <><Note>The lobby can't be reached. Check your signal. Your round and scores work without it.</Note><Button style={{ marginTop: 12 }} kind="alt" title="Try again" onPress={b.again} /></>;
  const open = b.board.open.filter((e) => !hidden.has(e.ref));
  const line = boardLines(b.board.playing, b.board.ready, open.length);
  const now = Date.now();
  if (picked) return (
    <>
      <H3>{`Ask to join ${picked.host}'s group?`}</H3>
      <T muted>{about(picked, now)}</T>
      <Small style={{ marginTop: 10 }}>{`${picked.host} sees the name "${groupName(s)}" and decides. If they say yes, you share one scorecard.`}</Small>
      <Small style={{ marginTop: 6 }}>You may be meeting someone new. Meet at the starter's desk, and leave the group at any time.</Small>
      {ask ? <Share /> : null}
      <Row style={{ marginTop: 16 }}>
        <Button flex={1} kind="alt" title="Back" onPress={() => setPicked(null)} />
        <Button flex={1.4} title="Ask to join" disabled={!s.consent.lobby} onPress={() => { if (b.sample && app.tour === null) { setPicked(null); app.flash("This is a sample group, so nobody was asked"); } else void app.lobby.ask(picked.ref, groupName(s)); }} />
      </Row>
    </>
  );
  return (
    <>
      <Row gap={18} style={{ marginTop: 18, alignItems: "flex-end" }}>
        <View><Num size={48} color={p.accent}>{b.board.playing}</Num><Small>playing now</Small></View>
        <View style={{ flex: 1 }}><T weight="700">{line.looking}</T><Small>{b.board.ready ? `${b.board.ready} getting ready` : "At this course, using MyCaddy together"}</Small></View>
        {b.sample ? <Badge text="Sample" tone="gold" /> : null}
      </Row>
      {open.map((e) => (
        <View key={e.ref} style={{ backgroundColor: p.surface, borderRadius: radius.md, padding: 14, marginTop: 12 }}>
          <Row style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}><T weight="700" size={19}>{e.host}</T><Small>{about(e, now)}</Small>{e.here ? null : <Small>The organiser is offline, so an answer may take a while.</Small>}</View>
            <View style={{ alignItems: "flex-end" }}><Num size={26}>{e.spots}</Num><Small>{e.spots === 1 ? "place left" : "places left"}</Small></View>
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Button flex={1} title="Ask to join" label={`Ask to join ${e.host}'s group`} onPress={() => setPicked(e)} />
            <Button kind="ghost" title="Hide" label={`Hide ${e.host}'s group`} onPress={() => { hidden.add(e.ref); redraw((n) => n + 1); }} />
          </Row>
        </View>
      ))}
      <Button style={{ marginTop: 14 }} kind={open.length ? "alt" : "primary"} title={open.length ? "Open your own group" : "Open a group and find players"} onPress={onStart} />
      <Small style={{ marginTop: 10 }}>Only groups that chose to be here are named. The counts are groups connected through MyCaddy, not everyone on the course.</Small>
    </>
  );
}

const DEFAULTS = { size: 4 as Listing["size"], wait: 0 as (typeof TEE_IN)[number], tag: "relaxed" as Tag };

// NHR: what goes on the board; everything is a choice from a list, so nothing personal can be typed into it by mistake
function useListing(taken: number) {
  const app = useApp();
  const known = app.round && !app.round.ended ? app.round.players.filter((x) => !x.me && !x.id.startsWith("lobby-")).length : 0;
  const [size, setSize] = useState(DEFAULTS.size);
  const [guests, setGuests] = useState(Math.min(2, known));
  const [wait, setWait] = useState(DEFAULTS.wait);
  const [tag, setTag] = useState(DEFAULTS.tag);
  const room = Math.max(0, size - guests - taken);
  const listing = (): Listing => ({ course: app.course.pack.id, teeOff: teeOffAt(wait, Date.now()), size, guests, tag });
  const form = (
    <>
      <Item label="Group size"><Track label="Group size" options={[[2, "2"], [3, "3"], [4, "4"]]} value={size} onChange={setSize} /></Item>
      <Item label="With you, but without a phone in the group"><Track label="Players without a phone" options={[[0, "0"], [1, "1"], [2, "2"]]} value={guests} onChange={setGuests} /></Item>
      <Item label="Tee off"><Track label="Tee off" options={[[0, "Now"], [30, "30 min"], [60, "1 hour"], [120, "2 hours"]]} value={wait} onChange={setWait} /></Item>
      <Item last label="What kind of round?"><Track label="Kind of round" options={TAGS.map((t) => [t, { relaxed: "Relaxed", steady: "Steady", learning: "Learning", quick: "Quick" }[t]] as [Tag, string])} value={tag} onChange={setTag} /></Item>
    </>
  );
  return { form, listing, room };
}

function Begin() {
  const app = useApp();
  const { p } = useLook();
  const field = useField();
  const s = app.settings;
  const [code, setCode] = useState("");
  const [open, setOpen] = useState(false);
  const [adult, setAdult] = useState(false);
  const l = useListing(1);
  const name = groupName(s);
  const ok = s.consent.lobby;
  const start = (listing: Listing | null) => void app.lobby.create(name, s.mode === "competition" ? "competition" : "play", app.round && !app.round.ended ? app.round.holes : 18, app.course.pack.id, listing);
  return (
    <>
      <Share />
      <H3>Start a group</H3>
      <Track label="Who can join" options={[["code", "Friends, by code"], ["open", "Open to others"]]} value={open ? "open" : "code"} onChange={(v) => setOpen(v === "open")} />
      {open ? (
        <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 12 }}>
          {l.form}
          <Toggle last label="I am 18 or over" hint={`Golfers using MyCaddy will see "${shownOnBoard(name)}", the time and the places left. They ask, and you decide.`} value={adult} onChange={setAdult} />
        </View>
      ) : <Small style={{ marginTop: 8 }}>Up to four phones share one scorecard. You send the code, and let each person in.</Small>}
      <Button style={{ marginTop: 14 }} title={open ? (l.room ? `Open with ${l.room} ${l.room === 1 ? "place" : "places"}` : "No places left to offer") : "Start with a code"} disabled={!ok || (open && (!adult || !l.room))} onPress={() => start(open ? l.listing() : null)} />
      {!ok ? <Small style={{ marginTop: 6 }}>Switch on sharing above first. It is off until you agree.</Small> : open && !adult ? <Small style={{ marginTop: 6 }}>Switch on "I am 18 or over" to open a group to strangers.</Small> : null}
      <H3>Join friends</H3>
      <TextInput accessibilityLabel="Group code or invite link" autoCapitalize="characters" placeholder="Code, for example ABC 234" placeholderTextColor={field.placeholderTextColor} value={code} onChangeText={setCode} style={field.style} />
      <Button style={{ marginTop: 10 }} kind="alt" title="Join" disabled={!ok || !parseInvite(code)} onPress={() => { const c = parseInvite(code); if (c) void app.lobby.join(c, name); }} />
      {code && !parseInvite(code) ? <Small style={{ marginTop: 6 }}>Codes are six letters and numbers, without 0, O, 1 or I.</Small> : null}
    </>
  );
}

// NHR: the organiser's switch between private and open while the group is already going
function OnBoard() {
  const app = useApp();
  const { p } = useLook();
  const L = app.lobby;
  const st = L.state;
  const [edit, setEdit] = useState(false);
  const [adult, setAdult] = useState(false);
  const l = useListing(st.members.length);
  const g = st.listing;
  if (g) return (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, padding: 14, marginTop: 14 }}>
      <Row><View style={{ flex: 1 }}><T weight="700">{st.spots ? `In the lobby, ${st.spots} ${st.spots === 1 ? "place" : "places"} left` : "Group is full"}</T><Small>{st.spots ? `${g.teeOff === null ? "Ready now" : `Tee off ${new Date(g.teeOff).toTimeString().slice(0, 5)}`}. Keep MyCaddy open, so you see who asks.` : "Hidden from the lobby until someone leaves."}</Small></View><Button kind="alt" title="Take off" label="Take the group off the lobby" onPress={() => L.open(null)} /></Row>
    </View>
  );
  if (isFull(st)) return null;
  if (!edit) return <Button style={{ marginTop: 12 }} kind="alt" title="Look for more players" onPress={() => setEdit(true)} />;
  return (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, paddingBottom: 14, marginTop: 14 }}>
      {l.form}
      <Toggle last label="I am 18 or over" hint={`Golfers using MyCaddy will see "${shownOnBoard(st.myName)}", the time and the places left.`} value={adult} onChange={setAdult} />
      <Row><Button flex={1} kind="alt" title="Cancel" onPress={() => setEdit(false)} /><Button flex={1.4} title={l.room ? "Put it in the lobby" : "No places left"} disabled={!adult || !l.room} onPress={() => { L.open(l.listing()); setEdit(false); }} /></Row>
    </View>
  );
}

function Inside() {
  const app = useApp();
  const { p } = useLook();
  const L = app.lobby;
  const st = L.state;
  const [out, setOut] = useState<string | null>(null);
  const boss = st.role === "organiser";
  const dot = (state: string) => (state === "online" ? p.accent : state === "away" ? p.sand : p.muted);
  const link = st.link === "online" ? "Connected" : st.link === "connecting" ? "Connecting. A sleeping server takes about a minute to wake." : "Offline. Scores are kept here.";
  return (
    <>
      <Row style={{ justifyContent: "space-between", marginTop: 10 }}><Badge text={boss ? "Organiser" : "Player"} /><Small style={{ flexShrink: 1, textAlign: "right" }}>{link}</Small></Row>
      {st.phase === "waiting" ? <Note>Waiting for the organiser. They see your name and choose to let you in.</Note> : null}
      {st.requests.length ? <H3>Asking to join</H3> : null}
      {st.requests.map((r) => (
        <Row key={r.playerId} style={{ minHeight: 60, justifyContent: "space-between" }}>
          <T weight="600" style={{ flex: 1 }}>{r.name}</T>
          <Button title="Let in" label={`Let ${r.name} in`} disabled={isFull(st)} onPress={() => L.approve(r.playerId, true)} />
          <Button kind="ghost" title="No" label={`Turn ${r.name} away`} onPress={() => L.approve(r.playerId, false)} />
        </Row>
      ))}
      {st.members.length ? <H3>{`Players, ${st.members.length} of 4`}</H3> : null}
      {st.members.map((m) => (
        <View key={m.id}>
          <Row style={{ minHeight: 52 }} gap={12}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: dot(m.state) }} />
            <T weight="600" style={{ flex: 1 }}>{m.id === st.myId ? `${m.name} (you)` : m.name}</T>
            <Small>{m.state}</Small>
            {boss && m.id !== st.myId ? <Button kind="ghost" title="Remove" label={`Remove ${m.name}`} onPress={() => setOut(m.id)} /> : null}
          </Row>
          {out === m.id ? <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: p.surface2, marginBottom: 8 }}><Small>{`${m.name} leaves the group and can't come back to it. Scores already on the card stay.`}</Small><Row style={{ marginTop: 10 }}><Button flex={1} kind="alt" title="Keep" onPress={() => setOut(null)} /><Button flex={1} kind="danger" title="Remove" label={`Yes, remove ${m.name}`} onPress={() => { L.remove(m.id); setOut(null); }} /></Row></View> : null}
        </View>
      ))}
      {st.phase === "in" && !(app.round && !app.round.ended) ? <Small style={{ marginTop: 8 }}>Close this and tap Tee off when you are ready. Scores that arrive before then are kept.</Small> : null}
      {boss && st.phase === "in" ? <OnBoard /> : null}
      {st.code && st.phase === "in" ? (
        <View style={{ marginTop: 14, padding: 16, borderRadius: radius.md, backgroundColor: p.surface, alignItems: "center" }}>
          <Small>Code for friends</Small>
          <T size={36} weight="800" style={{ letterSpacing: 4 }}>{showCode(st.code)}</T>
          {boss && L.invite ? <Button style={{ marginTop: 8, alignSelf: "stretch" }} kind="alt" title="Invite by WhatsApp or SMS" onPress={() => void app.shareText(L.invite!)} /> : null}
        </View>
      ) : null}
      {boss && st.phase === "in" ? (
        <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: 14, marginTop: 12 }}>
          <Toggle last label="Lock to Competition" hint="Every phone shows distances only, no advice" value={st.lock === "competition"} onChange={(v) => L.lock(v)} />
        </View>
      ) : st.lock === "competition" ? <Small style={{ marginTop: 10 }}>The organiser locked this round to Competition.</Small> : null}
      <Button style={{ marginTop: 18 }} kind="ghost" title={st.phase === "waiting" ? "Stop waiting" : "Leave the group"} onPress={() => void L.leave()} />
      <Small style={{ marginTop: 6 }}>Leaving frees your place, and keeps every score on this phone.</Small>
    </>
  );
}

