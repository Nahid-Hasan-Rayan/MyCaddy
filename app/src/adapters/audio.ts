// NHR - Nahid Hasan Rayan
// audio.ts: reads a recording the recogniser saved, then deletes it, so no voice recording stays on the phone
import { File } from "expo-file-system";
import type { AudioFiles } from "../ports";

// NHR: audio
export const audio: AudioFiles = {
  async read(uri) {
    return new File(uri).bytes();
  },
  remove(uri) {
    try {
      const f = new File(uri);
      if (f.exists) f.delete();
    } catch {}
  },
};
