// NHR - Nahid Hasan Rayan
// compass.ts: the phone's compass, so turning in a room turns the golfer on the demo hole
import * as Location from "expo-location";
import type { Compass } from "../ports";

// NHR: compass; true north when the phone knows it, magnetic north otherwise
export const compass: Compass = {
  async available() {
    try {
      const had = await Location.getForegroundPermissionsAsync();
      const perm = had.granted ? had : await Location.requestForegroundPermissionsAsync();
      return perm.granted;
    } catch {
      return false;
    }
  },
  watch(onHeading) {
    let sub: { remove(): void } | null = null;
    let live = true;
    Location.watchHeadingAsync((h) => {
      const deg = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
      onHeading(deg, h.accuracy ?? 0);
    })
      .then((s) => (live ? (sub = s) : s.remove()))
      .catch(() => {});
    return () => {
      live = false;
      sub?.remove();
    };
  },
};
