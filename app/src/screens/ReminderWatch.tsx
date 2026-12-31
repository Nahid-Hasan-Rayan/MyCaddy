// NHR - Nahid Hasan Rayan
// ReminderWatch.tsx: carries out reminders: sets them, says them when they are due, and hands them to the phone for when the app is closed
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useApp } from "../state";
import { useVoiceHandlers } from "../voiceHub";
import { dueLine, dueNow, LATE_MS, listLine, MOST, setLine, type Reminder } from "../core/reminders";
import { numbersIn } from "../engine";

// NHR: the phone's own alarm comes this much later, so an open app speaks first and takes it away
const PHONE_LATER_MS = 4000;
// NHR: a sentence being said is not cut off by a reminder, but it is not waited for longer than this
const PATIENCE_MS = 15_000;

// NHR: reminder watch; shows nothing itself
export function ReminderWatch() {
  const app = useApp();
  const s = app.settings, ms = s.lang === "ms", list = s.reminders;
  const hole = app.round && !app.round.ended ? app.round.current : null;
  const latest = useRef({ app, list, hole, lang: s.lang });
  latest.current = { app, list, hole, lang: s.lang };

  // NHR: the phone always knows exactly this list; during the demo the golfer's own list is put away, so the phone's is left alone
  const title = (x: Reminder) => (x.kind === "timer" ? (ms ? "Masa tamat" : "Time's up") : x.kind === "alarm" ? (ms ? "Penggera" : "Alarm") : ms ? "Peringatan" : "Reminder");
  const key = list.map((x) => `${x.id}${x.at}`).join();
  useEffect(() => {
    if (!app.ready || app.tour !== null) return;
    app.remind?.sync(list.flatMap((x) => (x.at === null ? [] : [{ id: x.id, at: x.at + PHONE_LATER_MS, title: title(x), text: x.what || (ms ? "Anda minta saya ingatkan sekarang." : "You asked me to remind you now.") }])));
  }, [key, app.ready, app.tour, s.lang]);

  // NHR: once a second, only while something is waited for and the app is on the screen
  useEffect(() => {
    if (!app.ready || !list.length) return;
    const look = () => {
      const { app: a, list: l, hole: h, lang } = latest.current;
      if (AppState.currentState !== "active") return;
      const now = Date.now();
      const due = dueNow(l, now, h)[0];
      if (!due) return;
      if (a.talking.get() && (due.at === null || now - due.at < PATIENCE_MS)) return;
      latest.current.list = l.filter((x) => x.id !== due.id);
      void a.update((o) => ({ reminders: o.reminders.filter((x) => x.id !== due.id) }));
      const text = dueLine(due, lang, due.at !== null && now - due.at > LATE_MS);
      a.haptic();
      a.raise({ title: title(due), text, calm: true }, text, numbersIn(text));
    };
    const id = setInterval(look, 1000);
    const sub = AppState.addEventListener("change", look);
    look();
    return () => (clearInterval(id), sub.remove());
  }, [app.ready, key, hole, list.length > 0]);

  useVoiceHandlers({
    remind: async (c) => {
      const now = Date.now(), lang = s.lang;
      if (c.ask.act === "list") return listLine(list, now, lang);
      if (c.ask.act === "cancel") {
        const { which, kind } = c.ask;
        const mine = list.filter((x) => !kind || x.kind === kind);
        if (!mine.length) return ms ? "Tiada apa-apa untuk dibatalkan." : "There's nothing to cancel.";
        const gone = new Set((which === "all" ? mine : mine.slice(-1)).map((x) => x.id));
        await app.update((o) => ({ reminders: o.reminders.filter((x) => !gone.has(x.id)) }));
        return gone.size > 1 ? (ms ? "Baik. Semuanya dibatalkan." : "Okay. All of them are cancelled.") : ms ? "Baik. Sudah dibatalkan." : "Okay. It's cancelled.";
      }
      if (list.length >= MOST) return ms ? "Senarai sudah penuh. Batalkan satu dahulu." : "The list is full. Cancel one first.";
      const x: Reminder = { id: `r${now.toString(36)}`, kind: c.ask.kind, what: c.ask.what, ...c.ask.when };
      await app.update((o) => ({ reminders: [...o.reminders, x] }));
      const line = setLine(x, now, lang, c.span === false ? "clock" : "span");
      app.flash(`${title(x)}${x.what ? `: ${x.what}` : ""}`);
      // NHR: asked for only now, when the golfer knows what it is for; the reminder is set whatever the answer is
      if (x.at !== null && app.remind && !app.remind.allowed()) void app.remind.ask().then((ok) => {
        if (!ok) app.flash(ms ? "Pemberitahuan dimatikan, jadi saya ingatkan semasa aplikasi dibuka sahaja." : "Notifications are off, so I can only remind you while the app is open.");
      });
      return line;
    },
  }, 0);
  return null;
}
