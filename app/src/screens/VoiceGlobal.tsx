// NHR - Nahid Hasan Rayan
// VoiceGlobal.tsx: voice commands that belong to the whole app: tabs, modes, quiet, safety, speech speed, ending a round
import { lockedMode, sayBoard } from "../core/lobby";
import type { Tab } from "../core/dialog";
import { cellKey } from "../core/round";
import { holeLength, playOrder } from "../core/course";
import { show } from "../core/settings";
import { spokenScroll } from "../ui/spokenScroll";
import { useApp } from "../state";
import { lesson, steadiest } from "../core/lesson";
import { playingHandicap } from "../core/course";
import { spellCode } from "../core/spokenGroup";
import { playTokens, sayLeaders, standings } from "../core/leaders";
import { sampleBoard } from "../core/demoData";
import { groupName } from "../core/settings";
import { RETRY, useVoiceHandlers, useVoiceHub } from "../voiceHub";
import { spanText } from "../core/plainAsk";

const TAB_WORD: Record<Tab, [string, string]> = { play: ["Play", "Main"], improve: ["Improve", "Tingkatkan"], caddy: ["Caddy", "Kedi"], me: ["Settings", "Tetapan"] };
const VIEW_WORD: Record<string, [string, string]> = { lab: ["Shot Lab", "Makmal pukulan"], hole: ["The hole", "Lubang"], scorecard: ["Scorecard", "Kad skor"], rounds: ["Your rounds", "Pusingan anda"], bag: ["Your bag", "Beg anda"], practice: ["Practice", "Latihan"], tees: ["Best club off each tee", "Kayu terbaik dari tee"], recall: ["Recall questions", "Soalan ingatan"], plan: ["Rehearse a hole", "Cuba satu lubang"] };

// NHR: registers the app-wide handlers at the lowest priority, so a screen that can answer always does first
export function VoiceGlobal({ setTab, openSafety, openVoiceSetup, openMemory, openName, closeTop }: { setTab: (t: Tab) => void; openSafety: () => void; openVoiceSetup: () => void; openMemory: () => void; openName: () => void; closeTop: () => boolean }) {
  const app = useApp();
  const hub = useVoiceHub();
  const s = app.settings;
  const ms = s.lang === "ms";
  const inRound = !!app.round && !app.round.ended;
  const locked = !!app.round?.handicapRound || lockedMode(app.lobby.state) === "competition";
  const roundFirst = ms ? "Mulakan pusingan dahulu, di tab Main." : "Start a round first, on the Play tab.";

  // NHR: the golfer's own statistics are advice in Competition, so they wait until after the round
  const quietGame = inRound && (locked || s.mode === "competition");
  const onlyScores = ms ? "Dalam Pertandingan saya hanya bercakap tentang skor, jarak dan Peraturan." : "In Competition I stick to your score, distances and the Rules. Ask me again after the round.";

  // NHR: commands that need the hole screen: open it, then ask the conversation to try again
  const onHole = () => {
    if (!inRound) return roundFirst;
    setTab("play");
    hub.requestView("play", "hole");
    return RETRY;
  };

  useVoiceHandlers({
    go: (c) => {
      if (c.tab === "play" && c.view === "scorecard" && !inRound) return roundFirst;
      setTab(c.tab);
      if (c.view) hub.requestView(c.tab, c.view);
      // NHR: Rule 4.3a; saying only the name of a locked page would be puzzling
      if (app.simLocked && (c.view === "lab" || c.view === "plan")) return ms ? "Simulasi dikunci semasa pusingan, kerana Peraturan tidak membenarkannya. Ia dibuka semula selepas pusingan tamat." : "The simulator is locked during a round, because the Rules don't allow it. It opens again when the round ends.";
      return (c.view ? VIEW_WORD[c.view] : TAB_WORD[c.tab])![ms ? 1 : 0] + ".";
    },
    open: (c) => {
      if (c.what === "safety") return (openSafety(), ms ? "Pusat keselamatan." : "Safety centre.");
      if (c.what === "guide") return (app.setGuide(true), ms ? "Mod demo." : "Demo mode.");
      if (c.what === "voice") return (openVoiceSetup(), ms ? "Tetapan ID suara." : "Voice ID setup.");
      if (c.what === "name") return (openName(), ms ? "Kata nama saya beberapa kali." : "Say my name a few times.");
      if (c.what === "memory") return (openMemory(), ms ? "Ini yang saya ingat." : "Here is what I remember.");
      setTab(c.what === "terms" || c.what === "privacy" ? "me" : "play");
      return RETRY;
    },
    startRound: async (c) => {
      const t = new Date();
      await app.startRound({ tee: s.tee, holes: c.holes, start: c.start, format: "stroke", handicapRound: c.handicapRound, teeTime: t.toTimeString().slice(0, 5), others: c.others });
      setTab("play");
      hub.requestView("play", "hole");
      const who = c.others.length ? (ms ? ` dengan ${c.others.join(", ")}` : ` with ${c.others.join(" and ")}`) : "";
      return ms ? `Pusingan ${c.holes} lubang dimulakan${who}, dari tee ${s.tee}. Selamat bermain.` : `${c.holes} holes${who}, from the ${s.tee} tees. ${c.handicapRound ? "It counts for your handicap, so distances only. " : ""}Play well.`;
    },
    set: async (c) => {
      const patch = c.change.patch(s);
      // NHR: access to notifications can only be given by hand, on the phone's own screen
      if (patch.notices) {
        if (!app.missed.available) return ms ? "Salinan aplikasi ini tidak boleh melihat panggilan atau mesej." : "This copy of the app can't see calls or messages.";
        await app.update(patch);
        if (app.missed.granted()) return ms ? "Saya akan catat panggilan dan mesej semasa anda bermain." : "I'll note calls and messages while you play.";
        app.missed.openSettings();
        return ms ? "Hidupkan MyCaddy dalam senarai di skrin." : "Switch MyCaddy on in the list on the screen. Only your finger can do that.";
      }
      if (locked && patch.mode && patch.mode !== "competition") return ms ? "Pusingan ini dikunci kepada Pertandingan." : "This round is locked to Competition.";
      if (c.change.demoData !== undefined) await app.setDemoData(c.change.demoData);
      else await app.update(patch);
      return c.change.say[(patch.lang ?? s.lang) === "ms" ? 1 : 0];
    },
    tally: (c) => {
      if (!app.round) return roundFirst;
      if (c.hole) {
        const x = app.cards.get(cellKey("p1", c.hole))?.strokes;
        return x == null ? (ms ? `Belum ada skor untuk lubang ${c.hole}.` : `No score on hole ${c.hole} yet.`) : ms ? `Anda ada ${x} di lubang ${c.hole}.` : `You have ${x} on hole ${c.hole}.`;
      }
      let strokes = 0, par = 0, n = 0;
      for (const h of playOrder(app.round.holes, app.round.start)) {
        const x = app.cards.get(cellKey("p1", h))?.strokes;
        if (x == null) continue;
        strokes += x;
        par += app.course.cards.find((k) => k.hole === h)?.par ?? 4;
        n++;
      }
      if (!n) return ms ? "Belum ada skor. Beritahu saya bila selesai lubang ini." : "No scores yet. Tell me when you finish the hole.";
      const d = strokes - par;
      const word = d === 0 ? (ms ? "sama dengan par" : "level par") : ms ? `${Math.abs(d)} ${d > 0 ? "lebih" : "bawah"} par` : `${Math.abs(d)} ${d > 0 ? "over" : "under"} par`;
      return ms ? `${strokes} pukulan selepas ${n} lubang, ${word}.` : `${strokes} after ${n} ${n === 1 ? "hole" : "holes"}, ${word}.`;
    },
    holesLeft: () => {
      if (!inRound) return roundFirst;
      const o = playOrder(app.round!.holes, app.round!.start);
      const left = o.length - o.indexOf(app.round!.current);
      return ms ? `${left} lubang lagi, termasuk yang ini.` : left === 1 ? "This is the last hole." : `${left} holes to go, with this one.`;
    },
    myHandicap: () => {
      const h = s.handicapIndex;
      const n = playingHandicap(app.course, app.round?.tee ?? s.tee, h);
      return ms ? `Indeks anda ${h}. Di padang ini anda dapat ${n} pukulan.` : `Your index is ${h}. On this course you get ${n} strokes.`;
    },
    myClub: (c) => {
      if (quietGame) return onlyScores;
      const m = app.models.find((x) => x.club === c.club);
      if (!m) return ms ? "Kayu yang mana?" : "Which club?";
      const d = show(m.mean, s.units), u = ms ? (s.units === "yd" ? "ela" : "meter") : s.units === "yd" ? "yards" : "metres";
      return m.count
        ? ms ? `${m.club} anda purata ${d} ${u}, daripada ${m.count} pukulan.` : `Your ${m.club} averages ${d} ${u}, from ${m.count} ${m.count === 1 ? "shot" : "shots"}.`
        : ms ? `Anda beritahu saya ${d} ${u} untuk ${m.club}. Rekod beberapa pukulan supaya saya tahu yang sebenar.` : `You told me ${d} ${u} for the ${m.club}. Log a few shots and I'll know the real number.`;
    },
    bestClub: () => {
      if (quietGame) return onlyScores;
      const m = steadiest(app.models);
      return m ? (ms ? `${m.club} anda yang paling tetap.` : `Your ${m.club} is the steadiest.`) : ms ? "Saya perlu sekurang-kurangnya lima pukulan dengan satu kayu dahulu." : "I need at least five shots with a club first.";
    },
    lesson: () => {
      if (quietGame) return onlyScores;
      return lesson(app.data.shots, s)?.text ?? (ms ? "Belum cukup pukulan untuk saya nampak corak. Rekod lima atau lebih dengan satu kayu." : "I don't see a pattern yet. Log five or more shots with a club, and I'll tell you what I find.");
    },
    where: () => {
      if (!inRound) return ms ? 'Tiada pusingan sekarang. Kata "mula pusingan" bila sedia.' : 'You are not in a round. Say "start a round" when you are ready.';
      const r = app.round!;
      const k = app.course.cards.find((x) => x.hole === r.current);
      const len = holeLength(app.course.pack.holes.find((x) => x.n === r.current)!, r.tee);
      // NHR: the length on the scorecard is a distance, so a round where devices are banned does not hear it
      const long = len && s.distanceAllowed ? (ms ? `, ${show(len, s.units)} ${s.units === "yd" ? "ela" : "meter"} pada kad` : `, ${show(len, s.units)} ${s.units === "yd" ? "yards" : "metres"} on the card`) : "";
      return ms ? `Lubang ${r.current}, par ${k?.par ?? 4}, indeks ${k?.strokeIndex ?? r.current}${long}.` : `Hole ${r.current}, par ${k?.par ?? 4}, stroke index ${k?.strokeIndex ?? r.current}${long}.`;
    },
    scroll: (c) => (spokenScroll(c.to) ? null : ms ? "Itu sahaja di halaman ini." : "That's as far as this page goes."),
    close: () => {
      if (app.alert) return (app.dismiss(), null);
      const was = closeTop();
      if (app.guide) return (app.setGuide(false), null);
      if (was || hub.open || app.tour !== null) return null;
      setTab("play");
      return null;
    },
    export: () => (setTab("me"), void app.exportAll(), ms ? "Pilih di mana hendak simpan salinan anda." : "Choose where to save your copy."),
    wipe: () => {
      setTab("me");
      return ms ? "Untuk keselamatan, padam semua perlu ditekan dengan tangan. Butangnya di bawah Data anda." : "To be safe, deleting everything needs your finger, not just a voice. The button is under Your data.";
    },
    quiet: () => (app.setQuiet(true), ms ? "Baik, saya senyap. Amaran keselamatan masih berbunyi." : "Okay, I'll be quiet. Safety alerts still sound."),
    resume: () => (app.setQuiet(false), ms ? "Saya bercakap semula." : "I'm talking again."),
    mode: (c) => {
      if (locked && c.mode !== "competition") return ms ? "Pusingan ini dikunci kepada Pertandingan." : "This round is locked to Competition, so advice stays off.";
      void app.update({ mode: c.mode });
      return c.mode === "competition" ? (ms ? "Mod Pertandingan. Jarak sahaja, tiada nasihat." : "Competition mode. Distances only, no advice.") : ms ? `Mod ${c.mode}.` : `${c.mode[0]!.toUpperCase()}${c.mode.slice(1)} mode.`;
    },
    talk: (c) => {
      void app.update({ talk: c.level });
      return c.level === "brief" ? (ms ? "Saya akan ringkas." : "I'll keep it brief.") : c.level === "full" ? (ms ? "Jawapan penuh." : "Full answers.") : c.level === "silent" ? (ms ? "Saya bercakap bila ditanya sahaja." : "I'll speak only when asked.") : ms ? "Automatik." : "Automatic, from how busy you are.";
    },
    speech: (c) => {
      const r = c.rate === "normal" ? 1 : Math.max(0.6, Math.min(1.4, s.voice.rate + (c.rate === "slower" ? -0.15 : 0.15)));
      void app.update({ voice: { ...s.voice, rate: Math.round(r * 100) / 100 } });
      if (c.again) return c.again;
      return c.rate === "slower" ? (ms ? "Saya cakap lebih perlahan." : "Speaking slower.") : c.rate === "faster" ? (ms ? "Lebih cepat." : "Speaking faster.") : ms ? "Kelajuan biasa." : "Normal speed.";
    },
    voice: (c) => {
      if (c.to === "calm") return ms ? "Inilah suara saya." : "This is my own calm voice.";
      return ms ? 'Saya hanya ada satu suara, supaya ia tidak bertukar-tukar. Kata "lebih perlahan" atau "lebih cepat" jika mahu.' : "I have one voice, so it never changes on you. I can speak slower or faster, or in Malay.";
    },
    safety: (c) => {
      if (c.event === "flash") return app.sawFlash();
      if (c.event === "thunder") return app.heardThunder();
      if (c.event === "siren") return app.sirenSounded();
      if (c.event === "fine") return app.watch.fine().text;
      if (c.event === "real") return app.watch.real().text;
      if (c.event === "clear") return (app.allClear(), ms ? "Semua jelas. Bermain boleh diteruskan." : "All clear noted. Play can resume when the club says so.");
      if (c.event === "unwell") {
        const text = ms ? "Berhenti bermain. Duduk di tempat teduh dan minum air. Hubungi 999 jika keliru atau pengsan." : "Stop now. Sit in the shade, sip water and cool your neck and arms. Call 999 or 112 if there is confusion, slurred speech or collapse.";
        app.raise({ title: "Stop and cool down", text }, text);
        return text;
      }
      openSafety();
      return ms ? "Membuka keselamatan. Tekan Hubungi 999 jika perlu bantuan sekarang." : "Opening safety. Tap Call 999 if you need help now.";
    },
    elapsed: () => {
      if (!app.round || app.round.ended) return ms ? "Tiada pusingan dimulakan." : "There is no round going.";
      const x = spanText((Date.now() - app.round.startedAt) / 60_000, ms ? "ms" : "en");
      return ms ? `Anda sudah bermain ${x.text}. Sekarang lubang ${app.round.current}.` : `You've been playing for ${x.text}. You're on hole ${app.round.current}.`;
    },
    target: () => {
      const holes = app.round && !app.round.ended ? playOrder(app.round.holes, app.round.start) : app.course.cards.map((k) => k.hole);
      const par = holes.reduce((a, h) => a + (app.course.cards.find((k) => k.hole === h)?.par ?? 4), 0), idx = app.settings.handicapIndex;
      const aim = Math.round(par + (idx * holes.length) / 18);
      return ms ? `Par untuk ${holes.length} lubang ialah ${par}. Dengan indeks ${idx}, sasaran yang baik ialah lebih kurang ${aim}.` : `Par for ${holes.length} holes is ${par}. With your index of ${idx}, about ${aim} is a good target.`;
    },
    drank: () => {
      const n = app.watch.drink();
      return n === null ? (ms ? "Bagus." : "Good.") : ms ? `Bagus. Saya ingatkan lagi dalam ${n} minit.` : `Good. I'll remind you again in ${n} minutes.`;
    },
    endRound: async () => {
      if (!inRound) return ms ? "Tiada pusingan dimulakan." : "There is no round going.";
      await app.endRound();
      setTab("play");
      return ms ? "Pusingan tamat. Ringkasan ada di tab Main." : "Round ended. Your debrief is on the Play tab.";
    },
    putts: async (c) => {
      if (!inRound) return roundFirst;
      // NHR: putts said on the way to the next tee belong to the hole just scored
      const o = playOrder(app.round!.holes, app.round!.start);
      const here = app.round!.current, before = o[o.indexOf(here) - 1];
      const h = app.cards.get(cellKey("p1", here))?.strokes == null && before && app.cards.get(cellKey("p1", before))?.strokes != null && app.cards.get(cellKey("p1", before))?.putts == null ? before : here;
      const strokes = app.cards.get(cellKey("p1", h))?.strokes;
      if (strokes == null) return ms ? "Beritahu skor lubang ini dahulu." : "Tell me your score for this hole first.";
      if (c.n >= strokes) return ms ? "Putt tidak boleh sebanyak skor." : "Putts can't be as many as the score.";
      await app.score("p1", h, strokes, { putts: c.n, source: "voice" });
      return ms ? `${c.n} putt disimpan untuk lubang ${h}.` : `${c.n} ${c.n === 1 ? "putt" : "putts"} saved on hole ${h}.`;
    },
    group: async (c) => {
      const L = app.lobby;
      const st = L.state;
      const inside = st.phase === "in" || st.phase === "waiting";
      const boss = st.phase === "in" && st.role === "organiser";
      const only = ms ? "Hanya penganjur boleh buat itu." : "Only the organiser can do that.";
      if (c.act === "find") {
        const b = s.demoData || app.demo.simulated ? sampleBoard(Date.now()) : await app.board();
        if (!b) return ms ? "Lobi tidak dapat dihubungi sekarang." : "I can't reach the lobby right now.";
        return (s.demoData || app.demo.simulated ? "This is a sample. " : "") + sayBoard(b, ms);
      }
      if (c.act === "ask") {
        if (inside) return ms ? "Anda sudah dalam kumpulan. Keluar dahulu." : "You're already in a group. Leave it first.";
        const b = app.tour !== null ? sampleBoard(Date.now()) : s.demoData || app.demo.simulated ? null : await app.board();
        if (!b) return ms ? "Lobi tidak dapat dihubungi sekarang." : "I can't reach the lobby right now.";
        const hits = b.open.filter((e) => e.host.toLowerCase().startsWith(c.name.toLowerCase()));
        // NHR: two organisers with one name, or none, is never a guess about whom to ask
        if (hits.length !== 1) return hits.length ? (ms ? "Ada lebih daripada satu. Pilih di skrin." : "There's more than one by that name. Pick it on the screen.") : ms ? "Tiada kumpulan dengan nama itu." : "I can't see a group by that name.";
        if (!s.consent.lobby) await app.update({ consent: { ...s.consent, lobby: true } });
        void L.ask(hits[0]!.ref, groupName(s));
        return ms ? "Meminta masuk. Penganjur akan benarkan anda." : "Asking to join. The organiser will let you in.";
      }
      if (c.act === "open") {
        if (!c.agreed) return ms ? "Saya perlu persetujuan anda dahulu." : "I need your yes first.";
        if (inside && !boss) return only;
        const guests = inRound ? app.round!.players.filter((x) => !x.me && !x.id.startsWith("lobby-")).length : 0;
        if (guests + Math.max(1, st.members.length) >= 4) return ms ? "Kumpulan anda sudah penuh." : "Your group is already full.";
        const listing = { course: app.course.pack.id, teeOff: null, size: 4 as const, guests, tag: null };
        if (!s.consent.lobby) await app.update({ consent: { ...s.consent, lobby: true } });
        if (boss) L.open(listing);
        else void L.create(groupName(s), s.mode === "competition" ? "competition" : "play", app.round && !app.round.ended ? app.round.holes : 18, app.course.pack.id, listing);
        return ms ? "Kumpulan anda di lobi. Saya beritahu jika ada yang mahu masuk." : "Your group is in the lobby. I'll tell you when someone asks to join.";
      }
      const none = ms ? 'Anda tiada dalam kumpulan. Kata "mula kumpulan".' : 'You are not in a group. Say "start a group".';
      if ((c.act === "start" || c.act === "join") && inside) return ms ? "Anda sudah dalam kumpulan. Keluar dahulu." : "You're already in a group. Leave it first.";
      if (c.act === "start" || c.act === "join") {
        if (!s.consent.lobby) {
          if (!c.agreed) return ms ? "Saya perlu persetujuan anda dahulu." : "I need your yes first.";
          await app.update({ consent: { ...s.consent, lobby: true } });
        }
        if (c.act === "join") return (void L.join(c.code, groupName(s)), ms ? "Meminta masuk. Penganjur akan benarkan anda." : "Asking to join. The organiser will let you in.");
        void L.create(groupName(s), s.mode === "competition" ? "competition" : "play", app.round && !app.round.ended ? app.round.holes : 18, app.course.pack.id);
        return ms ? 'Memulakan kumpulan. Kata "kod kumpulan" sebentar lagi.' : 'Starting a group. In a moment, say "what is the group code".';
      }
      if (!inside) return none;
      if (c.act === "leave") return (await L.leave(), ms ? "Anda sudah keluar. Skor kekal di sini." : "You have left the group. Your scores are still here.");
      if (c.act === "code") return st.code ? (ms ? `Kod kumpulan ialah ${spellCode(st.code)}.` : `The group code is ${spellCode(st.code)}.`) : ms ? "Kod belum sedia." : "The code isn't ready yet.";
      if (c.act === "who") {
        const names = (l: { name: string }[]) => l.map((x) => x.name).join(", ");
        const here = st.members.filter((m) => m.id !== st.myId);
        const ask = boss && st.requests.length ? (ms ? ` ${names(st.requests)} mahu masuk. Kata "benarkan" dan namanya.` : ` Asking to join: ${names(st.requests)}. Say "let in" and the name.`) : "";
        return (here.length ? (ms ? `Dalam kumpulan: ${names(here)}.` : `In your group: ${names(here)}.`) : ms ? "Hanya anda setakat ini." : "Only you so far.") + ask;
      }
      if (!boss) return only;
      if (c.act === "close") return (L.open(null), ms ? "Kumpulan anda tidak lagi di lobi." : "Your group is off the lobby.");
      if (c.act === "invite") {
        if (!L.invite) return ms ? "Kod belum sedia." : "The code isn't ready yet.";
        void app.shareText(L.invite);
        return ms ? "Pilih siapa untuk dijemput." : "Pick who to invite.";
      }
      if (c.act === "lock" || c.act === "unlock") {
        L.lock(c.act === "lock");
        return c.act === "lock" ? (ms ? "Semua telefon dikunci kepada Pertandingan." : "Every phone is locked to Competition.") : ms ? "Kunci dibuka." : "Unlocked.";
      }
      if (c.act !== "let" && c.act !== "deny") return none;
      // NHR: the player is checked again by id, since the request may have gone while the caddy was talking
      if (!st.requests.some((r) => r.playerId === c.playerId)) return ms ? "Permintaan itu sudah tiada." : "That request has gone.";
      L.approve(c.playerId, c.act === "let");
      return c.act === "let" ? (ms ? `${c.name} sudah masuk.` : `${c.name} is in.`) : ms ? `${c.name} ditolak.` : `${c.name} was turned away.`;
    },
    score: () => onHole(),
    unscore: async (c) => {
      if (!inRound) return roundFirst;
      await app.score(c.playerId, c.hole, c.back, { source: "voice" });
      const name = c.name === "Anda" || c.name === "You" ? "" : ` ${ms ? "untuk" : "for"} ${c.name}`;
      app.flash(ms ? `Dibuang dari lubang ${c.hole}` : `Taken off hole ${c.hole}`);
      return c.back === null ? (ms ? `Dibuang. Lubang ${c.hole} kosong semula${name}.` : `Taken off. Hole ${c.hole} is empty again${name}.`) : ms ? `Dikembalikan. ${c.back}${name} di lubang ${c.hole}.` : `Put back to ${c.back}${name} on hole ${c.hole}.`;
    },
    club: () => onHole(),
    holePlan: () => onHole(),
    leaders: () => {
      if (!app.round) return roundFirst;
      setTab("play");
      const o = playOrder(app.round.holes, app.round.start);
      const strokes = (id: string, h: number) => app.cards.get(cellKey(id, h))?.strokes ?? null;
      return sayLeaders(standings(app.round.players, o, (h) => app.course.cards.find((k) => k.hole === h)?.par ?? 4, strokes), playTokens(app.round.players, o, strokes), s.lang);
    },
    // NHR: every score is one stored event of its own, so a stop in the middle loses nothing that was saved
    scores: async (c) => {
      if (!inRound) return roundFirst;
      const h = c.hole ?? app.round!.current;
      for (const x of c.list) await app.score(x.playerId, h, x.strokes, { source: "voice" });
      const line = c.list.map((x) => `${x.name} ${x.strokes}`).join(", ");
      app.flash(ms ? `Disimpan untuk lubang ${h}` : `Saved for hole ${h}`);
      return ms ? `Disimpan. ${line}.` : `Saved. ${line}.`;
    },
    distance: () => onHole(),
    hazards: () => onHole(),
    layup: () => onHole(),
    why: () => onHole(),
    hole: () => onHole(),
    holeN: () => onHole(),
    pin: () => onHole(),
    logShot: () => onHole(),
    ballHere: () => onHole(),
    walk: () => onHole(),
  }, 0);
  return null;
}
