// NHR - Nahid Hasan Rayan
// VoiceGlobal.tsx: voice commands that belong to the whole app: tabs, modes, quiet, safety, speech speed, ending a round
import { lockedMode } from "../core/lobby";
import type { Tab } from "../core/dialog";
import { useApp } from "../state";
import { RETRY, useVoiceHandlers, useVoiceHub } from "../voiceHub";

const TAB_WORD: Record<Tab, [string, string]> = { play: ["Play", "Main"], improve: ["Improve", "Tingkatkan"], caddy: ["Caddy", "Kedi"], me: ["Settings", "Tetapan"] };
const VIEW_WORD: Record<string, [string, string]> = { hole: ["The hole", "Lubang"], scorecard: ["Scorecard", "Kad skor"], bag: ["Your bag", "Beg anda"], practice: ["Practice", "Latihan"], tees: ["Best club off each tee", "Kayu terbaik dari tee"], recall: ["Recall questions", "Soalan ingatan"], plan: ["Shot plan", "Pelan pukulan"] };

// NHR: registers the app-wide handlers at the lowest priority, so a screen that can answer always does first
export function VoiceGlobal({ setTab, openSafety, openVoiceSetup }: { setTab: (t: Tab) => void; openSafety: () => void; openVoiceSetup: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const s = app.settings;
  const ms = s.lang === "ms";
  const inRound = !!app.round && !app.round.ended;
  const locked = !!app.round?.handicapRound || lockedMode(app.lobby.state) === "competition";
  const roundFirst = ms ? "Mulakan pusingan dahulu, di tab Main." : "Start a round first, on the Play tab.";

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
      return (c.view ? VIEW_WORD[c.view] : TAB_WORD[c.tab])![ms ? 1 : 0] + ".";
    },
    open: (c) => {
      if (c.what === "safety") return (openSafety(), ms ? "Pusat keselamatan." : "Safety centre.");
      if (c.what === "guide") return (app.setGuide(true), ms ? "Panduan demo kelas." : "Classroom demo guide.");
      if (c.what === "voice") return (openVoiceSetup(), ms ? "Tetapan ID suara." : "Voice ID setup.");
      setTab("play");
      return RETRY;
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
      return c.rate === "slower" ? (ms ? "Saya cakap lebih perlahan." : "Speaking slower.") : c.rate === "faster" ? (ms ? "Lebih cepat." : "Speaking faster.") : ms ? "Kelajuan biasa." : "Normal speed.";
    },
    safety: (c) => {
      if (c.event === "flash") return app.sawFlash();
      if (c.event === "thunder") return app.heardThunder();
      if (c.event === "siren") return app.sirenSounded();
      if (c.event === "clear") return (app.allClear(), ms ? "Semua jelas. Bermain boleh diteruskan." : "All clear noted. Play can resume when the club says so.");
      if (c.event === "unwell") {
        const text = ms ? "Berhenti bermain. Duduk di tempat teduh dan minum air. Hubungi 999 jika keliru atau pengsan." : "Stop play. Sit in the shade, sip water and cool your neck and arms. Call 999 or 112 if there is confusion, slurred speech or collapse.";
        app.raise({ title: "Stop and cool down", text }, text);
        return text;
      }
      openSafety();
      return ms ? "Membuka keselamatan. Tekan Hubungi 999 jika perlu bantuan sekarang." : "Opening safety. Tap Call 999 if you need help now.";
    },
    endRound: async () => {
      if (!inRound) return ms ? "Tiada pusingan dimulakan." : "There is no round going.";
      await app.endRound();
      setTab("play");
      return ms ? "Pusingan tamat. Ringkasan ada di tab Main." : "Round ended. Your debrief is on the Play tab.";
    },
    score: () => onHole(),
    club: () => onHole(),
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
