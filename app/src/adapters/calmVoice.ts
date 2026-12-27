// NHR - Nahid Hasan Rayan
// calmVoice.ts: plays the caddy's one voice, in English and Malay, from sound files on the phone; nothing is fetched and nothing is sent
import { Asset } from "expo-asset";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { ownLike, planSpoken, planVoice, type VoiceIndex, type VoiceLang } from "../core/voicePack";
import { playingNow } from "./ears";

const FILES = 4;
const START_MS = 2500;

interface Pack {
  index: VoiceIndex;
  file: File | null;
}

// NHR: joins the pieces of a reply into one small file and plays it; it is the only voice the app has
export class CalmVoice {
  private packs: Partial<Record<VoiceLang, Pack>> = {};
  private player: AudioPlayer | null = null;
  private turn = 0;
  private file = 0;
  private ready = false;
  private uri = "";
  private plain = true;

  private pack(lang: VoiceLang): Pack {
    return (this.packs[lang] ??= { index: (lang === "ms" ? require("../voice/calm-ms.json") : require("../voice/calm.json")) as VoiceIndex, file: null });
  }

  // NHR: Malay has fewer pieces; an answer that exists only in English is said in English, by the same voice
  private best(text: string, lang: VoiceLang): VoiceLang {
    return lang === "ms" && !planVoice(text, this.pack("ms").index, "ms") && planVoice(text, this.pack("en").index) ? "en" : lang;
  }

  // NHR: a sound file is copied out of the app once, the first time its language is needed
  private async open(lang: VoiceLang): Promise<File> {
    const pack = this.pack(lang);
    if (pack.file?.exists) return pack.file;
    const a = Asset.fromModule(lang === "ms" ? require("../../assets/voice/calm-ms.bin") : require("../../assets/voice/calm.bin"));
    await a.downloadAsync();
    if (!a.localUri) throw new Error("voice file missing");
    if (!this.ready) await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "duckOthers" });
    this.ready = true;
    return (pack.file = new File(a.localUri));
  }

  // NHR: get the file ready ahead of the first reply
  prepare(lang: VoiceLang): void {
    void this.open(lang).catch(() => {});
  }

  // NHR: how much these recordings themselves sound like "stop" and like the name, from 0 to 99
  like(text: string, lang: VoiceLang): [number, number] | null {
    const l = this.best(text, lang);
    return ownLike(text, this.pack(l).index, l);
  }

  // NHR: play a reply; done is always called, also when nothing could be played, and then the words are on the screen
  async say(text: string, lang: VoiceLang, rate: number, done: () => void): Promise<void> {
    const mine = ++this.turn;
    try {
      const l = this.best(text, lang);
      const { index } = this.pack(l);
      const { plan } = planSpoken(text, index, l);
      if (!plan.length) return done();
      const pack = await this.open(l);
      const from = pack.open();
      const parts: Uint8Array[] = [];
      try {
        for (const k of plan) {
          const [at, size] = index[k]!;
          from.offset = at;
          parts.push(from.readBytes(size));
        }
      } finally {
        from.close();
      }
      if (mine !== this.turn) return done();
      const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      parts.reduce((o, p) => (all.set(p, o), o + p.length), 0);
      const out = new File(Paths.cache, `caddy-${(this.file = (this.file + 1) % FILES)}.aac`);
      if (out.exists) out.delete();
      out.create();
      out.write(all);
      this.silence();
      const player = (this.player = createAudioPlayer({ uri: out.uri }, { updateInterval: 250 }));
      this.uri = out.uri;
      this.plain = rate === 1;
      if (!this.plain) {
        player.shouldCorrectPitch = true;
        player.setPlaybackRate(rate);
      }
      let started = false;
      player.addListener("playbackStatusUpdate", (s) => {
        started ||= s.didJustFinish || s.currentTime > 0;
        if (!s.didJustFinish) return;
        if (mine === this.turn) playingNow("");
        done();
      });
      setTimeout(() => {
        if (started || mine !== this.turn) return;
        this.stop();
        done();
      }, START_MS);
      // NHR: the ears are told which sound is played, so they can take it out of the microphone
      playingNow(this.plain ? out.uri : "");
      player.play();
    } catch {
      done();
    }
  }

  // NHR: hold the sentence where it is, because the golfer may have called; false when nothing is being played
  pause(): boolean {
    if (!this.player?.playing) return false;
    playingNow("");
    this.player.pause();
    return true;
  }

  // NHR: go on from the same place
  resume(): void {
    if (!this.player) return;
    const p = this.player;
    // NHR: half a second is said again, so the sentence still makes sense
    const back = Math.max(0, p.currentTime - 0.5);
    const go = () => {
      if (p !== this.player) return;
      playingNow(this.plain ? this.uri : "");
      p.play();
    };
    void p.seekTo(back).then(go, go);
  }

  // NHR: remove() alone only takes the player off a list, and the sound plays on to its end; it has to be paused first
  private silence(): void {
    const p = this.player;
    this.player = null;
    if (!p) return;
    playingNow("");
    try {
      p.volume = 0;
      p.pause();
    } finally {
      p.remove();
    }
  }

  // NHR: stop at once
  stop(): void {
    this.turn++;
    this.silence();
  }
}
