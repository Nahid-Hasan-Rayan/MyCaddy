// NHR - Nahid Hasan Rayan
// remind.ts: the phone's side of reminders: they come on time as a notification, also when the app is closed; absent on iPhone and in the browser
import { requireOptionalNativeModule } from "expo";
import { PermissionsAndroid, Platform } from "react-native";
import type { RemindPort } from "../ports";

interface Native {
  sync(ids: string[], times: number[], titles: string[], texts: string[]): void;
  allowed(): boolean;
}
const native = requireOptionalNativeModule<Native>("NhrRemind");

// NHR: remind
export const remind: RemindPort | undefined = native
  ? {
      sync: (l) => native.sync(l.map((x) => x.id), l.map((x) => x.at), l.map((x) => x.title), l.map((x) => x.text)),
      allowed: () => native.allowed(),
      async ask() {
        if (native.allowed()) return true;
        if (Platform.OS !== "android" || Number(Platform.Version) < 33) return false;
        const r = await PermissionsAndroid.request("android.permission.POST_NOTIFICATIONS").catch(() => "denied");
        return r === "granted";
      },
    }
  : undefined;
