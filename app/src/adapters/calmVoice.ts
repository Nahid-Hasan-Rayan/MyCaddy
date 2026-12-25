// NHR - Nahid Hasan Rayan
// calmVoice.ts: plays the caddy's own recorded voice from one sound file on the phone; nothing is fetched and nothing is sent
import { Asset } from "expo-asset";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { ownLike, planVoice, type VoiceIndex } from "../core/voicePack";

const FILES = 4;
const START_MS = 2500;

// NHR: joins the pieces of a reply into one small file and plays it; say returns false when the reply must use the phone's voice
export class CalmVoice {
  private index: VoiceIndex | null = null;
  private pack: File | null = null;
  private player: AudioPlayer | null = null;
  private turn = 0;
  private file = 0;
  private broken = false;
  private soft: ReturnType<typeof setTimeout> | undefined;

  // NHR: the sound file is copied out of the app once, the first time it is needed
  private async open(): Promise<File> {
    if (this.pack?.exists) return this.pack;
    const a = Asset.fromModule(require("../../assets/voice/calm.bin"));
    await a.downloadAsync();
    if (!a.localUri) throw new Error("voice file missing");
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "duckOthers" });
    return (this.pack = new File(a.localUri));
  }

  // NHR: get the file ready ahead of the first reply
  prepare(): void {
    void this.open().catch(() => (this.broken = true));
  }

  // NHR: whether every word of a reply was recorded
  knows(text: string): boolean {
    return !this.broken && !!planVoice(text, (this.index ??= require("../voice/calm.json") as VoiceIndex));
  }

  // NHR: how much these recordings themselves sound like "stop" and like the name, from 0 to 99
  like(text: string): [number, number] | null {
    return this.broken ? null : ownLike(text, (this.index ??= require("../voice/calm.json") as VoiceIndex));
  }

  // NHR: play a reply; failed is called when the sound cannot be played, so the phone's voice can take over
  async say(text: string, rate: number, done: () => void, failed: () => void): Promise<void> {
    const mine = ++this.turn;
    try {
      const index = (this.index ??= require("../voice/calm.json") as VoiceIndex);
      const plan = planVoice(text, index)!;
      const pack = await this.open();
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
      const player = (this.player = createAudioPlayer({ uri: out.uri }, { updateInterval: 200 }));
      player.shouldCorrectPitch = true;
      player.setPlaybackRate(rate);
      // NHR: a phone that cannot play the file must not leave the caddy silent, so the phone's voice takes over from then on
      let started = false;
      player.addListener("playbackStatusUpdate", (s) => {
        started ||= s.didJustFinish || s.currentTime > 0;
        if (s.didJustFinish) done();
      });
      setTimeout(() => {
        if (started || mine !== this.turn) return;
        this.broken = true;
        this.stop();
        failed();
      }, START_MS);
      player.play();
    } catch {
      this.broken = true;
      failed();
    }
  }

  // NHR: speak softly for a moment, because the golfer seems to be saying something
  hush(ms: number): void {
    const p = this.player;
    if (!p) return;
    p.volume = 0.3;
    clearTimeout(this.soft);
    this.soft = setTimeout(() => {
      try { p.volume = 1; } catch { /* that player is gone already */ }
    }, ms);
  }

  // NHR: hold the sentence where it is, because the golfer may have called; false when nothing is being played
  pause(): boolean {
    if (!this.player?.playing) return false;
    this.player.pause();
    return true;
  }

  // NHR: go on from the same place
  resume(): void {
    if (!this.player) return;
    this.player.volume = 1;
    this.player.play();
  }

  // NHR: remove() alone only takes the player off a list, and the sound plays on to its end; it has to be paused first
  private silence(): void {
    const p = this.player;
    this.player = null;
    if (!p) return;
    clearTimeout(this.soft);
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
