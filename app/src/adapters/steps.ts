// NHR - Nahid Hasan Rayan
// steps.ts: the phone's step counter; works indoors where GPS does not
import { Pedometer } from "expo-sensors";
import type { Steps } from "../ports";

// NHR: steps
export const steps: Steps = {
  async available() {
    if (!(await Pedometer.isAvailableAsync())) return false;
    const had = await Pedometer.getPermissionsAsync();
    const perm = had.granted ? had : await Pedometer.requestPermissionsAsync();
    return perm.granted;
  },
  watch(onTotal) {
    const sub = Pedometer.watchStepCount((r) => onTotal(r.steps));
    return () => sub.remove();
  },
};
