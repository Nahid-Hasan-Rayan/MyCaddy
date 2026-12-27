// NHR - Nahid Hasan Rayan
// watch.ts: watches over the golfer during a round: thunder and sirens in the microphone's sound, the heat in the forecast, and time for water
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { RESUME_AFTER_MIN } from "./engine";
import type { Recognizer } from "./core/listen";
import { FORECAST_MS, stormAhead, type Forecast } from "./core/online";
import { drank, DRINK_MIN, freshDrinks, heatNow, onHeat, type Drinks } from "./core/heat";
import { fineText, onSky, openSky, quietSky, realText, saidFine, skyText, skyTitle, waitedText, type SkyHeard, type SkyKind, type SkyState } from "./core/sky";
import { outlook, warnNow, type Told } from "./core/skies";
import { signal, type Signal } from "./live";
import type { Alert, Storm } from "./state";

// NHR: a question about thunder or a siren that should be asked out loud; the conversation takes it when it can listen for the answer
export interface SkyAsk {
  text: string;
  taken: boolean;
}

interface Needs {
  // NHR: the round being played, or null
  roundId: string | null;
  lang: "en" | "ms";
  sky: boolean;
  water: boolean;
  rain: boolean;
  quiet: boolean;
  course: string;
  mic: Recognizer | null;
  now: () => number;
  storm: { current: Storm };
  setStorm: (s: Storm) => void;
  heat: { temp: number; rh: number };
  forecast: () => Promise<Forecast | null>;
  known: { current: Forecast | null };
  talking: Signal<boolean>;
  show: (a: Alert | null) => void;
  tell: (text: string, facts: number[]) => void;
  flash: (text: string) => void;
}

// NHR: how often the round is looked at; the forecast itself is fetched far less often
const LOOK_MS = 30_000;
// NHR: a forecast older than this no longer counts as knowing the sky
const OLD_MS = 60 * 60_000;

// NHR: the watch
export function useWatch(n: Needs) {
  const at = useRef(n);
  at.current = n;
  const sky = useRef<SkyState>(quietSky());
  const drinks = useRef<Drinks>(freshDrinks(0));
  const waited = useRef<number | null>(null);
  const skies = useRef<Told>({});
  const ask = useRef(signal<SkyAsk | null>(null)).current;

  const stormy = () => {
    const f = at.current.known.current;
    return !!f && at.current.now() - f.at < OLD_MS && stormAhead(f);
  };
  // NHR: play has stopped because of thunder a short while ago, or the siren
  const holding = () => {
    const s = at.current.storm.current;
    return s.siren || (s.lastThunder !== null && at.current.now() - s.lastThunder < RESUME_AFTER_MIN * 60_000);
  };
  // NHR: asked through the conversation, which then listens for the answer; without a microphone it is only said
  const say = (text: string, facts: number[] = []) => {
    const q = { text, taken: false };
    ask.set(q);
    if (!q.taken) at.current.tell(text, facts);
  };
  const stop = (kind: SkyKind) => at.current.setStorm(kind === "siren" ? { ...at.current.storm.current, siren: true } : { ...at.current.storm.current, flashAt: null, lastThunder: at.current.now() });

  // NHR: something was heard; simulated is for the classroom
  const heard = useCallback((h: SkyHeard, simulated = false) => {
    const { lang, now } = at.current;
    const r = onSky(sky.current, h, { now: now(), stormy: stormy(), holding: holding() });
    sky.current = r.state;
    if (r.act === "more" && h.kind === "thunder") return stop("thunder");
    if (r.act !== "ask" && r.act !== "sure") return;
    if (r.act === "sure") stop(h.kind);
    const text = skyText(h.kind, r.act, stormy(), lang);
    at.current.show({ title: `${skyTitle(h.kind, r.act, lang)}${simulated ? " (simulated)" : ""}`, text, sky: h.kind });
    say(text);
  }, []);

  // NHR: "all good"
  const fine = useCallback(() => {
    const { storm, now, lang } = at.current;
    const last = storm.current.lastThunder;
    const r = fineText({ sinceMin: last === null ? null : (now() - last) / 60_000, siren: storm.current.siren, stormy: stormy(), lang });
    if (r.carryOn) sky.current = saidFine(sky.current, now());
    at.current.show(null);
    return r;
  }, []);

  // NHR: the golfer heard it too, or is going in
  const real = useCallback(() => {
    const kind = sky.current.asked?.kind ?? "thunder";
    stop(kind);
    at.current.show(null);
    return realText(kind, at.current.lang);
  }, []);

  // NHR: the club or the golfer gave the all clear, so everything starts afresh
  const clear = useCallback(() => {
    sky.current = quietSky();
    waited.current = null;
    at.current.show(null);
  }, []);

  const drink = useCallback(() => {
    drinks.current = drank(drinks.current, at.current.now());
    const { known, heat, now } = at.current;
    return DRINK_MIN[heatNow(known.current, heat, new Date(now()).getHours()).band];
  }, []);

  const on = n.sky && !!n.roundId && !!n.mic?.sky;
  useEffect(() => {
    const mic = at.current.mic;
    if (!on || !mic?.sky) return;
    const start = () => mic.sky!((h) => heard(h));
    if (AppState.currentState === "active") start();
    // NHR: the listening is closed with the microphone when the app leaves the screen
    const sub = AppState.addEventListener("change", (x) => (x === "active" ? start() : x === "background" ? mic.sky!(null) : undefined));
    return () => {
      sub.remove();
      mic.sky!(null);
    };
  }, [on, n.mic, heard]);

  useEffect(() => {
    if (!n.roundId) return;
    drinks.current = freshDrinks(at.current.now());
    sky.current = quietSky();
    skies.current = {};
    let over = false;
    let asked = -FORECAST_MS;
    const look = async () => {
      // NHR: without a signal the forecast is not tried again every half minute
      if (at.current.now() - asked >= FORECAST_MS) {
        asked = at.current.now();
        await at.current.forecast().catch(() => null);
      }
      const old = at.current.known.current;
      const f = old && at.current.now() - old.at < OLD_MS ? old : null;
      const { now, water, rain, quiet, talking, heat, course, lang, storm, tell, flash } = at.current;
      if (over || AppState.currentState !== "active" || talking.get()) return;
      const last = storm.current.lastThunder;
      if (last !== null && !storm.current.siren && !holding() && waited.current !== last) {
        waited.current = last;
        const w = waitedText(lang);
        return tell(w.text, w.facts);
      }
      // NHR: rain, a storm or strong wind ahead, once each; a warning about the sky is a safety message, so it also comes in quiet
      const w = f && rain && !holding() ? warnNow(outlook(f), skies.current, now(), lang) : null;
      if (w) {
        skies.current = w.told;
        flash(w.text);
        return tell(w.text, w.facts);
      }
      if (!water || holding() || openSky(sky.current, now())) return;
      const r = onHeat(drinks.current, heatNow(f, heat, new Date(now()).getHours()), now(), course, lang);
      drinks.current = r.state;
      if (!r.say) return;
      flash(r.say);
      if (!quiet) tell(r.say, r.facts);
    };
    // NHR: the first look waits until the round has begun and its first words are said
    const first = setTimeout(() => void look(), 12_000);
    const id = setInterval(() => void look(), LOOK_MS);
    return () => {
      over = true;
      clearTimeout(first);
      clearInterval(id);
    };
  }, [n.roundId]);

  // NHR: whether a question about the sky is open, and still fresh enough for a bare yes or no
  const open = useCallback(() => {
    const kind = openSky(sky.current, at.current.now());
    if (kind) return { fresh: at.current.now() - sky.current.asked!.at < 60_000 };
    return holding() ? { fresh: false } : null;
  }, []);

  return { ask, heard, fine, real, clear, drink, open, on };
}
